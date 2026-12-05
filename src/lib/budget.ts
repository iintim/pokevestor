import { convertFromUsd } from "./currency";
import { readFx } from "./data/store";
import type { CurrencyCode } from "./types";

/** Convert a budget cap in display currency into a USD ceiling for price filters. */
export function maxPriceToUsd(maxPriceDisplay: number | null, currency: CurrencyCode): number | null {
  if (maxPriceDisplay == null) return null;
  const fx = readFx();
  const rate = fx.rates[currency] ?? 1;
  if (!rate) return maxPriceDisplay;
  return maxPriceDisplay / rate;
}

export function usdToDisplay(amountUsd: number, currency: CurrencyCode): number {
  return convertFromUsd(amountUsd, currency, readFx());
}
