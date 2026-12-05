import Link from "next/link";
import { PriceStatus } from "@/components/PriceStatus";
import {
  cardImageUrl,
  encodeCardId,
  formatPct,
  formatScore,
  languageBadge,
} from "@/lib/format";
import { formatMoney } from "@/lib/currency";
import type { CardRow, CurrencyCode } from "@/lib/types";

export function CardListItem({
  card,
  rank,
  score,
  changePct,
  priceUsd,
  priced,
  currency,
  rates,
  rationale,
}: {
  card: CardRow;
  rank?: number;
  score?: number;
  changePct?: number;
  priceUsd: number | null;
  priced: boolean;
  currency: CurrencyCode;
  rates: Record<string, number>;
  rationale?: string;
}) {
  const img = cardImageUrl(card.image_id, 240);
  return (
    <Link
      href={`/cards/${encodeCardId(card.id)}`}
      className="card-row hover:bg-[rgba(45,212,191,0.04)] rounded-lg px-1 transition-colors"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? (
        <img src={img} alt="" className="card-thumb" loading="lazy" />
      ) : (
        <div className="card-thumb" />
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {rank != null && (
            <span className="chip chip-teal">#{rank}</span>
          )}
          <span className="chip chip-muted">{languageBadge(card.language)}</span>
          <PriceStatus priced={priced} />
        </div>
        <div className="mt-1 truncate font-semibold">
          {card.name_en || card.name}
        </div>
        <div className="muted truncate text-sm">
          {card.set_name_en || card.set_name} · #{card.number}
          {card.rarity ? ` · ${card.rarity}` : ""}
        </div>
        {rationale && (
          <div className="mt-1 text-xs text-[var(--teal)] line-clamp-1">
            {rationale}
          </div>
        )}
      </div>
      <div className="metrics text-right shrink-0">
        <div className="price text-lg">
          {priced ? formatMoney(priceUsd, currency, rates) : "-"}
        </div>
        {score != null && (
          <div className="text-sm muted">score {formatScore(score)}</div>
        )}
        {changePct != null && (
          <div
            className={`text-sm font-semibold ${
              changePct >= 0 ? "text-[var(--teal)]" : "text-[var(--danger)]"
            }`}
          >
            {formatPct(changePct)}
          </div>
        )}
      </div>
    </Link>
  );
}
