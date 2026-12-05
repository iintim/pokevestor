import { cookies } from "next/headers";
import type { CurrencyCode, FxFile } from "./types";
import { readFx } from "./data/store";
import { CURRENCIES, CURRENCY_COOKIE } from "./currency-shared";

export { CURRENCIES, CURRENCY_COOKIE } from "./currency-shared";

export async function getActiveCurrency(): Promise<CurrencyCode> {
  const jar = await cookies();
  const raw = jar.get(CURRENCY_COOKIE)?.value?.toUpperCase();
  if (raw && CURRENCIES.includes(raw as CurrencyCode)) {
    return raw as CurrencyCode;
  }
  return "USD";
}

export function convertFromUsd(amountUsd: number, currency: CurrencyCode, fx: FxFile): number {
  const rate = fx.rates[currency] ?? 1;
  return amountUsd * rate;
}

export async function toDisplay(
  amountUsd: number | null | undefined,
  currency?: CurrencyCode,
): Promise<number | null> {
  if (amountUsd == null) return null;
  const active = currency ?? (await getActiveCurrency());
  const fx = readFx();
  return convertFromUsd(amountUsd, active, fx);
}
