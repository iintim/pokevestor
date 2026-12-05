/**
 * Ingest English CardCorpus catalog into data/pokemon.db
 */
import fs from "node:fs";
import path from "node:path";
import { getDb, ensureSchema, getDbPath } from "../src/lib/db";

const CARDS_URL = "https://pokemon.cardcorpus.com/v1/cards/english.json";
const SETS_URL = "https://pokemon.cardcorpus.com/v1/sets/english.json";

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

async function main() {
  console.log("Fetching English sets...");
  const setsPayload = await fetchJson<{ sets: CorpusSet[] }>(SETS_URL);
  const setMap = new Map<string, CorpusSet>();
  for (const s of setsPayload.sets ?? []) setMap.set(s.id, s);

  console.log("Fetching English cards...");
  const cardsPayload = await fetchJson<{ cards: CorpusCard[]; cardCount: number }>(
    CARDS_URL,
  );
  const cards = cardsPayload.cards ?? [];
  console.log(`Loaded ${cards.length} cards`);

  fs.mkdirSync(path.dirname(getDbPath()), { recursive: true });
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
      const cardId = `${c.set}/${c.id}`;
      upsert.run({
        id: cardId,
        language: "en",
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
  const count = (
    db.prepare("SELECT COUNT(*) AS c FROM cards WHERE language = 'en'").get() as {
      c: number;
    }
  ).c;
  console.log(`Upserted English cards. EN count=${count}. DB=${getDbPath()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
