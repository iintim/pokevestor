import { getDb } from "@/lib/db";
import { loadPrices } from "@/lib/data/prices";
import { writeRanks } from "@/lib/data/ranks";
import { scoreV1 } from "@/lib/ranking/v1";
import { scoreV2 } from "@/lib/ranking/v2";
import type {
  CardRow,
  FormulaId,
  HorizonId,
  RankEntry,
  RanksFile,
} from "@/lib/types";

function rankList(
  scored: { id: string; score: number; changePct: number; rationale: string }[],
): RankEntry[] {
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s, i) => ({
    id: s.id,
    score: Number(s.score.toFixed(3)),
    changePct: Number(s.changePct.toFixed(4)),
    rank: i + 1,
    rationale: s.rationale,
  }));
}

export function computeRanks(): RanksFile {
  const prices = loadPrices();
  const db = getDb();
  const ids = Object.keys(prices.cards);
  const cardMap = new Map<string, CardRow>();

  if (ids.length > 0) {
    const chunk = 500;
    for (let i = 0; i < ids.length; i += chunk) {
      const slice = ids.slice(i, i + chunk);
      const ph = slice.map(() => "?").join(",");
      const rows = db
        .prepare(`SELECT * FROM cards WHERE id IN (${ph})`)
        .all(...slice) as CardRow[];
      for (const r of rows) cardMap.set(r.id, r);
    }
  }

  const formulas: FormulaId[] = ["v1", "v2"];
  const horizons: HorizonId[] = ["months", "years"];
  const out: RanksFile = {
    asOf: new Date().toISOString(),
    formulas: {
      v1: { months: [], years: [] },
      v2: { months: [], years: [] },
    },
  };

  for (const formula of formulas) {
    for (const horizon of horizons) {
      const scored: {
        id: string;
        score: number;
        changePct: number;
        rationale: string;
      }[] = [];

      for (const id of ids) {
        const price = prices.cards[id];
        const card = cardMap.get(id);
        if (!price || !card) continue;
        const parts =
          formula === "v1"
            ? scoreV1(price, horizon)
            : scoreV2(card, price, horizon);
        if (!parts.eligible) continue;
        scored.push({
          id,
          score: parts.score,
          changePct: parts.changePct,
          rationale: parts.rationale,
        });
      }

      out.formulas[formula][horizon] = rankList(scored);
    }
  }

  writeRanks(out);
  return out;
}
