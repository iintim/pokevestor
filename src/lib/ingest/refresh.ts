import { buildV1Entry } from "../ranking/v1";
import { buildV2Entry } from "../ranking/v2";
import type {
  CurrencyCode,
  FxFile,
  IngestMeta,
  PriceRow,
  RankEntry,
  RanksFile,
  SlimCard,
} from "../types";
import { fetchJson } from "./fetch-json";
import { applyLiveSnapshot, type SetMeta } from "../data/store";

const CATALOGS = [
  { id: "english", language: "en" as const },
  { id: "japanese", language: "ja" as const },
  { id: "zh-hans", language: "zh-Hans" as const },
  { id: "zh-hant", language: "zh-Hant" as const },
];

const PRICE_BATCH = 48;
const HISTORY_LIMIT = 80;
const HISTORY_CONCURRENCY = 8;

type RawCard = {
  set: string;
  id: string;
  name: string;
  englishName?: string;
  number?: { printed?: string; short?: string };
  rarity?: string;
  cardType?: string;
  released?: { date?: string };
  picture?: { front?: { image?: string } };
};

type VariantPrice = {
  tcgplayer?: { price?: number };
  cardmarket?: { price?: number };
  change30d?: { tcgplayer?: number; cardmarket?: number };
};

function shortDash(value: string): string {
  return value.replace(/[\u2012\u2013\u2014\u2015\u2212]/g, "-");
}

function pickChange(v: VariantPrice): number | null {
  const t = v.change30d?.tcgplayer;
  const c = v.change30d?.cardmarket;
  if (t == null && c == null) return null;
  if (t != null && c != null) return (t + c) / 2;
  return t ?? c ?? null;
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

async function fetchHistory(
  setId: string,
  cardId: string,
): Promise<{ trend365: number | null; vol: number | null }> {
  try {
    const data = await fetchJson<{
      copies?: Record<string, { tcgplayer?: Array<number | null>; cardmarket?: Array<number | null> }>;
    }>(`https://prices.cardcorpus.com/history/${setId}/${cardId}.json`, 2);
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

async function fetchCatalog(): Promise<{
  cards: SlimCard[];
  sets: Record<string, SetMeta>;
  catalogs: Record<string, { cards: number; sets: number }>;
}> {
  const cards: SlimCard[] = [];
  const sets: Record<string, SetMeta> = {};
  const catalogs: Record<string, { cards: number; sets: number }> = {};

  for (const catalog of CATALOGS) {
    const setsPayload = await fetchJson<{
      sets: Array<{
        id: string;
        name: string;
        englishName?: string;
        released?: { date?: string };
      }>;
    }>(`https://pokemon.cardcorpus.com/v1/sets/${catalog.id}.json`);

    for (const set of setsPayload.sets) {
      sets[set.id] = {
        name: shortDash(set.name),
        englishName: shortDash(set.englishName ?? set.name),
        released: set.released?.date ?? null,
        catalog: catalog.id,
      };
    }

    const cardsPayload = await fetchJson<{ cards: RawCard[] }>(
      `https://pokemon.cardcorpus.com/v1/cards/${catalog.id}.json`,
    );

    let count = 0;
    for (const raw of cardsPayload.cards) {
      const setMeta = sets[raw.set];
      cards.push({
        id: `${raw.set}/${raw.id}`,
        setId: raw.set,
        setName: setMeta?.name ?? raw.set,
        cardId: raw.id,
        variant: "default",
        name: shortDash(raw.name),
        englishName: shortDash(raw.englishName ?? raw.name),
        number: raw.number?.printed ?? raw.number?.short ?? raw.id,
        rarity: shortDash(raw.rarity ?? ""),
        cardType: raw.cardType ?? "",
        language: catalog.language,
        catalog: catalog.id,
        released: raw.released?.date ?? setMeta?.released ?? null,
        image: raw.picture?.front?.image ?? null,
      });
      count += 1;
    }

    catalogs[catalog.id] = { cards: count, sets: setsPayload.sets.length };
  }

  return { cards, sets, catalogs };
}

async function fetchFx(): Promise<{ fx: FxFile; usdPerEur: number }> {
  const rates = await fetchJson<{ day: string; rates: Record<string, number> }>(
    "https://prices.cardcorpus.com/rates.json",
  );
  const usdPerEur = rates.rates.USD ?? 1.08;
  let fxRates: Record<CurrencyCode, number> = {
    USD: 1,
    GBP: 0.77,
    EUR: 0.93,
    CAD: 1.43,
    AUD: 1.52,
    JPY: 161,
  };
  let fxDate = rates.day;
  try {
    const fx = await fetchJson<{ date: string; rates: Record<string, number> }>(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP,EUR,CAD,AUD,JPY",
    );
    fxRates = {
      USD: 1,
      GBP: fx.rates.GBP ?? fxRates.GBP,
      EUR: fx.rates.EUR ?? fxRates.EUR,
      CAD: fx.rates.CAD ?? fxRates.CAD,
      AUD: fx.rates.AUD ?? fxRates.AUD,
      JPY: fx.rates.JPY ?? fxRates.JPY,
    };
    fxDate = fx.date;
  } catch {
    const eur = rates.rates;
    fxRates = {
      USD: 1,
      EUR: 1 / usdPerEur,
      GBP: (eur.GBP ?? 0.83) / usdPerEur,
      CAD: (eur.CAD ?? 1.54) / usdPerEur,
      AUD: (eur.AUD ?? 1.64) / usdPerEur,
      JPY: (eur.JPY ?? 174) / usdPerEur,
    };
  }
  return { fx: { base: "USD", date: fxDate, rates: fxRates }, usdPerEur };
}

async function fetchPrices(
  baseCards: SlimCard[],
  sets: Record<string, SetMeta>,
  usdPerEur: number,
): Promise<{ cards: SlimCard[]; prices: Record<string, PriceRow> }> {
  const cardIndex = new Map(baseCards.map((c) => [`${c.setId}/${c.cardId}`, c]));
  const setIds = Object.keys(sets);
  const prices: Record<string, PriceRow> = {};
  const expandedCards: SlimCard[] = [];
  const seenCardKeys = new Set<string>();

  for (let i = 0; i < setIds.length; i += PRICE_BATCH) {
    const batch = setIds.slice(i, i + PRICE_BATCH);
    const url = `https://prices.cardcorpus.com/sets.json?sets=${batch.map(encodeURIComponent).join(",")}`;
    let payload: { sets: Record<string, Record<string, Record<string, VariantPrice>>> };
    try {
      payload = await fetchJson(url);
    } catch {
      payload = { sets: {} };
      for (const id of batch) {
        try {
          const one = await fetchJson<{
            sets: Record<string, Record<string, Record<string, VariantPrice>>>;
          }>(`https://prices.cardcorpus.com/sets.json?sets=${encodeURIComponent(id)}`);
          Object.assign(payload.sets, one.sets);
        } catch {
          // Skip a single set if the free feed is missing it.
        }
      }
    }

    for (const [setId, cardsMap] of Object.entries(payload.sets ?? {})) {
      for (const [cardId, variants] of Object.entries(cardsMap)) {
        const base = cardIndex.get(`${setId}/${cardId}`);
        if (!base) continue;
        for (const [variant, quote] of Object.entries(variants)) {
          const tcg = quote.tcgplayer?.price ?? null;
          const cm = quote.cardmarket?.price ?? null;
          if (tcg == null && cm == null) continue;
          const usdFromCm = cm != null ? cm * usdPerEur : null;
          const sources = (tcg != null ? 1 : 0) + (usdFromCm != null ? 1 : 0);
          const usd =
            tcg != null && usdFromCm != null ? (tcg + usdFromCm) / 2 : (tcg ?? usdFromCm ?? 0);
          const id = `${setId}/${cardId}/${variant}`;
          prices[id] = {
            usd,
            tcgplayerUsd: tcg,
            cardmarketEur: cm,
            change30d: pickChange(quote),
            change7d: null,
            sources,
          };
          expandedCards.push({ ...base, id, variant });
          seenCardKeys.add(`${setId}/${cardId}`);
        }
      }
    }
  }

  for (const base of baseCards) {
    const key = `${base.setId}/${base.cardId}`;
    if (!seenCardKeys.has(key)) expandedCards.push(base);
  }

  return { cards: expandedCards, prices };
}

async function computeRanks(
  cards: SlimCard[],
  prices: Record<string, PriceRow>,
): Promise<RanksFile> {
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

  const yearsV1: RankEntry[] = [];
  const yearsV2: RankEntry[] = [];
  const candidates = topN(monthsV1, HISTORY_LIMIT);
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
  }

  return {
    generatedAt: new Date().toISOString(),
    months: { v1: topN(monthsV1), v2: topN(monthsV2) },
    years: { v1: topN(yearsV1), v2: topN(yearsV2) },
  };
}

export async function refreshLiveData(): Promise<IngestMeta> {
  const [{ cards: baseCards, sets, catalogs }, { fx, usdPerEur }] = await Promise.all([
    fetchCatalog(),
    fetchFx(),
  ]);
  const { cards, prices } = await fetchPrices(baseCards, sets, usdPerEur);
  const ranks = await computeRanks(cards, prices);
  const generatedAt = new Date().toISOString();
  const meta: IngestMeta = {
    catalogs,
    priced: Object.keys(prices).length,
    totalCards: cards.length,
    generatedAt,
    sources: [
      "CardCorpus pokemon.cardcorpus.com (CC BY 4.0)",
      "CardCorpus prices.cardcorpus.com",
      "Frankfurter / ECB FX",
    ],
  };
  applyLiveSnapshot({ cards, prices, ranks, fx, sets, meta });
  return meta;
}
