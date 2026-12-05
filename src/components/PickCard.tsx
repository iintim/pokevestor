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
    <article className="pick-card">
      <Link href={cardHref(card.id)} className="pick-card__media">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" width={240} height={336} loading="lazy" />
        ) : (
          <div className="pick-card__placeholder" />
        )}
      </Link>
      <div className="pick-card__body">
        <div className="pick-card__meta">
          {place != null ? <span className="pick-card__place">#{place}</span> : null}
          <span className="lang-badge">{langBadge(card.language)}</span>
          <PriceStatus priced={priceUsd != null} />
        </div>
        <h3 className="pick-card__title">
          <Link href={cardHref(card.id)}>{card.name}</Link>
        </h3>
        <p className="pick-card__set">
          {card.setName} · {card.number}
        </p>
        <div className="pick-card__stats">
          <span>{displayPrice != null ? formatMoney(displayPrice, currency) : "-"}</span>
          <span className={change30d != null && change30d >= 0 ? "up" : "down"}>{formatPct(change30d)}</span>
          {rank ? <span className="score">Score {rank.score.toFixed(2)}</span> : null}
        </div>
        {rank ? <p className="pick-card__why">{rank.rationale}</p> : null}
      </div>
    </article>
  );
}
