export type CatalogLang = "en" | "ja" | "zh-Hans" | "zh-Hant";
export type LangFilter = "all" | "en" | "ja" | "zh";
export type CurrencyCode = "USD" | "GBP" | "EUR" | "CAD" | "AUD" | "JPY";
export type Horizon = "months" | "years";
export type Formula = "v1" | "v2";
export type EraFilter = "all" | "vintage" | "modern";

export type SlimCard = {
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
  language: CatalogLang;
  catalog: string;
  released: string | null;
  image: string | null;
};

export type PriceRow = {
  usd: number;
  tcgplayerUsd: number | null;
  cardmarketEur: number | null;
  change30d: number | null;
  change7d?: number | null;
  sources: number;
};

export type RankEntry = {
  id: string;
  score: number;
  trend: number;
  volatility: number;
  liquidity: number;
  popularity?: number;
  typeBoost?: number;
  setHeat?: number;
  pattern?: number;
  rationale: string;
};

export type RanksFile = {
  generatedAt: string;
  months: { v1: RankEntry[]; v2: RankEntry[] };
  years: { v1: RankEntry[]; v2: RankEntry[] };
};

export type FxFile = {
  base: "USD";
  date: string;
  rates: Record<CurrencyCode, number>;
};

export type IngestMeta = {
  catalogs: Record<string, { cards: number; sets: number }>;
  priced: number;
  totalCards: number;
  generatedAt: string;
  sources: string[];
};
