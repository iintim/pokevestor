import type { PriceRow, SlimCard } from "../types";

export type SearchDoc = {
  card: SlimCard;
  name: string;
  english: string;
  hay: string;
  tokens: string[];
  usd: number | null;
  sources: number;
  change30d: number | null;
  tcgUsd: number | null;
  cmUsd: number | null;
};

const POPULAR = [
  "pikachu",
  "charizard",
  "mewtwo",
  "mew",
  "umbreon",
  "espeon",
  "gengar",
  "lugia",
  "rayquaza",
  "eevee",
  "blastoise",
  "venusaur",
  "dragonite",
  "gyarados",
  "snorlax",
  "lucario",
  "greninja",
  "mimikyu",
  "gardevoir",
];

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;
// Recency lets a current chase printing outrank a higher static price.
const RECENCY_WEIGHT = 3.4;
// Two markets that disagree by this much are treated as a thin quote.
const SPREAD_LIMIT = 3;
// A 50% monthly jump is treated as noise unless the quote is otherwise solid.
const NOISY_MOVE = 0.5;

function popularityBoost(doc: SearchDoc, query: string): number {
  const hay = `${doc.english} ${doc.name}`;
  let boost = 0;
  for (const name of POPULAR) {
    if (!hay.includes(name)) continue;
    if (name.startsWith(query) || query.startsWith(name) || name.includes(query)) {
      boost = Math.max(boost, name === "pikachu" || name === "charizard" ? 180 : 120);
    } else {
      boost = Math.max(boost, 40);
    }
  }
  return boost;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, " ")
    .trim();
}

function tokensOf(value: string): string[] {
  return normalize(value).split(/\s+/).filter(Boolean);
}

function levenshtein(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function languageRank(language: SlimCard["language"]): number {
  if (language === "en") return 0;
  if (language === "ja") return 1;
  return 2;
}

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const raw = value.length === 4 ? `${value}-01-01` : value;
  const ts = Date.parse(raw);
  return Number.isFinite(ts) ? ts : null;
}

function recency(released: string | null, asOf: string): number {
  const releasedAt = parseTime(released);
  const asOfAt = parseTime(asOf) ?? Date.now();
  if (releasedAt == null) return 0;
  const ageYears = Math.max(0, (asOfAt - releasedAt) / YEAR_MS);
  return 1 / (1 + ageYears);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function quoteSpread(doc: SearchDoc): number | null {
  if (doc.tcgUsd == null || doc.cmUsd == null || doc.tcgUsd <= 0 || doc.cmUsd <= 0) return null;
  return Math.max(doc.tcgUsd, doc.cmUsd) / Math.min(doc.tcgUsd, doc.cmUsd);
}

function isThinQuote(doc: SearchDoc): boolean {
  if (doc.usd == null) return true;
  if (doc.sources < 2) return true;
  const spread = quoteSpread(doc);
  return spread != null && spread >= SPREAD_LIMIT;
}

function rankingPrice(doc: SearchDoc): number {
  if (doc.usd == null) return 0;
  const spread = quoteSpread(doc);
  if (doc.tcgUsd != null && doc.cmUsd != null && spread != null && spread >= SPREAD_LIMIT) {
    return Math.min(doc.tcgUsd, doc.cmUsd);
  }
  return doc.usd;
}

function rankingChange(doc: SearchDoc): number {
  if (doc.change30d == null || isThinQuote(doc) || Math.abs(doc.change30d) >= NOISY_MOVE) return 0;
  return doc.change30d;
}

/** Market-heat proxy. Catalog/price data has no sales or search counts. */
export function marketHeat(doc: SearchDoc, asOf: string): number {
  if (doc.usd == null) return -1;
  const thinPenalty = isThinQuote(doc) ? 0.8 : 0;
  return (
    Math.log1p(rankingPrice(doc)) +
    RECENCY_WEIGHT * recency(doc.card.released, asOf) +
    0.5 * rankingChange(doc) +
    0.12 * (isThinQuote(doc) ? 0 : doc.sources) -
    thinPenalty
  );
}

function matchClass(score: number): number {
  if (score >= 900) return 3; // exact, prefix, or query token in the card name
  if (score >= 700) return 2; // substring / weaker token hit
  if (score > 0) return 1; // fuzzy
  return 0;
}

export function toSearchDoc(
  card: SlimCard,
  price?: PriceRow | null,
  usdPerEur = 1.08,
): SearchDoc {
  const name = normalize(card.name);
  const english = normalize(card.englishName);
  const hay = normalize(
    `${card.name} ${card.englishName} ${card.setName} ${card.number} ${card.rarity} ${card.variant}`,
  );
  const tokens = Array.from(new Set([...tokensOf(card.name), ...tokensOf(card.englishName)]));
  return {
    card,
    name,
    english,
    hay,
    tokens,
    usd: price?.usd ?? null,
    sources: price?.sources ?? 0,
    change30d: price?.change30d ?? null,
    tcgUsd: price?.tcgplayerUsd ?? null,
    cmUsd: price?.cardmarketEur != null ? price.cardmarketEur * usdPerEur : null,
  };
}

export function scoreSearchDoc(query: string, doc: SearchDoc): number {
  const q = normalize(query);
  if (!q) return 1;
  const qTokens = tokensOf(query);

  if (doc.name === q || doc.english === q) return 1200;
  if (doc.name.startsWith(q) || doc.english.startsWith(q)) return 980;
  if (doc.tokens.some((t) => t === q || t.startsWith(q))) return 900;
  if (doc.hay.includes(q)) return 720;

  const maxDist = q.length <= 4 ? 1 : 2;
  let bestFuzzy = 0;
  for (const token of doc.tokens) {
    if (!token) continue;
    if (q.length >= 3 && token.length >= 3) {
      const dist = levenshtein(q, token, maxDist);
      if (dist <= maxDist) bestFuzzy = Math.max(bestFuzzy, 680 - dist * 80);
      const prefix = token.slice(0, q.length);
      const prefixDist = levenshtein(q, prefix, maxDist);
      if (prefixDist <= maxDist) bestFuzzy = Math.max(bestFuzzy, 640 - prefixDist * 70);
    }
  }

  if (qTokens.length > 1) {
    const allTokensHit = qTokens.every((qt) =>
      doc.tokens.some((t) => t.startsWith(qt) || t.includes(qt) || levenshtein(qt, t, 1) <= 1),
    );
    if (allTokensHit) bestFuzzy = Math.max(bestFuzzy, 760);
  }

  return bestFuzzy;
}

export function rankSearchHits(query: string, docs: SearchDoc[], limit: number, asOf = ""): SlimCard[] {
  const q = normalize(query);
  const scored: Array<{
    doc: SearchDoc;
    score: number;
    klass: number;
    pop: number;
    heat: number;
    dist: number;
  }> = [];
  for (const doc of docs) {
    const score = scoreSearchDoc(query, doc);
    if (score <= 0) continue;
    const dist = Math.min(
      levenshtein(q, doc.english || doc.name, 12),
      levenshtein(q, doc.name, 12),
    );
    scored.push({
      doc,
      score,
      klass: matchClass(score),
      pop: popularityBoost(doc, q),
      heat: marketHeat(doc, asOf),
      dist,
    });
  }
  scored.sort(
    (a, b) =>
      b.klass - a.klass ||
      languageRank(a.doc.card.language) - languageRank(b.doc.card.language) ||
      b.pop - a.pop ||
      b.heat - a.heat ||
      b.score - a.score ||
      a.dist - b.dist ||
      a.doc.card.englishName.localeCompare(b.doc.card.englishName) ||
      a.doc.card.id.localeCompare(b.doc.card.id),
  );
  return scored.slice(0, limit).map((s) => s.doc.card);
}
