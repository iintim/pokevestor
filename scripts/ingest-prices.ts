/**
 * Ingest free CardCorpus TCGPlayer/Cardmarket spot prices (+ selective history).
 * Resume-friendly. Also refreshes FX cache.
 */
import fs from "node:fs";
import path from "node:path";
import { getDb, ensureSchema } from "../src/lib/db";
import { getPricesPath, loadPrices, writePrices } from "../src/lib/data/prices";
import { writeFxRates } from "../src/lib/data/fx";
import { computeRanks } from "../src/lib/ranking/compute";
import type { CardPrice, PricesFile } from "../src/lib/types";

const PROGRESS_PATH = path.join(process.cwd(), "data", "market", "ingest-progress.json");
const BATCH_SIZE = 18;
const HISTORY_LIMIT = Number(process.env.HISTORY_LIMIT ?? 2500);
const SKIP_HISTORY = process.env.SKIP_HISTORY === "1";
const SKIP_RANKS = process.env.SKIP_RANKS === "1";

type VariantPrice = {
  tcgplayer?: { price?: number };
  cardmarket?: { price?: number };
  change30d?: { tcgplayer?: number; cardmarket?: number };
};

type SetsPayload = {
  tcgplayer?: { day?: string; updated?: string; currency?: string };
  cardmarket?: { day?: string; createdAt?: string; currency?: string };
  sets: Record<string, Record<string, Record<string, VariantPrice>>>;
};

type Progress = {
  completedSets: string[];
  historyDone: string[];
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "PokeVestor/1.0" },
  });
  if (!res.ok) throw new Error(`Fetch failed ${res.status} ${url}`);
  return (await res.json()) as T;
}

function loadProgress(): Progress {
  try {
    if (!fs.existsSync(PROGRESS_PATH)) return { completedSets: [], historyDone: [] };
    return JSON.parse(fs.readFileSync(PROGRESS_PATH, "utf8")) as Progress;
  } catch {
    return { completedSets: [], historyDone: [] };
  }
}

function saveProgress(p: Progress) {
  fs.mkdirSync(path.dirname(PROGRESS_PATH), { recursive: true });
  fs.writeFileSync(PROGRESS_PATH, JSON.stringify(p, null, 2) + "\n");
}

async function refreshFx(eurUsd: number | null): Promise<number> {
  let eurToUsd = eurUsd;
  try {
    const fx = await fetchJson<{
      date: string;
      rates: Record<string, number>;
    }>("https://api.frankfurter.app/latest?from=USD&to=GBP,EUR,CAD,AUD,JPY");
    writeFxRates({
      asOf: fx.date,
      base: "USD",
      source: "Frankfurter/ECB",
      rates: { USD: 1, ...fx.rates },
    });
    if (fx.rates.EUR) eurToUsd = 1 / fx.rates.EUR;
    console.log(`FX cached as of ${fx.date}`);
  } catch (err) {
    console.warn("Frankfurter FX failed, keeping existing cache", err);
  }
  if (!eurToUsd) {
    try {
      const eur = await fetchJson<{ rates: { USD: number } }>(
        "https://api.frankfurter.app/latest?from=EUR&to=USD",
      );
      eurToUsd = eur.rates.USD;
    } catch {
      eurToUsd = 1.08;
    }
  }
  return eurToUsd;
}

function variantScore(name: string, v: VariantPrice, eurUsd: number): number {
  const tp = v.tcgplayer?.price ?? 0;
  const cm = (v.cardmarket?.price ?? 0) * eurUsd;
  const base = Math.max(tp, cm);
  const holoBoost = /holo|rainbow|secret|sar|illustration|alt/i.test(name) ? 1.05 : 1;
  const unlimitedBoost = /unlimited/i.test(name) ? 1.02 : 1;
  return base * holoBoost * unlimitedBoost;
}

function pickBestVariant(
  variants: Record<string, VariantPrice>,
  eurUsd: number,
): { name: string; v: VariantPrice } | null {
  let best: { name: string; v: VariantPrice; score: number } | null = null;
  for (const [name, v] of Object.entries(variants)) {
    const score = variantScore(name, v, eurUsd);
    if (score <= 0) continue;
    if (!best || score > best.score) best = { name, v, score };
  }
  return best ? { name: best.name, v: best.v } : null;
}

function toCardPrice(
  variantName: string,
  v: VariantPrice,
  eurUsd: number,
  asOf: string,
  existing?: CardPrice,
): CardPrice | null {
  const tcg = v.tcgplayer?.price ?? null;
  const cmEur = v.cardmarket?.price ?? null;
  const cmUsd = cmEur != null ? cmEur * eurUsd : null;
  const valueUsd =
    tcg != null && cmUsd != null
      ? (tcg + cmUsd) / 2
      : (tcg ?? cmUsd ?? null);
  if (valueUsd == null || valueUsd <= 0) return null;

  const sources: string[] = [];
  if (tcg != null) sources.push("tcgplayer");
  if (cmEur != null) sources.push("cardmarket");

  const changeCandidates = [
    v.change30d?.tcgplayer,
    v.change30d?.cardmarket,
  ].filter((x): x is number => typeof x === "number");
  const change30d =
    changeCandidates.length > 0
      ? changeCandidates.reduce((a, b) => a + b, 0) / changeCandidates.length
      : existing?.change30d ?? null;

  return {
    valueUsd: Number(valueUsd.toFixed(4)),
    tcgplayerUsd: tcg,
    cardmarketEur: cmEur,
    currency: "USD",
    asOf,
    history: existing?.history ?? [],
    change30d,
    change90d: existing?.change90d ?? null,
    change365d: existing?.change365d ?? null,
    variant: variantName,
    sources,
  };
}

function sampleWeekly(
  days: string[],
  series: (number | null)[],
): { date: string; price: number }[] {
  const out: { date: string; price: number }[] = [];
  let lastKept: string | null = null;
  for (let i = 0; i < days.length; i++) {
    const price = series[i];
    if (price == null || !Number.isFinite(price) || price <= 0) continue;
    const d = days[i];
    if (!lastKept) {
      out.push({ date: d, price });
      lastKept = d;
      continue;
    }
    const gap =
      (Date.parse(d + "T00:00:00Z") - Date.parse(lastKept + "T00:00:00Z")) /
      86400000;
    if (gap >= 6 || i === days.length - 1) {
      out.push({ date: d, price });
      lastKept = d;
    }
  }
  return out;
}

function changeFromHistory(
  history: { date: string; price: number }[],
  days: number,
): number | null {
  if (history.length < 2) return null;
  const end = history[history.length - 1];
  const endT = Date.parse(end.date + "T00:00:00Z");
  const target = endT - days * 86400000;
  let start = history[0];
  for (const p of history) {
    const t = Date.parse(p.date + "T00:00:00Z");
    if (t <= target) start = p;
    else break;
  }
  if (!start.price || start.price <= 0) return null;
  const span =
    (Date.parse(end.date + "T00:00:00Z") - Date.parse(start.date + "T00:00:00Z")) /
    86400000;
  if (span < days * 0.5) return null;
  return (end.price - start.price) / start.price;
}

async function fetchHistoryForCard(
  cardId: string,
  variant: string | null,
  eurUsd: number,
): Promise<{
  history: { date: string; price: number }[];
  change90d: number | null;
  change365d: number | null;
} | null> {
  // cardId = catalogSet/cardNum e.g. english/base-set/4
  const parts = cardId.split("/");
  if (parts.length < 3) return null;
  const cardNum = parts.pop()!;
  const setPath = parts.join("/");
  const url = `https://prices.cardcorpus.com/history/${setPath}/${cardNum}.json`;
  try {
    const data = await fetchJson<{
      days: string[];
      copies: Record<
        string,
        { tcgplayer?: (number | null)[]; cardmarket?: (number | null)[] }
      >;
    }>(url);
    const copies = data.copies ?? {};
    const variantKey =
      (variant && copies[variant] ? variant : null) ??
      Object.keys(copies).sort((a, b) => {
        const sa = Math.max(
          ...(copies[a].tcgplayer ?? []).filter((x): x is number => !!x),
          0,
        );
        const sb = Math.max(
          ...(copies[b].tcgplayer ?? []).filter((x): x is number => !!x),
          0,
        );
        return sb - sa;
      })[0];
    if (!variantKey) return null;
    const copy = copies[variantKey];
    const days = data.days ?? [];
    let series = copy.tcgplayer;
    if (!series || series.every((x) => x == null)) {
      series = (copy.cardmarket ?? []).map((x) =>
        x == null ? null : Number((x * eurUsd).toFixed(4)),
      );
    }
    if (!series) return null;
    const history = sampleWeekly(days, series);
    return {
      history,
      change90d: changeFromHistory(history, 90),
      change365d: changeFromHistory(history, 365),
    };
  } catch {
    return null;
  }
}

function listSetIds(): string[] {
  const db = getDb();
  ensureSchema(db);
  const rows = db
    .prepare("SELECT DISTINCT set_id FROM cards ORDER BY set_id")
    .all() as { set_id: string }[];
  return rows.map((r) => r.set_id);
}

async function main() {
  const eurUsd = await refreshFx(null);
  const setIds = listSetIds();
  if (setIds.length === 0) {
    console.log("No cards in DB. Run ingest:catalog first.");
    process.exit(1);
  }

  const progress = loadProgress();
  const done = new Set(progress.completedSets);
  const pending = setIds.filter((s) => !done.has(s));
  console.log(
    `Sets total=${setIds.length} done=${done.size} pending=${pending.length}`,
  );

  const prices: PricesFile = loadPrices();
  prices.source = "CardCorpus free TCGPlayer/Cardmarket";
  const asOf = new Date().toISOString();

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    const url = `https://prices.cardcorpus.com/sets.json?sets=${batch.map(encodeURIComponent).join(",")}`;
    console.log(
      `Spot batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(pending.length / BATCH_SIZE)} (${batch.length} sets)`,
    );
    try {
      const payload = await fetchJson<SetsPayload>(url);
      for (const [setId, cards] of Object.entries(payload.sets ?? {})) {
        for (const [cardNum, variants] of Object.entries(cards)) {
          const best = pickBestVariant(variants, eurUsd);
          if (!best) continue;
          const id = `${setId}/${cardNum}`;
          const next = toCardPrice(best.name, best.v, eurUsd, asOf, prices.cards[id]);
          if (next) prices.cards[id] = next;
        }
        done.add(setId);
      }
      prices.asOf = asOf;
      writePrices(prices);
      progress.completedSets = [...done];
      saveProgress(progress);
      console.log(`Priced cards so far: ${Object.keys(prices.cards).length}`);
    } catch (err) {
      console.warn(`Batch failed, will retry later:`, err);
      await new Promise((r) => setTimeout(r, 1500));
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  if (!SKIP_HISTORY) {
    const historyDone = new Set(progress.historyDone);
    const candidates = Object.entries(prices.cards)
      .map(([id, p]) => ({
        id,
        p,
        priority:
          Math.abs(p.change30d ?? 0) > 0.05
            ? 1_000_000 + p.valueUsd
            : p.valueUsd,
      }))
      .sort((a, b) => b.priority - a.priority)
      .slice(0, HISTORY_LIMIT);

    console.log(`Fetching history for up to ${candidates.length} cards...`);
    let fetched = 0;
    for (const { id, p } of candidates) {
      if (historyDone.has(id) && (p.history?.length ?? 0) >= 8) continue;
      const hist = await fetchHistoryForCard(id, p.variant, eurUsd);
      fetched++;
      if (hist && hist.history.length > 0) {
        prices.cards[id] = {
          ...p,
          history: hist.history,
          change90d: hist.change90d ?? p.change90d,
          change365d: hist.change365d ?? p.change365d,
        };
      }
      historyDone.add(id);
      if (fetched % 50 === 0) {
        writePrices(prices);
        progress.historyDone = [...historyDone];
        saveProgress(progress);
        console.log(`History fetched ${fetched}/${candidates.length}`);
      }
      await new Promise((r) => setTimeout(r, 40));
    }
    writePrices(prices);
    progress.historyDone = [...historyDone];
    saveProgress(progress);
  }

  prices.asOf = new Date().toISOString();
  writePrices(prices);
  console.log(
    `Wrote ${Object.keys(prices.cards).length} prices → ${getPricesPath()}`,
  );

  if (!SKIP_RANKS) {
    console.log("Computing ranks...");
    const ranks = computeRanks();
    console.log(
      `Ranks v1 months=${ranks.formulas.v1.months.length} years=${ranks.formulas.v1.years.length}; v2 months=${ranks.formulas.v2.months.length} years=${ranks.formulas.v2.years.length}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
