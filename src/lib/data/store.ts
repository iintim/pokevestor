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

export type SetMeta = {
  name: string;
  released: string | null;
  catalog: string;
  englishName?: string;
};

export type LiveSnapshot = {
  cards: SlimCard[];
  prices: Record<string, PriceRow>;
  ranks: RanksFile;
  fx: FxFile;
  sets: Record<string, SetMeta>;
  meta: IngestMeta;
};

function readJson<T>(rel: string, fallback: T): T {
  const full = path.join(DATA_ROOT, rel);
  const gz = `${full}.gz`;
  if (fs.existsSync(gz)) {
    return JSON.parse(zlib.gunzipSync(fs.readFileSync(gz)).toString("utf8")) as T;
  }
  if (!fs.existsSync(full)) return fallback;
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

type StoreState = {
  live: LiveSnapshot | null;
  cardsCache: SlimCard[] | null;
  cardsById: Map<string, SlimCard> | null;
  pricesCache: Record<string, PriceRow> | null;
  ranksCache: RanksFile | null;
  fxCache: FxFile | null;
  setsCache: Record<string, SetMeta> | null;
  metaCache: IngestMeta | null;
  dataGeneration: number;
};

const globalStore = globalThis as typeof globalThis & { __pokevestorStore?: StoreState };

function store(): StoreState {
  if (!globalStore.__pokevestorStore) {
    globalStore.__pokevestorStore = {
      live: null,
      cardsCache: null,
      cardsById: null,
      pricesCache: null,
      ranksCache: null,
      fxCache: null,
      setsCache: null,
      metaCache: null,
      dataGeneration: 0,
    };
  }
  return globalStore.__pokevestorStore;
}

export function getDataGeneration(): number {
  return store().dataGeneration;
}

export function applyLiveSnapshot(snapshot: LiveSnapshot) {
  const s = store();
  s.live = snapshot;
  s.cardsCache = snapshot.cards;
  s.cardsById = new Map(snapshot.cards.map((c) => [c.id, c]));
  s.pricesCache = snapshot.prices;
  s.ranksCache = snapshot.ranks;
  s.fxCache = snapshot.fx;
  s.setsCache = snapshot.sets;
  s.metaCache = snapshot.meta;
  s.dataGeneration += 1;
}

export function readCards(): SlimCard[] {
  const s = store();
  if (s.live) return s.live.cards;
  if (!s.cardsCache) {
    s.cardsCache = readJson<SlimCard[]>("catalog/cards.json", []);
  }
  return s.cardsCache;
}

export function getCard(id: string): SlimCard | undefined {
  const s = store();
  if (!s.cardsById) {
    s.cardsById = new Map(readCards().map((c) => [c.id, c]));
  }
  return s.cardsById.get(id);
}

export function readPrices(): Record<string, PriceRow> {
  const s = store();
  if (s.live) return s.live.prices;
  if (!s.pricesCache) {
    s.pricesCache = readJson<Record<string, PriceRow>>("market/prices.json", {});
  }
  return s.pricesCache;
}

export function getPrice(id: string): PriceRow | undefined {
  return readPrices()[id];
}

export function readRanks(): RanksFile {
  const s = store();
  if (s.live) return s.live.ranks;
  if (!s.ranksCache) {
    s.ranksCache = readJson<RanksFile>("ranks.json", {
      generatedAt: "",
      months: { v1: [], v2: [] },
      years: { v1: [], v2: [] },
    });
  }
  return s.ranksCache;
}

export function readFx(): FxFile {
  const s = store();
  if (s.live) return s.live.fx;
  if (!s.fxCache) {
    s.fxCache = readJson<FxFile>("market/fx.json", {
      base: "USD",
      date: "",
      rates: { USD: 1, GBP: 0.77, EUR: 0.93, CAD: 1.43, AUD: 1.52, JPY: 161 },
    });
  }
  return s.fxCache;
}

export function readSets() {
  const s = store();
  if (s.live) return s.live.sets;
  if (!s.setsCache) {
    s.setsCache = readJson("catalog/sets.json", {});
  }
  return s.setsCache!;
}

export function readMeta(): IngestMeta {
  const s = store();
  if (s.live) return s.live.meta;
  if (!s.metaCache) {
    s.metaCache = readJson<IngestMeta>("ingest-meta.json", {
      catalogs: {},
      priced: 0,
      totalCards: 0,
      generatedAt: "",
      sources: [],
    });
  }
  return s.metaCache;
}

export function resetDataCaches() {
  const s = store();
  s.live = null;
  s.cardsCache = null;
  s.cardsById = null;
  s.pricesCache = null;
  s.ranksCache = null;
  s.fxCache = null;
  s.setsCache = null;
  s.metaCache = null;
  s.dataGeneration += 1;
}
