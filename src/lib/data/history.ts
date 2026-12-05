import type { CurrencyCode } from "../types";
import { convertFromUsd } from "../currency";
import { readFx } from "./store";

export type HistoryPoint = { date: string; value: number };

export async function fetchCardHistory(
  setId: string,
  cardId: string,
  variant: string,
  currency: CurrencyCode,
): Promise<HistoryPoint[]> {
  try {
    const res = await fetch(`https://prices.cardcorpus.com/history/${setId}/${cardId}.json`, {
      next: { revalidate: 60 * 60 * 12 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      days?: string[];
      copies?: Record<
        string,
        {
          tcgplayer?: Array<number | null>;
          cardmarket?: Array<number | null>;
        }
      >;
    };

    const keys = Object.keys(data.copies ?? {});
    const copy =
      data.copies?.[variant] ??
      data.copies?.["unlimited-holo"] ??
      (keys[0] ? data.copies?.[keys[0]] : undefined);
    if (!copy) return [];

    const fx = readFx();
    const days = data.days ?? [];
    const useTcg = Array.isArray(copy.tcgplayer);
    const series = (useTcg ? copy.tcgplayer : copy.cardmarket) ?? [];
    const out: HistoryPoint[] = [];
    const eurPerUsd = fx.rates.EUR || 0.93;

    for (let i = 0; i < series.length; i++) {
      const raw = series[i];
      if (raw == null) continue;
      const valueUsd = useTcg ? raw : raw / eurPerUsd;
      const date = days[i] ?? `i${i}`;
      out.push({
        date: date.slice(0, 10),
        value: convertFromUsd(valueUsd, currency, fx),
      });
    }

    if (out.length > 180) {
      const step = Math.ceil(out.length / 180);
      return out.filter((_, idx) => idx % step === 0 || idx === out.length - 1);
    }
    return out;
  } catch {
    return [];
  }
}
