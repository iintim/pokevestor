import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "data");
const CATALOGS = [
  { id: "english", language: "en" as const },
  { id: "japanese", language: "ja" as const },
  { id: "zh-hans", language: "zh-Hans" as const },
  { id: "zh-hant", language: "zh-Hant" as const },
];

type RawCard = {
  set: string;
  id: string;
  name: string;
  englishName?: string;
  number?: { printed?: string; short?: string };
  rarity?: string;
  cardType?: string;
  language?: string;
  released?: { date?: string };
  picture?: { front?: { image?: string } };
};

function shortDash(value: string): string {
  return value.replace(/[\u2012\u2013\u2014\u2015\u2212]/g, "-");
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "PokeYield/1.0" },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return (await res.json()) as T;
}

async function main() {
  fs.mkdirSync(path.join(ROOT, "catalog"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "market"), { recursive: true });

  const cards: Array<Record<string, unknown>> = [];
  const sets: Record<string, { name: string; released: string | null; catalog: string; englishName: string }> = {};
  const metaCatalogs: Record<string, { cards: number; sets: number }> = {};

  for (const catalog of CATALOGS) {
    console.log(`Fetching ${catalog.id} sets…`);
    const setsPayload = await fetchJson<{
      sets: Array<{
        id: string;
        name: string;
        englishName?: string;
        released?: { date?: string };
        cardCount?: number;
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

    console.log(`Fetching ${catalog.id} cards…`);
    const cardsPayload = await fetchJson<{ cards: RawCard[] }>(
      `https://pokemon.cardcorpus.com/v1/cards/${catalog.id}.json`,
    );

    // One row per card (default variant placeholder). Variants expanded during price ingest.
    let count = 0;
    for (const raw of cardsPayload.cards) {
      const setMeta = sets[raw.set];
      const baseId = `${raw.set}/${raw.id}`;
      cards.push({
        id: baseId,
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

    metaCatalogs[catalog.id] = {
      cards: count,
      sets: setsPayload.sets.length,
    };
    console.log(`  ${catalog.id}: ${count} cards, ${setsPayload.sets.length} sets`);
  }

  fs.writeFileSync(path.join(ROOT, "catalog/cards.json"), JSON.stringify(cards));
  fs.writeFileSync(path.join(ROOT, "catalog/sets.json"), JSON.stringify(sets));
  fs.writeFileSync(
    path.join(ROOT, "ingest-meta.json"),
    JSON.stringify(
      {
        catalogs: metaCatalogs,
        priced: 0,
        totalCards: cards.length,
        generatedAt: new Date().toISOString(),
        sources: [
          "CardCorpus pokemon.cardcorpus.com (CC BY 4.0)",
          "CardCorpus prices.cardcorpus.com",
          "Frankfurter / ECB FX",
        ],
      },
      null,
      2,
    ),
  );

  console.log(`Wrote ${cards.length} catalog cards`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
