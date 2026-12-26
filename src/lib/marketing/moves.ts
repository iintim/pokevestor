import { getMappedCard } from "../data/cards";
import { readFx, readPrices } from "../data/store";
import { getAccountsDb } from "../accounts/db";
import type { PriceRow, SlimCard } from "../types";

export type PriceMove = {
  card: SlimCard;
  price: PriceRow;
  change: number;
};

const MIN_USD = 5;
const MAX_CHANGE = 2.5;
const HISTORY_CONCURRENCY = 16;

export function reliablePrice(price: PriceRow | undefined): price is PriceRow {
  return Boolean(price && price.usd >= MIN_USD && price.sources >= 1);
}

export function usableChange(change: number | null | undefined): change is number {
  return change != null && Number.isFinite(change) && change > 0 && change <= MAX_CHANGE;
}

export function changeFromHistory(opts: {
  days: string[];
  series: Array<number | null>;
  asOf?: string;
  lookbackDays?: number;
}): number | null {
  const lookback = opts.lookbackDays ?? 7;
  let lastIndex = -1;
  for (let i = opts.series.length - 1; i >= 0; i -= 1) {
    if (typeof opts.series[i] === "number") {
      lastIndex = i;
      break;
    }
  }
  if (lastIndex < 0) return null;
  const latest = opts.series[lastIndex];
  const latestDay = opts.days[lastIndex];
  if (latest == null || !latestDay || latest <= 0) return null;

  const latestTime = new Date(`${latestDay}T00:00:00Z`).getTime();
  const target = latestTime - lookback * 86400000;
  let past: number | null = null;
  for (let i = lastIndex; i >= 0; i -= 1) {
    const day = opts.days[i];
    const value = opts.series[i];
    if (!day || typeof value !== "number" || value <= 0) continue;
    if (new Date(`${day}T00:00:00Z`).getTime() <= target) {
      past = value;
      break;
    }
  }
  if (past == null) return null;
  return (latest - past) / past;
}

export function topMoves(
  items: Array<{ id: string; change: number | null | undefined }>,
  limit = 5,
): PriceMove[] {
  const ranked = items
    .filter((item) => usableChange(item.change))
    .sort((a, b) => (b.change ?? 0) - (a.change ?? 0));
  const out: PriceMove[] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    const card = getMappedCard(item.id);
    const price = readPrices()[item.id];
    if (!card || !reliablePrice(price)) continue;
    const key = `${card.setId}/${card.cardId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ card, price, change: item.change as number });
    if (out.length >= limit) break;
  }
  return out;
}

export function monthPerformers(limit = 5): PriceMove[] {
  const prices = readPrices();
  return topMoves(
    Object.entries(prices).map(([id, price]) => ({ id, change: price.change30d })),
    limit,
  );
}

async function readCachedWeekMoves(asOf: string): Promise<Map<string, number> | null> {
  try {
    const db = await getAccountsDb();
    const result = await db.execute({
      sql: "SELECT card_id, change7d, as_of FROM marketing_week_moves",
    });
    if (result.rows.length === 0) return null;
    const first = result.rows[0] as unknown as { as_of: string };
    if (first.as_of !== asOf) return null;
    const map = new Map<string, number>();
    for (const raw of result.rows) {
      const row = raw as unknown as { card_id: string; change7d: number; as_of: string };
      if (row.as_of === asOf) map.set(row.card_id, Number(row.change7d));
    }
    return map;
  } catch {
    return null;
  }
}

async function writeCachedWeekMoves(asOf: string, moves: Map<string, number>): Promise<void> {
  try {
    const db = await getAccountsDb();
    const existing = await db.execute("SELECT as_of FROM marketing_week_moves LIMIT 1");
    const storedAsOf = (existing.rows[0] as unknown as { as_of: string } | undefined)?.as_of;
    if (storedAsOf && storedAsOf !== asOf) {
      await db.execute("DELETE FROM marketing_week_moves");
    }
    for (const [cardId, change7d] of moves) {
      await db.execute({
        sql: `INSERT INTO marketing_week_moves (card_id, change7d, as_of) VALUES (?, ?, ?)
              ON CONFLICT(card_id) DO UPDATE SET change7d = excluded.change7d, as_of = excluded.as_of`,
        args: [cardId, change7d, asOf],
      });
    }
  } catch {
    // The digest can still use the in-memory moves if cache storage is unavailable.
  }
}

async function fetchHistory(setId: string, cardId: string): Promise<{
  days: string[];
  copies: Record<string, { tcgplayer?: Array<number | null>; cardmarket?: Array<number | null> }>;
} | null> {
  try {
    const res = await fetch(`https://prices.cardcorpus.com/history/${setId}/${cardId}.json`, {
      headers: { Accept: "application/json", "User-Agent": "PokeYield/1.0" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      days: string[];
      copies: Record<string, { tcgplayer?: Array<number | null>; cardmarket?: Array<number | null> }>;
    };
  } catch {
    return null;
  }
}

function seriesForVariant(
  copies: Record<string, { tcgplayer?: Array<number | null>; cardmarket?: Array<number | null> }>,
  variant: string,
): { series: Array<number | null>; tcg: boolean } | null {
  const copy = copies[variant] ?? copies["unlimited-holo"] ?? Object.values(copies)[0];
  if (!copy) return null;
  if (Array.isArray(copy.tcgplayer)) return { series: copy.tcgplayer, tcg: true };
  if (Array.isArray(copy.cardmarket)) return { series: copy.cardmarket, tcg: false };
  return null;
}

export async function loadWeekChanges(asOf: string): Promise<Map<string, number>> {
  const prices = readPrices();
  const fromSnapshot = new Map<string, number>();
  let snapshotCount = 0;
  for (const [id, price] of Object.entries(prices)) {
    if (price.change7d != null && Number.isFinite(price.change7d)) {
      fromSnapshot.set(id, price.change7d);
      snapshotCount += 1;
    }
  }
  if (snapshotCount > 0) return fromSnapshot;

  const cached = (await readCachedWeekMoves(asOf)) ?? new Map<string, number>();

  const groups = new Map<string, { setId: string; cardId: string; items: Array<{ id: string; variant: string }> }>();
  for (const [id, price] of Object.entries(prices)) {
    if (!reliablePrice(price)) continue;
    const card = getMappedCard(id);
    if (!card) continue;
    if (cached.has(id)) continue;
    const key = `${card.setId}/${card.cardId}`;
    const group = groups.get(key) ?? { setId: card.setId, cardId: card.cardId, items: [] };
    group.items.push({ id, variant: card.variant });
    groups.set(key, group);
  }

  if (groups.size === 0) return cached;

  const keys = [...groups.keys()];
  const moves = new Map<string, number>(cached);
  const eurPerUsd = readFx().rates.EUR || 0.93;
  let index = 0;

  async function worker() {
    while (index < keys.length) {
      const current = index;
      index += 1;
      const key = keys[current]!;
      const group = groups.get(key);
      if (!group) continue;
      const history = await fetchHistory(group.setId, group.cardId);
      if (!history) continue;
      for (const item of group.items) {
        const picked = seriesForVariant(history.copies ?? {}, item.variant);
        if (!picked) continue;
        const series = picked.tcg ? picked.series : picked.series.map((value) => (value == null ? null : value / eurPerUsd));
        const change = changeFromHistory({ days: history.days ?? [], series });
        if (change != null) moves.set(item.id, change);
      }
    }
  }

  await Promise.all(Array.from({ length: HISTORY_CONCURRENCY }, () => worker()));
  await writeCachedWeekMoves(asOf, moves);
  return moves;
}

export function weekPerformers(changes: Map<string, number>, limit = 5): PriceMove[] {
  return topMoves(
    [...changes.entries()].map(([id, change]) => ({ id, change })),
    limit,
  );
}
