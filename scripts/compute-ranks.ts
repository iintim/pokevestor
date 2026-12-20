import fs from "node:fs";
import path from "node:path";
import { buildV1Entry } from "../src/lib/ranking/v1";
import { buildV2Entry } from "../src/lib/ranking/v2";
import type { PriceRow, RankEntry, SlimCard } from "../src/lib/types";

const ROOT = path.join(process.cwd(), "data");
const HISTORY_LIMIT = 180;
const HISTORY_CONCURRENCY = 8;

async function fetchHistory(setId: string, cardId: string): Promise<{ trend365: number | null; vol: number | null }> {
  const url = `https://prices.cardcorpus.com/history/${setId}/${cardId}.json`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PokeYield/1.0" },
    });
    if (!res.ok) return { trend365: null, vol: null };
    const data = (await res.json()) as {
      copies?: Record<string, { tcgplayer?: Array<number | null>; cardmarket?: Array<number | null> }>;
    };
    const series: number[] = [];
    for (const copy of Object.values(data.copies ?? {})) {
      const arr = copy.tcgplayer ?? copy.cardmarket ?? [];
      for (const n of arr) if (typeof n === "number") series.push(n);
      if (series.length) break;
    }
    if (series.length < 30) return { trend365: null, vol: null };
    const latest = series[series.length - 1];
    const idx365 = Math.max(0, series.length - 365);
    const past = series[idx365];
    if (!past || past <= 0 || !latest) return { trend365: null, vol: null };
    const trend365 = (latest - past) / past;
    // simple vol: stdev of daily pct changes over last 90 points
    const window = series.slice(-90);
    const rets: number[] = [];
    for (let i = 1; i < window.length; i++) {
      if (window[i - 1] && window[i]) rets.push((window[i]! - window[i - 1]!) / window[i - 1]!);
    }
    if (!rets.length) return { trend365, vol: null };
    const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
    const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length;
    return { trend365, vol: Math.sqrt(variance) * Math.sqrt(30) };
  } catch {
    return { trend365: null, vol: null };
  }
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function topN(entries: RankEntry[], n = 100): RankEntry[] {
  return [...entries].sort((a, b) => b.score - a.score).slice(0, n);
}

async function main() {
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/cards.json"), "utf8")) as SlimCard[];
  const prices = JSON.parse(fs.readFileSync(path.join(ROOT, "market/prices.json"), "utf8")) as Record<
    string,
    PriceRow
  >;

  const setChanges = new Map<string, number[]>();
  const changes: number[] = [];
  for (const card of cards) {
    const price = prices[card.id];
    if (price?.change30d == null) continue;
    changes.push(price.change30d);
    const arr = setChanges.get(card.setId) ?? [];
    arr.push(price.change30d);
    setChanges.set(card.setId, arr);
  }
  const setAvgChange = new Map<string, number>();
  for (const [setId, vals] of setChanges) {
    setAvgChange.set(setId, vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  const cohortMedian = median(changes.filter((c) => c > 0).slice(0, 5000));

  const monthsV1: RankEntry[] = [];
  const monthsV2: RankEntry[] = [];

  for (const card of cards) {
    const price = prices[card.id];
    if (!price) continue;
    const v1 = buildV1Entry(card, price);
    if (v1) monthsV1.push(v1);
    const v2 = buildV2Entry(card, price, { setAvgChange, cohortMedian });
    if (v2) monthsV2.push(v2);
  }

  // Years: sample strongest liquid months candidates and pull history.
  const yearsV1: RankEntry[] = [];
  const yearsV2: RankEntry[] = [];
  const candidates = topN(monthsV1, HISTORY_LIMIT);
  console.log(`Fetching history for ${candidates.length} candidates…`);

  const cardById = new Map(cards.map((c) => [c.id, c]));
  for (let i = 0; i < candidates.length; i += HISTORY_CONCURRENCY) {
    const slice = candidates.slice(i, i + HISTORY_CONCURRENCY);
    const results = await Promise.all(
      slice.map(async (entry) => {
        const card = cardById.get(entry.id);
        const price = prices[entry.id];
        if (!card || !price) return null;
        const hist = await fetchHistory(card.setId, card.cardId);
        return { card, price, hist };
      }),
    );
    for (const row of results) {
      if (!row || row.hist.trend365 == null) continue;
      const v1 = buildV1Entry(row.card, row.price, {
        historyTrend: row.hist.trend365,
        historyVol: row.hist.vol,
      });
      if (v1) yearsV1.push(v1);
      const v2 = buildV2Entry(row.card, row.price, {
        setAvgChange,
        cohortMedian,
        historyTrend: row.hist.trend365,
        historyVol: row.hist.vol,
      });
      if (v2) yearsV2.push(v2);
    }
    process.stdout.write(`  history ${Math.min(i + HISTORY_CONCURRENCY, candidates.length)}/${candidates.length}\r`);
  }

  const ranks = {
    generatedAt: new Date().toISOString(),
    months: { v1: topN(monthsV1), v2: topN(monthsV2) },
    years: { v1: topN(yearsV1), v2: topN(yearsV2) },
  };

  fs.writeFileSync(path.join(ROOT, "ranks.json"), JSON.stringify(ranks));
  console.log(
    `\nRanks months v1=${ranks.months.v1.length} v2=${ranks.months.v2.length}; years v1=${ranks.years.v1.length} v2=${ranks.years.v2.length}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
