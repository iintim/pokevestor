import type { CurrencyCode, EraFilter, Formula, Horizon, LangFilter } from "./types";

export function parseLang(raw: string | undefined): LangFilter {
  if (raw === "en" || raw === "ja" || raw === "zh") return raw;
  return "all";
}

export function parseEra(raw: string | undefined): EraFilter {
  if (raw === "vintage" || raw === "modern") return raw;
  return "all";
}

export function parseFormula(raw: string | undefined): Formula {
  return raw === "v2" ? "v2" : "v1";
}

export function parseHorizon(raw: string | undefined): Horizon {
  return raw === "years" ? "years" : "months";
}

export function parseMaxPrice(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function budgetPresets(currency: CurrencyCode): number[] {
  switch (currency) {
    case "JPY":
      return [500, 1000, 2500, 5000, 10000];
    case "GBP":
    case "EUR":
      return [5, 10, 25, 50, 100];
    default:
      return [5, 10, 25, 50, 100];
  }
}

export function buildQuery(params: Record<string, string | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "" && v !== "all") sp.set(k, v);
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}
