export type CurrencyCode = "USD" | "GBP" | "EUR" | "CAD" | "AUD" | "JPY";

export type FormulaId = "v1" | "v2";
export type HorizonId = "months" | "years";
export type LanguageFilter = "all" | "en" | "ja" | "zh";
export type EraFilter = "all" | "vintage" | "modern";

export type CardRow = {
  id: string;
  language: string;
  set_id: string;
  set_name: string;
  set_name_en: string;
  number: string;
  name: string;
  name_en: string;
  rarity: string | null;
  card_type: string | null;
  release_date: string | null;
  image_id: string | null;
  artist: string | null;
};

export type PriceHistoryPoint = {
  date: string;
  price: number;
};

export type CardPrice = {
  valueUsd: number;
  tcgplayerUsd: number | null;
  cardmarketEur: number | null;
  currency: "USD";
  asOf: string;
  history: PriceHistoryPoint[];
  change30d: number | null;
  change90d: number | null;
  change365d: number | null;
  variant: string | null;
  sources: string[];
};

export type PricesFile = {
  asOf: string | null;
  source: string;
  cards: Record<string, CardPrice>;
};

export type RankEntry = {
  id: string;
  score: number;
  changePct: number;
  rank: number;
  rationale: string;
};

export type RanksFile = {
  asOf: string | null;
  formulas: {
    v1: { months: RankEntry[]; years: RankEntry[] };
    v2: { months: RankEntry[]; years: RankEntry[] };
  };
};

export type FxFile = {
  asOf: string;
  base: "USD";
  source: string;
  rates: Record<string, number>;
};

export const CURRENCIES: CurrencyCode[] = [
  "USD",
  "GBP",
  "EUR",
  "CAD",
  "AUD",
  "JPY",
];

export const CURRENCY_COOKIE = "pv_currency";

/** XY era start - Vintage before this, Modern on/after. */
export const MODERN_ERA_START = "2013-10-12";

export const MIN_RANK_PRICE_USD = 5;
export const CHANGE_CAP = 2.5;
