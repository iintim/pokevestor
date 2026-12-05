import { shortDash, isVintage } from "../format";
import type { EraFilter, LangFilter, SlimCard } from "../types";
import { getCard, getPrice, readCards } from "./store";

export function mapCard(card: SlimCard): SlimCard {
  return {
    ...card,
    name: shortDash(card.name),
    englishName: shortDash(card.englishName),
    setName: shortDash(card.setName),
    rarity: shortDash(card.rarity),
    variant: shortDash(card.variant),
  };
}

export function matchesLang(card: SlimCard, lang: LangFilter): boolean {
  if (lang === "all") return true;
  if (lang === "en") return card.language === "en";
  if (lang === "ja") return card.language === "ja";
  if (lang === "zh") return card.language === "zh-Hans" || card.language === "zh-Hant";
  return true;
}

export function matchesEra(card: SlimCard, era: EraFilter): boolean {
  if (era === "all") return true;
  const vintage = isVintage(card.released);
  return era === "vintage" ? vintage : !vintage;
}

export function searchCards(opts: {
  q?: string;
  lang?: LangFilter;
  era?: EraFilter;
  maxPriceUsd?: number | null;
  pricedOnly?: boolean;
  limit?: number;
}): SlimCard[] {
  const q = (opts.q ?? "").trim().toLowerCase();
  const lang = opts.lang ?? "all";
  const era = opts.era ?? "all";
  const limit = opts.limit ?? 48;
  const out: SlimCard[] = [];

  for (const raw of readCards()) {
    const card = mapCard(raw);
    if (!matchesLang(card, lang)) continue;
    if (!matchesEra(card, era)) continue;

    const price = getPrice(card.id);
    if (opts.pricedOnly && !price) continue;
    if (opts.maxPriceUsd != null) {
      if (!price || price.usd >= opts.maxPriceUsd) continue;
    }

    if (q) {
      const hay = `${card.name} ${card.englishName} ${card.setName} ${card.number} ${card.rarity}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    out.push(card);
    if (out.length >= limit) break;
  }

  return out;
}

export function getMappedCard(id: string): SlimCard | undefined {
  const card = getCard(id);
  return card ? mapCard(card) : undefined;
}
