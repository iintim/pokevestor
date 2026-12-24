"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  addPortfolioAction,
  addWishlistAction,
  type CollectionFormState,
} from "@/app/actions/collections";
import type { CurrencyCode } from "@/lib/types";

export function CardAccountActions({
  cardId,
  signedIn,
  needsVerify,
  currency,
}: {
  cardId: string;
  signedIn: boolean;
  needsVerify?: boolean;
  currency: CurrencyCode;
}) {
  const [portfolioState, addPortfolio, portfolioPending] = useActionState(addPortfolioAction, undefined);
  const [wishlistState, addWishlist, wishlistPending] = useActionState(addWishlistAction, undefined);

  if (needsVerify) {
    return (
      <div className="account-actions">
        <p className="muted">Enter the verification code from your email before using this account.</p>
        <div className="account-actions__row">
          <Link href="/verify" className="btn btn-gold">
            Enter code
          </Link>
        </div>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="account-actions">
        <p className="muted">Log in to add this card to a portfolio or wishlist.</p>
        <div className="account-actions__row">
          <Link href={`/login?next=/cards/${encodeURIComponent(cardId)}`} className="btn btn-gold">
            Log in
          </Link>
          <Link href="/signup" className="btn btn-ghost">
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="account-actions">
      <form action={addPortfolio} className="account-form account-form--inline">
        <input type="hidden" name="cardId" value={cardId} />
        <label>
          Quantity
          <input name="quantity" type="number" min={1} max={9999} defaultValue={1} required />
        </label>
        <label>
          Paid each ({currency})
          <input name="paid" type="number" min={0} step="0.01" placeholder="Optional" />
        </label>
        <button className="btn btn-gold" type="submit" disabled={portfolioPending}>
          {portfolioPending ? "Saving..." : "Add to portfolio"}
        </button>
        <Status state={portfolioState} />
      </form>
      <form action={addWishlist} className="account-form account-form--inline">
        <input type="hidden" name="cardId" value={cardId} />
        <button className="btn btn-ghost" type="submit" disabled={wishlistPending}>
          {wishlistPending ? "Saving..." : "Add to wishlist"}
        </button>
        <Status state={wishlistState} />
      </form>
    </div>
  );
}

function Status({ state }: { state: CollectionFormState }) {
  if (state?.error) return <p className="form-error">{state.error}</p>;
  if (state?.message) return <p className="form-ok">{state.message}</p>;
  return null;
}
