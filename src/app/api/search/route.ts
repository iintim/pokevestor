import { NextResponse } from "next/server";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { searchCards } from "@/lib/data/cards";
import { getPrice } from "@/lib/data/store";
import { parseEra, parseLang, parseMaxPrice } from "@/lib/filters";
import { imageUrl, langBadge } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";
import { CURRENCIES } from "@/lib/currency-shared";

export async function GET(request: Request) {
  void kickRefreshIfStale();
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").slice(0, 80);
  const lang = parseLang(searchParams.get("lang") ?? undefined);
  const era = parseEra(searchParams.get("era") ?? undefined);
  const maxPrice = parseMaxPrice(searchParams.get("maxPrice") ?? undefined);
  const currencyRaw = (searchParams.get("currency") ?? "USD").toUpperCase();
  const currency = (CURRENCIES.includes(currencyRaw as CurrencyCode) ? currencyRaw : "USD") as CurrencyCode;
  const maxUsd = maxPriceToUsd(maxPrice, currency);

  const cards = searchCards({
    q,
    lang,
    era,
    maxPriceUsd: maxUsd,
    limit: 12,
  });

  return NextResponse.json({
    results: cards.map((card) => {
      const price = getPrice(card.id);
      return {
        id: card.id,
        name: card.name,
        englishName: card.englishName,
        setName: card.setName,
        number: card.number,
        variant: card.variant,
        language: card.language,
        badge: langBadge(card.language),
        priced: Boolean(price),
        usd: price?.usd ?? null,
        displayPrice: price ? usdToDisplay(price.usd, currency) : null,
        image: imageUrl(card.image, 240),
      };
    }),
  });
}
