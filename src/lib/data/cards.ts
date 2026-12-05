import "server-only";
import { getDb } from "@/lib/db";
import type { CardRow, LanguageFilter } from "@/lib/types";

function languageClause(lang: LanguageFilter): { sql: string; params: string[] } {
  if (lang === "all") return { sql: "", params: [] };
  if (lang === "en") return { sql: " AND language = ?", params: ["en"] };
  if (lang === "ja") return { sql: " AND language = ?", params: ["ja"] };
  // Chinese groups Hans + Hant
  return {
    sql: " AND language IN (?, ?)",
    params: ["zh-Hans", "zh-Hant"],
  };
}

export function getCardById(id: string): CardRow | null {
  try {
    const row = getDb()
      .prepare("SELECT * FROM cards WHERE id = ?")
      .get(id) as CardRow | undefined;
    return row ?? null;
  } catch {
    return null;
  }
}

export function getCardsByIds(ids: string[]): CardRow[] {
  if (ids.length === 0) return [];
  try {
    const db = getDb();
    const placeholders = ids.map(() => "?").join(",");
    const rows = db
      .prepare(`SELECT * FROM cards WHERE id IN (${placeholders})`)
      .all(...ids) as CardRow[];
    const map = new Map(rows.map((r) => [r.id, r]));
    return ids.map((id) => map.get(id)).filter(Boolean) as CardRow[];
  } catch {
    return [];
  }
}

export function searchCards(opts: {
  q?: string;
  language?: LanguageFilter;
  limit?: number;
  offset?: number;
}): CardRow[] {
  const q = (opts.q ?? "").trim();
  const limit = Math.min(Math.max(opts.limit ?? 40, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const lang = languageClause(opts.language ?? "all");

  try {
    const db = getDb();
    if (!q) {
      return db
        .prepare(
          `SELECT * FROM cards WHERE 1=1${lang.sql} ORDER BY name_en, set_name_en, number LIMIT ? OFFSET ?`,
        )
        .all(...lang.params, limit, offset) as CardRow[];
    }

    const like = `%${q.replace(/[%_]/g, "")}%`;
    return db
      .prepare(
        `SELECT * FROM cards
         WHERE (name LIKE ? OR name_en LIKE ? OR set_name LIKE ? OR set_name_en LIKE ? OR number LIKE ? OR id LIKE ?)
         ${lang.sql}
         ORDER BY
           CASE WHEN name_en LIKE ? THEN 0 WHEN name LIKE ? THEN 1 ELSE 2 END,
           name_en, set_name_en, number
         LIMIT ? OFFSET ?`,
      )
      .all(
        like,
        like,
        like,
        like,
        like,
        like,
        ...lang.params,
        `${q}%`,
        `${q}%`,
        limit,
        offset,
      ) as CardRow[];
  } catch {
    return [];
  }
}

export function autocompleteCards(q: string, limit = 12): CardRow[] {
  return searchCards({ q, limit });
}
