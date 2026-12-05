import type { CardRow, CardPrice, HorizonId } from "@/lib/types";
import { scoreV1, type ScoreParts } from "@/lib/ranking/v1";

const POPULAR_NAMES = [
  "charizard",
  "pikachu",
  "mewtwo",
  "umbreon",
  "lugia",
  "rayquaza",
  "mew",
  "gengar",
  "eevee",
  "blastoise",
  "venusaur",
  "dragonite",
  "gyarados",
  "tyranitar",
  "gardevoir",
  "lucario",
  "greninja",
  "mimikyu",
  "espeon",
  "sylveon",
  "leafeon",
  "glaceon",
  "flareon",
  "jolteon",
  "vaporeon",
  "moonbreon",
  "arceus",
  "dialga",
  "palkia",
  "giratina",
  "snorlax",
  "celebi",
  "shiny",
];

const RARITY_BOOSTS: { re: RegExp; boost: number }[] = [
  { re: /\billustrator\b/i, boost: 18 },
  { re: /\bspecial art rare\b|\bsar\b/i, boost: 12 },
  { re: /\bsecret rare\b|\bhyper rare\b/i, boost: 10 },
  { re: /\bgold\b|\brainbow\b/i, boost: 8 },
  { re: /\bvmax\b|\bvstar\b|\bv-union\b/i, boost: 7 },
  { re: /(^|[\s-])ex([\s-]|$)|-ex\b|\bgx\b/i, boost: 5 },
  { re: /\bholo\b|\bfull art\b/i, boost: 3 },
];

function popularityBoost(name: string): number {
  const n = name.toLowerCase();
  let boost = 0;
  for (const p of POPULAR_NAMES) {
    if (n.includes(p)) {
      boost = Math.max(boost, p === "charizard" || p === "pikachu" ? 14 : 9);
    }
  }
  return boost;
}

function rarityBoost(card: CardRow): number {
  const hay = `${card.rarity ?? ""} ${card.name} ${card.name_en} ${card.card_type ?? ""}`;
  let boost = 0;
  for (const { re, boost: b } of RARITY_BOOSTS) {
    if (re.test(hay)) boost = Math.max(boost, b);
  }
  return boost;
}

function setHeatBoost(releaseDate: string | null): number {
  if (!releaseDate) return 0;
  const t = Date.parse(releaseDate.slice(0, 10) + "T00:00:00Z");
  if (!Number.isFinite(t)) return 0;
  const ageDays = (Date.now() - t) / 86400000;
  if (ageDays < 90) return 8;
  if (ageDays < 180) return 5;
  if (ageDays < 365) return 3;
  return 0;
}

/** Small bonus when recent history slopes up smoothly (chase-like shape). */
function chartShapeBoost(price: CardPrice): number {
  const hist = price.history ?? [];
  if (hist.length < 6) return 0;
  const tail = hist.slice(-8);
  let up = 0;
  for (let i = 1; i < tail.length; i++) {
    if (tail[i].price > tail[i - 1].price) up++;
  }
  const first = tail[0].price;
  const last = tail[tail.length - 1].price;
  if (first <= 0) return 0;
  const rise = (last - first) / first;
  if (rise > 0.08 && up >= tail.length * 0.5) return 4;
  if (rise > 0.03 && up >= 3) return 2;
  return 0;
}

export function scoreV2(
  card: CardRow,
  price: CardPrice,
  horizon: HorizonId,
): ScoreParts {
  const base = scoreV1(price, horizon);
  if (!base.eligible) return base;

  const pop = popularityBoost(card.name_en || card.name);
  const rar = rarityBoost(card);
  const heat = setHeatBoost(card.release_date);
  const shape = chartShapeBoost(price);
  const boost = pop + rar + heat + shape;
  const score = base.score + boost;

  const extras: string[] = [];
  if (pop) extras.push("popularity");
  if (rar) extras.push("rarity");
  if (heat) extras.push("set heat");
  if (shape) extras.push("chart shape");
  const rationale =
    extras.length > 0
      ? `${base.rationale} · v2 +${boost.toFixed(0)} (${extras.join(", ")})`
      : base.rationale;

  return { ...base, score, rationale };
}
