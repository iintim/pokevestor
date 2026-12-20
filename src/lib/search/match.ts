import type { SlimCard } from "../types";

export type SearchDoc = {
  card: SlimCard;
  name: string;
  english: string;
  hay: string;
  tokens: string[];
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

export function toSearchDoc(card: SlimCard): SearchDoc {
  const name = normalize(card.name);
  const english = normalize(card.englishName);
  const hay = normalize(
    `${card.name} ${card.englishName} ${card.setName} ${card.number} ${card.rarity} ${card.variant}`,
  );
  const tokens = Array.from(new Set([...tokensOf(card.name), ...tokensOf(card.englishName)]));
  return { card, name, english, hay, tokens };
}

export function scoreSearchDoc(query: string, doc: SearchDoc): number {
  const q = normalize(query);
  if (!q) return 1;
  const qTokens = tokensOf(query);

  const latinQuery = /^[a-z0-9 ]+$/.test(q);
  const pop = popularityBoost(doc, q) + (latinQuery && doc.card.language === "en" ? 25 : 0);
  if (doc.name === q || doc.english === q) return 1200 + pop;
  if (doc.name.startsWith(q) || doc.english.startsWith(q)) return 980 + pop;
  if (doc.tokens.some((t) => t.startsWith(q))) return 900 + pop;
  if (doc.hay.includes(q)) return 720 + pop;

  const maxDist = q.length <= 4 ? 1 : 2;
  let bestFuzzy = 0;
  for (const token of doc.tokens) {
    if (!token) continue;
    if (q.length >= 3 && token.length >= 3) {
      const dist = levenshtein(q, token, maxDist);
      if (dist <= maxDist) bestFuzzy = Math.max(bestFuzzy, 780 - dist * 80);
      const prefix = token.slice(0, q.length);
      const prefixDist = levenshtein(q, prefix, maxDist);
      if (prefixDist <= maxDist) bestFuzzy = Math.max(bestFuzzy, 700 - prefixDist * 70);
    }
  }

  if (qTokens.length > 1) {
    const allTokensHit = qTokens.every((qt) =>
      doc.tokens.some((t) => t.startsWith(qt) || t.includes(qt) || levenshtein(qt, t, 1) <= 1),
    );
    if (allTokensHit) bestFuzzy = Math.max(bestFuzzy, 760);
  }

  return bestFuzzy > 0 ? bestFuzzy + pop : 0;
}

export function rankSearchHits(query: string, docs: SearchDoc[], limit: number): SlimCard[] {
  const q = normalize(query);
  const scored: Array<{ card: SlimCard; score: number; dist: number }> = [];
  for (const doc of docs) {
    const score = scoreSearchDoc(query, doc);
    if (score <= 0) continue;
    const dist = Math.min(
      levenshtein(q, doc.english || doc.name, 12),
      levenshtein(q, doc.name, 12),
    );
    scored.push({ card: doc.card, score, dist });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.dist - b.dist ||
      a.card.englishName.localeCompare(b.card.englishName),
  );
  return scored.slice(0, limit).map((s) => s.card);
}
