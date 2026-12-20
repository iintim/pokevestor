import { shortDash, isVintage } from "../format";
import { rankSearchHits, toSearchDoc, type SearchDoc } from "../search/match";
import type { EraFilter, LangFilter, SlimCard } from "../types";
import { getCard, getDataGeneration, getPrice, readCards } from "./store";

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

const searchGlobal = globalThis as typeof globalThis & {
  __pokeyieldSearchDocs?: SearchDoc[] | null;
  __pokeyieldSearchGen?: number;
};

function getSearchDocs(): SearchDoc[] {
  const gen = getDataGeneration();
  if (!searchGlobal.__pokeyieldSearchDocs || searchGlobal.__pokeyieldSearchGen !== gen) {
    searchGlobal.__pokeyieldSearchDocs = readCards().map((raw) => toSearchDoc(mapCard(raw)));
    searchGlobal.__pokeyieldSearchGen = gen;
  }
  return searchGlobal.__pokeyieldSearchDocs;
}

export function searchCards(opts: {
  q?: string;
  lang?: LangFilter;
  era?: EraFilter;
  maxPriceUsd?: number | null;
  pricedOnly?: boolean;
  limit?: number;
}): SlimCard[] {
  const q = (opts.q ?? "").trim();
  const lang = opts.lang ?? "all";
  const era = opts.era ?? "all";
  const limit = opts.limit ?? 48;

  const filtered: SearchDoc[] = [];
  for (const doc of getSearchDocs()) {
    const card = doc.card;
    if (!matchesLang(card, lang)) continue;
    if (!matchesEra(card, era)) continue;

    const price = getPrice(card.id);
    if (opts.pricedOnly && !price) continue;
    if (opts.maxPriceUsd != null) {
      if (!price || price.usd >= opts.maxPriceUsd) continue;
    }
    filtered.push(doc);
  }

  if (!q) return filtered.slice(0, limit).map((d) => d.card);
  return rankSearchHits(q, filtered, limit);
}

export function getMappedCard(id: string): SlimCard | undefined {
  const card = getCard(id);
  return card ? mapCard(card) : undefined;
}
