import type { PriceRow, RankEntry, SlimCard } from "../types";
import { buildV1Entry, clamp } from "./v1";

const POPULAR = [
  "charizard",
  "pikachu",
  "mewtwo",
  "mew",
  "lugia",
  "umbreon",
  "espeon",
  "gengar",
  "rayquaza",
  "eevee",
  "blastoise",
  "venusaur",
  "dragonite",
  "gyarados",
  "snorlax",
  "lucario",
  "gardevoir",
  "mimikyu",
  "greninja",
  "moonbreon",
];

const HOT_RARITIES = ["illustration", "special illustration", "alt", "secret", "hyper", "gold", "rainbow", "shiny"];

export function popularityBoost(card: SlimCard): number {
  const name = `${card.englishName} ${card.name}`.toLowerCase();
  let boost = 0;
  for (const p of POPULAR) {
    if (name.includes(p)) {
      boost += 0.12;
      break;
    }
  }
  if (name.includes("ex") || name.includes("gx") || name.includes("vstar") || name.includes("vmax")) {
    boost += 0.05;
  }
  return clamp(boost, 0, 0.25);
}

export function typeRarityBoost(card: SlimCard): number {
  let boost = 0;
  if (card.cardType === "pokemon") boost += 0.06;
  const rarity = card.rarity.toLowerCase();
  if (HOT_RARITIES.some((r) => rarity.includes(r))) boost += 0.1;
  if (rarity.includes("holo") || rarity.includes("ultra")) boost += 0.04;
  if (card.variant.includes("first-edition") || card.variant.includes("shadowless")) boost += 0.08;
  return clamp(boost, 0, 0.28);
}

export function setHeatBoost(card: SlimCard, setAvgChange: Map<string, number>): number {
  const avg = setAvgChange.get(card.setId) ?? 0;
  return clamp(avg * 0.35, -0.15, 0.2);
}

export function patternBoost(change30d: number | null, cohortMedian: number): number {
  if (change30d == null) return 0;
  // Small reward when shape matches recent strong risers (positive cohort).
  if (cohortMedian <= 0) return 0;
  const closeness = 1 - Math.min(1, Math.abs(change30d - cohortMedian) / Math.max(0.2, Math.abs(cohortMedian)));
  return clamp(closeness * 0.08, 0, 0.08);
}

export function buildV2Entry(
  card: SlimCard,
  price: PriceRow,
  ctx: {
    setAvgChange: Map<string, number>;
    cohortMedian: number;
    historyTrend?: number | null;
    historyVol?: number | null;
  },
): RankEntry | null {
  const base = buildV1Entry(card, price, {
    historyTrend: ctx.historyTrend,
    historyVol: ctx.historyVol,
  });
  if (!base) return null;

  const popularity = popularityBoost(card);
  const typeBoost = typeRarityBoost(card);
  const setHeat = setHeatBoost(card, ctx.setAvgChange);
  const pattern = patternBoost(price.change30d, ctx.cohortMedian);
  const score = base.score + popularity + typeBoost + setHeat + pattern;

  return {
    ...base,
    score,
    popularity,
    typeBoost,
    setHeat,
    pattern,
    rationale: `${base.rationale} · pop ${popularity.toFixed(2)} · type ${typeBoost.toFixed(2)} · set ${setHeat.toFixed(2)}`,
  };
}
