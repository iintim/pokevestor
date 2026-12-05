import { convertUsd } from "@/lib/currency";
import { isVintage } from "@/lib/format";
import {
  MODERN_ERA_START,
  type CardRow,
  type CurrencyCode,
  type EraFilter,
  type LanguageFilter,
} from "@/lib/types";

export function matchesLanguage(card: CardRow, language: LanguageFilter): boolean {
  if (language === "all") return true;
  const set = card.set_id.toLowerCase();
  if (language === "en") {
    return card.language === "en" || set.startsWith("english/");
  }
  if (language === "ja") {
    return card.language === "ja" || set.startsWith("japanese/");
  }
  return (
    card.language === "zh-Hans" ||
    card.language === "zh-Hant" ||
    set.startsWith("zh-hans/") ||
    set.startsWith("zh-hant/")
  );
}

export function matchesEra(card: CardRow, era: EraFilter): boolean {
  if (era === "all") return true;
  const vintage = isVintage(card.release_date, MODERN_ERA_START);
  return era === "vintage" ? vintage : !vintage;
}

export function matchesBudget(
  priceUsd: number | null | undefined,
  maxPrice: number | undefined,
  currency: CurrencyCode,
  rates: Record<string, number>,
): boolean {
  if (!maxPrice) return true;
  if (priceUsd == null) return false;
  const display = convertUsd(priceUsd, currency, rates);
  return display < maxPrice;
}
