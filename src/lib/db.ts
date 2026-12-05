import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const DB_PATH = path.join(process.cwd(), "data", "pokemon.db");

let cached: Database.Database | null = null;

export function getDbPath(): string {
  return DB_PATH;
}

export function ensureSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      language TEXT NOT NULL,
      set_id TEXT NOT NULL,
      set_name TEXT NOT NULL,
      set_name_en TEXT NOT NULL,
      number TEXT NOT NULL,
      name TEXT NOT NULL,
      name_en TEXT NOT NULL,
      rarity TEXT,
      card_type TEXT,
      release_date TEXT,
      image_id TEXT,
      artist TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_cards_name ON cards(name);
    CREATE INDEX IF NOT EXISTS idx_cards_name_en ON cards(name_en);
    CREATE INDEX IF NOT EXISTS idx_cards_set_name ON cards(set_name);
    CREATE INDEX IF NOT EXISTS idx_cards_number ON cards(number);
    CREATE INDEX IF NOT EXISTS idx_cards_language ON cards(language);
    CREATE INDEX IF NOT EXISTS idx_cards_set_id ON cards(set_id);
  `);
}

export function getDb(): Database.Database {
  if (cached) return cached;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  ensureSchema(db);
  cached = db;
  return db;
}

export function cardCount(): number {
  try {
    const row = getDb().prepare("SELECT COUNT(*) AS c FROM cards").get() as {
      c: number;
    };
    return row.c;
  } catch {
    return 0;
  }
}
