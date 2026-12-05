import Link from "next/link";
import { cardHref, formatMoney, formatPct, imageUrl, langBadge } from "@/lib/format";
import type { CurrencyCode, RankEntry, SlimCard } from "@/lib/types";
import { PriceStatus } from "./PriceStatus";

type Props = {
  card: SlimCard;
  rank?: RankEntry;
  priceUsd: number | null;
  change30d: number | null;
  currency: CurrencyCode;
  displayPrice: number | null;
  place?: number;
};

export function PickCard({ card, rank, priceUsd, change30d, currency, displayPrice, place }: Props) {
  const img = imageUrl(card.image, 240);
  return (
    <Link href={cardHref(card.id)} className="card-row">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="card-thumb" width={56} height={78} loading="lazy" />
      ) : (
        <div className="card-thumb" />
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {place != null ? <span className="chip chip-teal">#{place}</span> : null}
          <span className="chip chip-muted">{langBadge(card.language)}</span>
          <PriceStatus priced={priceUsd != null} />
        </div>
        <div className="mt-1 truncate font-semibold">{card.name}</div>
        <div className="muted truncate text-sm">
          {card.setName} · {card.number}
          {card.rarity ? ` · ${card.rarity}` : ""}
        </div>
        {rank ? (
          <div className="mt-1 line-clamp-1 text-xs text-[var(--teal)]">{rank.rationale}</div>
        ) : null}
      </div>
      <div className="metrics shrink-0 text-right">
        <div className="price text-lg">
          {displayPrice != null ? formatMoney(displayPrice, currency) : "-"}
        </div>
        {rank ? <div className="muted text-sm">score {rank.score.toFixed(2)}</div> : null}
        {change30d != null ? (
          <div
            className={`text-sm font-semibold ${
              change30d >= 0 ? "text-[var(--teal)]" : "text-[var(--danger)]"
            }`}
          >
            {formatPct(change30d)}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
