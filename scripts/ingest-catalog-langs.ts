/**
 * Ingest Japanese + Chinese CardCorpus catalogs into data/pokemon.db
 */
import { getDb, ensureSchema, getDbPath } from "../src/lib/db";

const CATALOGS = [
  { key: "japanese", cardsUrl: "https://pokemon.cardcorpus.com/v1/cards/japanese.json", setsUrl: "https://pokemon.cardcorpus.com/v1/sets/japanese.json" },
  { key: "zh-hans", cardsUrl: "https://pokemon.cardcorpus.com/v1/cards/zh-hans.json", setsUrl: "https://pokemon.cardcorpus.com/v1/sets/zh-hans.json" },
  { key: "zh-hant", cardsUrl: "https://pokemon.cardcorpus.com/v1/cards/zh-hant.json", setsUrl: "https://pokemon.cardcorpus.com/v1/sets/zh-hant.json" },
] as const;

type CorpusCard = {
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
  artist?: string;
  illustrator?: string;
};

type CorpusSet = {
  id: string;
  name: string;
  englishName?: string;
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "PokeVestor/1.0" },
  });
  if (!res.ok) throw new Error(`Fetch failed ${res.status} ${url}`);
  return (await res.json()) as T;
}

async function ingestOne(cardsUrl: string, setsUrl: string, label: string) {
  console.log(`Fetching ${label} sets...`);
  const setsPayload = await fetchJson<{ sets: CorpusSet[] }>(setsUrl);
  const setMap = new Map<string, CorpusSet>();
  for (const s of setsPayload.sets ?? []) setMap.set(s.id, s);

  console.log(`Fetching ${label} cards...`);
  const cardsPayload = await fetchJson<{ cards: CorpusCard[] }>(cardsUrl);
  const cards = cardsPayload.cards ?? [];
  console.log(`Loaded ${cards.length} ${label} cards`);

  const db = getDb();
  ensureSchema(db);
  const upsert = db.prepare(`
    INSERT INTO cards (
      id, language, set_id, set_name, set_name_en, number, name, name_en,
      rarity, card_type, release_date, image_id, artist
    ) VALUES (
      @id, @language, @set_id, @set_name, @set_name_en, @number, @name, @name_en,
      @rarity, @card_type, @release_date, @image_id, @artist
    )
    ON CONFLICT(id) DO UPDATE SET
      language=excluded.language,
      set_id=excluded.set_id,
      set_name=excluded.set_name,
      set_name_en=excluded.set_name_en,
      number=excluded.number,
      name=excluded.name,
      name_en=excluded.name_en,
      rarity=excluded.rarity,
      card_type=excluded.card_type,
      release_date=excluded.release_date,
      image_id=excluded.image_id,
      artist=excluded.artist
  `);

  const tx = db.transaction((rows: CorpusCard[]) => {
    for (const c of rows) {
      const setMeta = setMap.get(c.set);
      upsert.run({
        id: `${c.set}/${c.id}`,
        language: label,
        set_id: c.set,
        set_name: setMeta?.name ?? c.set,
        set_name_en: setMeta?.englishName ?? setMeta?.name ?? c.set,
        number: c.number?.short ?? c.number?.printed ?? c.id,
        name: c.name,
        name_en: c.englishName ?? c.name,
        rarity: c.rarity ?? null,
        card_type: c.cardType ?? null,
        release_date: c.released?.date ?? null,
        image_id: c.picture?.front?.image ?? null,
        artist: c.artist ?? c.illustrator ?? null,
      });
    }
  });
  tx(cards);
  console.log(`Upserted ${cards.length} ${label} cards`);
}

async function main() {
  for (const c of CATALOGS) {
    await ingestOne(c.cardsUrl, c.setsUrl, c.key);
  }
  const db = getDb();
  const counts = db
    .prepare(
      "SELECT language, COUNT(*) AS c FROM cards GROUP BY language ORDER BY language",
    )
    .all() as { language: string; c: number }[];
  console.log("Language counts:", counts);
  console.log(`DB=${getDbPath()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
