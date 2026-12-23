import { shortDash, isVintage } from "../format";
import { rankSearchHits, toSearchDoc, type SearchDoc } from "../search/match";
import type { EraFilter, LangFilter, SlimCard } from "../types";
import { getCard, getDataGeneration, getPrice, readCards, readFx, readMeta } from "./store";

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

const SEARCH_DOC_VERSION = 3;

const searchGlobal = globalThis as typeof globalThis & {
  __pokevestorSearchDocs?: SearchDoc[] | null;
  __pokevestorSearchGen?: number;
  __pokevestorSearchVer?: number;
};

function getSearchDocs(): SearchDoc[] {
  const gen = getDataGeneration();
  if (
    !searchGlobal.__pokevestorSearchDocs ||
    searchGlobal.__pokevestorSearchGen !== gen ||
    searchGlobal.__pokevestorSearchVer !== SEARCH_DOC_VERSION
  ) {
    const eurRate = readFx().rates.EUR;
    const usdPerEur = eurRate ? 1 / eurRate : 1.08;
    searchGlobal.__pokevestorSearchDocs = readCards().map((raw) => {
      const card = mapCard(raw);
      return toSearchDoc(card, getPrice(card.id), usdPerEur);
    });
    searchGlobal.__pokevestorSearchGen = gen;
    searchGlobal.__pokevestorSearchVer = SEARCH_DOC_VERSION;
  }
  return searchGlobal.__pokevestorSearchDocs;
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
  return rankSearchHits(q, filtered, limit, readMeta().generatedAt);
}

export function getMappedCard(id: string): SlimCard | undefined {
  const card = getCard(id);
  return card ? mapCard(card) : undefined;
}
