import fs from "node:fs";
import path from "node:path";
import type {
  FormulaId,
  HorizonId,
  RankEntry,
  RanksFile,
} from "@/lib/types";

const RANKS_PATH = path.join(process.cwd(), "data", "market", "ranks.json");

const EMPTY: RanksFile = {
  asOf: null,
  formulas: {
    v1: { months: [], years: [] },
    v2: { months: [], years: [] },
  },
};

export function getRanksPath(): string {
  return RANKS_PATH;
}

export function loadRanks(): RanksFile {
  try {
    if (!fs.existsSync(RANKS_PATH)) return EMPTY;
    const raw = JSON.parse(fs.readFileSync(RANKS_PATH, "utf8")) as RanksFile;
    return {
      asOf: raw.asOf ?? null,
      formulas: {
        v1: {
          months: raw.formulas?.v1?.months ?? [],
          years: raw.formulas?.v1?.years ?? [],
        },
        v2: {
          months: raw.formulas?.v2?.months ?? [],
          years: raw.formulas?.v2?.years ?? [],
        },
      },
    };
  } catch {
    return EMPTY;
  }
}

export function getRankList(
  formula: FormulaId,
  horizon: HorizonId,
): RankEntry[] {
  return loadRanks().formulas[formula][horizon];
}

export function getCardRanks(id: string): {
  v1: { months?: RankEntry; years?: RankEntry };
  v2: { months?: RankEntry; years?: RankEntry };
} {
  const ranks = loadRanks();
  const find = (list: RankEntry[]) => list.find((r) => r.id === id);
  return {
    v1: {
      months: find(ranks.formulas.v1.months),
      years: find(ranks.formulas.v1.years),
    },
    v2: {
      months: find(ranks.formulas.v2.months),
      years: find(ranks.formulas.v2.years),
    },
  };
}

export function writeRanks(file: RanksFile): void {
  fs.mkdirSync(path.dirname(RANKS_PATH), { recursive: true });
  fs.writeFileSync(RANKS_PATH, JSON.stringify(file, null, 2) + "\n");
}
