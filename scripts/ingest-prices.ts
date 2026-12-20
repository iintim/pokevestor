import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "data");
const BATCH = 48;

type SlimCard = {
  id: string;
  setId: string;
  setName: string;
  cardId: string;
  variant: string;
  name: string;
  englishName: string;
  number: string;
  rarity: string;
  cardType: string;
  language: string;
  catalog: string;
  released: string | null;
  image: string | null;
};

type VariantPrice = {
  tcgplayer?: { price?: number };
  cardmarket?: { price?: number };
  change30d?: { tcgplayer?: number; cardmarket?: number };
};

async function fetchJson<T>(url: string): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PokeYield/1.0" },
    });
    if (res.ok) return (await res.json()) as T;
    if (res.status >= 500 || res.status === 429) {
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      continue;
    }
    throw new Error(`${url} -> ${res.status}`);
  }
  throw new Error(`Failed ${url}`);
}

function eurToUsd(eur: number, usdPerEur: number): number {
  return eur * usdPerEur;
}

function pickChange(v: VariantPrice): number | null {
  const t = v.change30d?.tcgplayer;
  const c = v.change30d?.cardmarket;
  if (t == null && c == null) return null;
  if (t != null && c != null) return (t + c) / 2;
  return t ?? c ?? null;
}

async function main() {
  const sets = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/sets.json"), "utf8")) as Record<
    string,
    { name: string; released: string | null; catalog: string; englishName: string }
  >;
  const baseCards = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/cards.json"), "utf8")) as SlimCard[];
  const cardIndex = new Map(baseCards.map((c) => [`${c.setId}/${c.cardId}`, c]));

  const rates = await fetchJson<{ day: string; base: string; rates: Record<string, number> }>(
    "https://prices.cardcorpus.com/rates.json",
  );
  const usdPerEur = rates.rates.USD ?? 1.08;

  // Frankfurter for display FX (USD base)
  let fxRates: Record<string, number> = { USD: 1, GBP: 0.77, EUR: 0.93, CAD: 1.43, AUD: 1.52, JPY: 161 };
  let fxDate = rates.day;
  try {
    const fx = await fetchJson<{ date: string; rates: Record<string, number> }>(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP,EUR,CAD,AUD,JPY",
    );
    fxRates = { USD: 1, ...fx.rates };
    fxDate = fx.date;
  } catch (err) {
    console.warn("Frankfurter failed, deriving from CardCorpus EUR rates", err);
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

  fs.writeFileSync(
    path.join(ROOT, "market/fx.json"),
    JSON.stringify({ base: "USD", date: fxDate, rates: fxRates }, null, 2),
  );

  const setIds = Object.keys(sets);
  const prices: Record<
    string,
    { usd: number; tcgplayerUsd: number | null; cardmarketEur: number | null; change30d: number | null; sources: number }
  > = {};
  const expandedCards: SlimCard[] = [];
  const seenCardKeys = new Set<string>();

  for (let i = 0; i < setIds.length; i += BATCH) {
    const batch = setIds.slice(i, i + BATCH);
    const url = `https://prices.cardcorpus.com/sets.json?sets=${batch.map(encodeURIComponent).join(",")}`;
    process.stdout.write(`Prices ${i + 1}-${Math.min(i + BATCH, setIds.length)} / ${setIds.length}\r`);
    let payload: {
      sets: Record<string, Record<string, Record<string, VariantPrice>>>;
    };
    try {
      payload = await fetchJson(url);
    } catch (err) {
      console.warn(`\nBatch failed, retrying one-by-one`, err);
      payload = { sets: {} };
      for (const id of batch) {
        try {
          const one = await fetchJson<{
            sets: Record<string, Record<string, Record<string, VariantPrice>>>;
          }>(`https://prices.cardcorpus.com/sets.json?sets=${encodeURIComponent(id)}`);
          Object.assign(payload.sets, one.sets);
        } catch (inner) {
          console.warn(`  skip ${id}`, inner);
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
          const usdFromTcg = tcg;
          const usdFromCm = cm != null ? eurToUsd(cm, usdPerEur) : null;
          const sources = (usdFromTcg != null ? 1 : 0) + (usdFromCm != null ? 1 : 0);
          const usd =
            usdFromTcg != null && usdFromCm != null
              ? (usdFromTcg + usdFromCm) / 2
              : (usdFromTcg ?? usdFromCm ?? 0);
          const id = `${setId}/${cardId}/${variant}`;
          prices[id] = {
            usd,
            tcgplayerUsd: usdFromTcg,
            cardmarketEur: cm,
            change30d: pickChange(quote),
            sources,
          };
          expandedCards.push({
            ...base,
            id,
            variant,
          });
          seenCardKeys.add(`${setId}/${cardId}`);
        }
      }
    }

    await new Promise((r) => setTimeout(r, 120));
  }

  // Keep unpriced catalog cards (default variant) so search still finds them.
  for (const base of baseCards) {
    const key = `${base.setId}/${base.cardId}`;
    if (seenCardKeys.has(key)) continue;
    expandedCards.push(base);
  }

  fs.writeFileSync(path.join(ROOT, "market/prices.json"), JSON.stringify(prices));
  fs.writeFileSync(path.join(ROOT, "catalog/cards.json"), JSON.stringify(expandedCards));

  const metaPath = path.join(ROOT, "ingest-meta.json");
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  meta.priced = Object.keys(prices).length;
  meta.totalCards = expandedCards.length;
  meta.generatedAt = new Date().toISOString();
  meta.fxDate = fxDate;
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

  console.log(`\nPriced ${Object.keys(prices).length} variants; catalog rows ${expandedCards.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
