import {
  CHANGE_CAP,
  MIN_RANK_PRICE_USD,
  type CardPrice,
  type HorizonId,
} from "@/lib/types";

export type ScoreParts = {
  score: number;
  changePct: number;
  trend: number;
  volatility: number;
  liquidity: number;
  rationale: string;
  eligible: boolean;
};

function clampChange(v: number): number {
  return Math.max(-CHANGE_CAP, Math.min(CHANGE_CAP, v));
}

function historyWindow(
  history: { date: string; price: number }[],
  days: number,
): { date: string; price: number }[] {
  if (history.length === 0) return [];
  const end = new Date(history[history.length - 1].date + "T00:00:00Z").getTime();
  const start = end - days * 86400000;
  return history.filter((p) => {
    const t = new Date(p.date + "T00:00:00Z").getTime();
    return t >= start;
  });
}

function pctChange(points: { price: number }[]): number | null {
  if (points.length < 2) return null;
  const a = points[0].price;
  const b = points[points.length - 1].price;
  if (!a || a <= 0 || !b || b <= 0) return null;
  return (b - a) / a;
}

function volatility(points: { price: number }[]): number {
  if (points.length < 3) return 0.15;
  const rets: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1].price;
    const b = points[i].price;
    if (a > 0 && b > 0) rets.push((b - a) / a);
  }
  if (rets.length < 2) return 0.15;
  const mean = rets.reduce((s, x) => s + x, 0) / rets.length;
  const varSum = rets.reduce((s, x) => s + (x - mean) ** 2, 0) / rets.length;
  return Math.sqrt(varSum);
}

function historySpanDays(history: { date: string }[]): number {
  if (history.length < 2) return 0;
  const a = new Date(history[0].date + "T00:00:00Z").getTime();
  const b = new Date(history[history.length - 1].date + "T00:00:00Z").getTime();
  return Math.max(0, (b - a) / 86400000);
}

function liquidityScore(price: CardPrice, windowLen: number): number {
  let liq = 0;
  if (price.sources.includes("tcgplayer")) liq += 0.35;
  if (price.sources.includes("cardmarket")) liq += 0.35;
  liq += Math.min(0.3, windowLen / 20);
  return liq;
}

export function scoreV1(
  price: CardPrice,
  horizon: HorizonId,
): ScoreParts {
  if (!price.valueUsd || price.valueUsd < MIN_RANK_PRICE_USD) {
    return {
      score: 0,
      changePct: 0,
      trend: 0,
      volatility: 0,
      liquidity: 0,
      rationale: "Below price floor",
      eligible: false,
    };
  }

  const targetDays = horizon === "months" ? 90 : 365;
  const hist = historyWindow(price.history ?? [], targetDays);
  const span = historySpanDays(price.history ?? []);

  if (horizon === "years" && span < 120) {
    return {
      score: 0,
      changePct: 0,
      trend: 0,
      volatility: 0,
      liquidity: 0,
      rationale: "Insufficient history span for years",
      eligible: false,
    };
  }

  let change: number | null = pctChange(hist);
  if (change == null) {
    if (horizon === "months") {
      if (price.change90d != null) change = price.change90d;
      else if (price.change30d != null) change = price.change30d * 2.5;
    } else if (price.change365d != null) {
      change = price.change365d;
    }
  }

  const hasValue = price.valueUsd > 0;
  const hasHist = (price.history?.length ?? 0) >= 2;
  const hasChange = change != null || price.change30d != null;
  if (!hasValue || (!hasHist && !hasChange)) {
    return {
      score: 0,
      changePct: 0,
      trend: 0,
      volatility: 0,
      liquidity: 0,
      rationale: "Insufficient liquidity evidence",
      eligible: false,
    };
  }

  const changePct = clampChange(change ?? price.change30d ?? 0);
  const trend = changePct * 100;
  const vol = volatility(hist.length >= 3 ? hist : price.history ?? []);
  const liq = liquidityScore(price, hist.length || (price.history?.length ?? 0));
  const score = trend - vol * 40 + liq * 20;

  const windowLabel = horizon === "months" ? "90d" : "1y";
  const rationale = `${changePct >= 0 ? "+" : ""}${(changePct * 100).toFixed(1)}% ${windowLabel} · vol ${(vol * 100).toFixed(1)}% · liq ${(liq * 100).toFixed(0)}%`;

  return {
    score,
    changePct,
    trend,
    volatility: vol,
    liquidity: liq,
    rationale,
    eligible: true,
  };
}
