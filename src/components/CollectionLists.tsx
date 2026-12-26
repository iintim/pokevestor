import Link from "next/link";
import { removePortfolioAction, removeWishlistAction } from "@/app/actions/collections";
import { PctChange } from "@/components/PctChange";
import { PriceAlertForm } from "@/components/PriceAlertForm";
import { profitRatio, type PortfolioItem, type WishlistItem } from "@/lib/accounts/collections";
import { usdToDisplay } from "@/lib/budget";
import { cardHref, formatMoney, imageUrl, langBadge } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";

export function PortfolioList({
  items,
  currency,
}: {
  items: PortfolioItem[];
  currency: CurrencyCode;
}) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>No cards in the portfolio yet. Search above or open a card page to add one you own.</p>
      </div>
    );
  }

  return (
    <div className="panel px-4 sm:px-5">
      {items.map((item) => {
        const unit = item.priceUsd != null ? usdToDisplay(item.priceUsd, currency) : null;
        const total = unit != null ? unit * item.quantity : null;
        const paid = item.paidUsd != null ? usdToDisplay(item.paidUsd, currency) : null;
        const profit = profitRatio(item.priceUsd, item.paidUsd);
        return (
          <div key={item.card.id} className="collection-row">
            <Link href={cardHref(item.card.id)} className="collection-row__card">
              <Thumb image={item.card.image} />
              <span>
                <span className="chip chip-muted">{langBadge(item.card.language)}</span>
                <strong className="collection-row__name">{item.card.name}</strong>
                <span className="muted">
                  {item.card.setName} · {item.card.number}
                </span>
              </span>
            </Link>
            <div className="collection-row__meta">
              <span>Qty {item.quantity}</span>
              <span>Paid each {paid != null ? formatMoney(paid, currency) : "-"}</span>
              <PctChange value={item.change30d} label="30-day" />
              <PctChange value={profit} label="Profit" />
              <span className="price">{total != null ? formatMoney(total, currency) : "-"}</span>
              <form action={removePortfolioAction}>
                <input type="hidden" name="cardId" value={item.card.id} />
                <button type="submit" className="btn btn-ghost">
                  Remove
                </button>
              </form>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WishlistList({
  items,
  currency,
  canSetAlerts,
  alertsNeedMembership = false,
  emailVerified = true,
  hideCardRemove = false,
}: {
  items: WishlistItem[];
  currency: CurrencyCode;
  canSetAlerts: boolean;
  alertsNeedMembership?: boolean;
  emailVerified?: boolean;
  hideCardRemove?: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>No cards on the wishlist yet. Search above or open a card page to watch one.</p>
      </div>
    );
  }

  return (
    <div className="panel px-4 sm:px-5">
      {items.map((item) => {
        const price = item.priceUsd != null ? usdToDisplay(item.priceUsd, currency) : null;
        const target = item.alertTargetUsd != null ? usdToDisplay(item.alertTargetUsd, currency) : null;
        return (
          <div key={item.card.id} className="collection-row collection-row--wishlist">
            <Link href={cardHref(item.card.id)} className="collection-row__card">
              <Thumb image={item.card.image} />
              <span>
                <span className="chip chip-muted">{langBadge(item.card.language)}</span>
                <strong className="collection-row__name">{item.card.name}</strong>
                <span className="muted">
                  {item.card.setName} · {item.card.number}
                </span>
              </span>
            </Link>
            <div className="collection-row__meta">
              <span className="price">{price != null ? formatMoney(price, currency) : "-"}</span>
              {hideCardRemove ? null : (
                <form action={removeWishlistAction}>
                  <input type="hidden" name="cardId" value={item.card.id} />
                  <button type="submit" className="btn btn-ghost">
                    Remove
                  </button>
                </form>
              )}
            </div>
            <div className="collection-row__alert">
              {canSetAlerts ? (
                <PriceAlertForm
                  cardId={item.card.id}
                  currency={currency}
                  currentTarget={target}
                  alertDrop={item.alertDrop}
                  alertSiteLow={item.alertSiteLow}
                  hasAlert={item.hasAlert}
                />
              ) : alertsNeedMembership ? (
                <PriceAlertForm
                  cardId={item.card.id}
                  currency={currency}
                  currentTarget={target}
                  alertDrop={item.alertDrop}
                  alertSiteLow={item.alertSiteLow}
                  hasAlert={item.hasAlert}
                  locked
                  signedIn
                />
              ) : !emailVerified ? (
                <span className="muted">Verify an email to set a price alert.</span>
              ) : (
                <span className="muted">Price alerts are not available on this account.</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Thumb({ image }: { image: string | null }) {
  const src = imageUrl(image, 240);
  if (!src) return <span className="card-thumb" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="card-thumb" width={56} height={78} loading="lazy" />
  );
}
