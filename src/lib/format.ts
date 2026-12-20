import type { CurrencyCode, RankEntry } from "./types";

/** Normalize em/en/minus dashes to ASCII hyphen. */
export function shortDash(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/[\u2012\u2013\u2014\u2015\u2212]/g, "-")
    .replace(/\s+-\s+/g, " - ")
    .replace(/(\w)-(\w)/g, "$1-$2");
}

export function formatVariant(variant: string | null | undefined): string {
  if (!variant || variant === "default") return "";
  return variant
    .split("-")
    .map((part) => {
      if (part === "1st" || part === "first") return "1st";
      if (part === "edition") return "Edition";
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

export function langBadge(language: string): string {
  switch (language) {
    case "en":
      return "EN";
    case "ja":
      return "JP";
    case "zh-Hans":
      return "CN";
    case "zh-Hant":
      return "TW";
    default:
      return language.toUpperCase().slice(0, 2);
  }
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatPct(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "-";
  const pct = value * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function cardHref(id: string): string {
  return `/cards/${encodeURIComponent(id)}`;
}

export function imageUrl(imageId: string | null | undefined, width: 240 | 480 | 960 = 240): string | null {
  if (!imageId) return null;
  return `https://img.cardcorpus.com/s1/${width}/${imageId}.avif`;
}

export function plainRankNote(
  rank: RankEntry,
  change30d?: number | null,
  period: "month" | "year" = "month",
): string {
  const raw = period === "year" ? rank.trend : (change30d ?? rank.trend);
  const when = period === "year" ? "over the past year" : "in the last month";
  // Yearly ranks store a capped move, so a top or bottom value is not an exact percent.
  const capped = period === "year" && Math.abs(raw) >= 2.5;
  const pct = Math.round(raw * 100);
  const move = capped
    ? raw > 0
      ? `Up a lot ${when}`
      : `Down a lot ${when}`
    : pct > 0
      ? `Up ${pct}% ${when}`
      : pct < 0
        ? `Down ${Math.abs(pct)}% ${when}`
        : `Little change ${when}`;
  const jumpy = rank.volatility >= 1.2 ? "price has been jumpy" : "price has been fairly steady";
  return `${move} · ${jumpy}`;
}

export const VINTAGE_CUTOFF = "2013-10-12";

export function isVintage(released: string | null | undefined): boolean {
  if (!released) return false;
  return released < VINTAGE_CUTOFF;
}
