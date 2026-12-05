import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type {
  FxFile,
  IngestMeta,
  PriceRow,
  RanksFile,
  SlimCard,
} from "../types";

const DATA_ROOT = path.join(process.cwd(), "data");

function readJson<T>(rel: string, fallback: T): T {
  const full = path.join(DATA_ROOT, rel);
  const gz = `${full}.gz`;
  if (fs.existsSync(gz)) {
    return JSON.parse(zlib.gunzipSync(fs.readFileSync(gz)).toString("utf8")) as T;
  }
  if (!fs.existsSync(full)) return fallback;
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

let cardsCache: SlimCard[] | null = null;
let cardsById: Map<string, SlimCard> | null = null;
let pricesCache: Record<string, PriceRow> | null = null;
let ranksCache: RanksFile | null = null;
let fxCache: FxFile | null = null;
let setsCache: Record<string, { name: string; released: string | null; catalog: string }> | null =
  null;

export function readCards(): SlimCard[] {
  if (!cardsCache) {
    cardsCache = readJson<SlimCard[]>("catalog/cards.json", []);
  }
  return cardsCache;
}

export function getCard(id: string): SlimCard | undefined {
  if (!cardsById) {
    cardsById = new Map(readCards().map((c) => [c.id, c]));
  }
  return cardsById.get(id);
}

export function readPrices(): Record<string, PriceRow> {
  if (!pricesCache) {
    pricesCache = readJson<Record<string, PriceRow>>("market/prices.json", {});
  }
  return pricesCache;
}

export function getPrice(id: string): PriceRow | undefined {
  return readPrices()[id];
}

export function readRanks(): RanksFile {
  if (!ranksCache) {
    ranksCache = readJson<RanksFile>("ranks.json", {
      generatedAt: "",
      months: { v1: [], v2: [] },
      years: { v1: [], v2: [] },
    });
  }
  return ranksCache;
}

export function readFx(): FxFile {
  if (!fxCache) {
    fxCache = readJson<FxFile>("market/fx.json", {
      base: "USD",
      date: "",
      rates: { USD: 1, GBP: 0.77, EUR: 0.93, CAD: 1.43, AUD: 1.52, JPY: 161 },
    });
  }
  return fxCache;
}

export function readSets() {
  if (!setsCache) {
    setsCache = readJson("catalog/sets.json", {});
  }
  return setsCache!;
}

export function readMeta(): IngestMeta {
  return readJson<IngestMeta>("ingest-meta.json", {
    catalogs: {},
    priced: 0,
    totalCards: 0,
    generatedAt: "",
    sources: [],
  });
}

export function resetDataCaches() {
  cardsCache = null;
  cardsById = null;
  pricesCache = null;
  ranksCache = null;
  fxCache = null;
  setsCache = null;
}
