import type { PriceRow, RankEntry, SlimCard } from "../types";

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function liquidityScore(price: PriceRow): number {
  // Prefer multi-source quotes and non-penny prices.
  let score = price.sources * 0.35;
  if (price.usd >= 5) score += 0.25;
  if (price.usd >= 20) score += 0.15;
  if (price.tcgplayerUsd != null) score += 0.15;
  if (price.cardmarketEur != null) score += 0.15;
  return clamp(score, 0, 1.5);
}

export function trendFromChange(change30d: number | null, historyChange?: number | null): number {
  const raw = historyChange ?? change30d ?? 0;
  return clamp(raw, -2.5, 2.5);
}

export function volatilityProxy(change30d: number | null, historyVol?: number | null): number {
  if (historyVol != null) return clamp(historyVol, 0, 2.5);
  const abs = Math.abs(change30d ?? 0);
  // Treat extreme short moves as noisy.
  return clamp(abs * 0.85, 0, 2.5);
}

export function scoreV1(parts: {
  trend: number;
  volatility: number;
  liquidity: number;
}): number {
  return parts.trend - parts.volatility + parts.liquidity;
}

export function passesLiquidityGate(price: PriceRow): boolean {
  return price.usd >= 1 && price.sources >= 1 && (price.change30d != null || price.usd >= 5);
}

export function buildV1Entry(
  card: SlimCard,
  price: PriceRow,
  opts?: { historyTrend?: number | null; historyVol?: number | null },
): RankEntry | null {
  if (!passesLiquidityGate(price)) return null;

  const trend = trendFromChange(price.change30d, opts?.historyTrend);
  const volatility = volatilityProxy(price.change30d, opts?.historyVol);
  const liquidity = liquidityScore(price);
  const score = scoreV1({ trend, volatility, liquidity });

  if (!Number.isFinite(score)) return null;
  // Outlier gate on absurd short-window jumps
  if (Math.abs(price.change30d ?? 0) > 2.5 && opts?.historyTrend == null) return null;

  const rationale = [
    `trend ${(trend * 100).toFixed(0)}%`,
    `vol ${(volatility * 100).toFixed(0)}`,
    `liq ${liquidity.toFixed(2)}`,
    `${price.sources} source${price.sources === 1 ? "" : "s"}`,
  ].join(" · ");

  return {
    id: card.id,
    score,
    trend,
    volatility,
    liquidity,
    rationale,
  };
}
