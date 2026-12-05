import { cookies } from "next/headers";
import { getFxRates } from "@/lib/data/fx";
import {
  CURRENCIES,
  CURRENCY_COOKIE,
  type CurrencyCode,
} from "@/lib/types";

export function isCurrencyCode(value: string | undefined | null): value is CurrencyCode {
  return !!value && (CURRENCIES as string[]).includes(value);
}

export async function getDisplayCurrency(): Promise<CurrencyCode> {
  const jar = await cookies();
  const raw = jar.get(CURRENCY_COOKIE)?.value;
  return isCurrencyCode(raw) ? raw : "USD";
}

export function convertUsd(
  amountUsd: number,
  currency: CurrencyCode,
  rates: Record<string, number>,
): number {
  if (currency === "USD") return amountUsd;
  const rate = rates[currency];
  if (!rate || !Number.isFinite(rate)) return amountUsd;
  return amountUsd * rate;
}

export function formatMoney(
  amountUsd: number | null | undefined,
  currency: CurrencyCode,
  rates: Record<string, number>,
): string {
  if (amountUsd == null || Number.isNaN(amountUsd)) return "-";
  const value = convertUsd(amountUsd, currency, rates);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export async function getCurrencyContext(): Promise<{
  currency: CurrencyCode;
  rates: Record<string, number>;
}> {
  const currency = await getDisplayCurrency();
  const fx = getFxRates();
  return { currency, rates: fx.rates };
}

export function budgetInUsd(
  maxPriceDisplay: number,
  currency: CurrencyCode,
  rates: Record<string, number>,
): number {
  if (currency === "USD") return maxPriceDisplay;
  const rate = rates[currency];
  if (!rate || rate <= 0) return maxPriceDisplay;
  return maxPriceDisplay / rate;
}
