import Link from "next/link";
import { MEMBERSHIP_PRICE_LABEL } from "@/lib/billing/config";

export function MembershipBenefits({
  signedIn,
  isMember,
}: {
  signedIn: boolean;
  isMember: boolean;
}) {
  return (
    <section className="panel membership-benefits mt-5 p-5 sm:p-6" aria-labelledby="membership-benefits-heading">
      <div className="section-head">
        <div>
          <p className="eyebrow">Membership</p>
          <h2 id="membership-benefits-heading" className="mt-2 text-2xl font-bold">
            What a PokeYield membership includes
          </h2>
        </div>
        <span className="chip chip-gold">{MEMBERSHIP_PRICE_LABEL}</span>
      </div>
      <p className="muted mt-2 max-w-3xl">
        A free account can keep a wishlist and a portfolio. Paid membership, including complimentary membership, adds the
        V2 ranking and email alerts for tracked wishlist cards.
      </p>
      <div className="membership-benefits__grid mt-5">
        <article className="membership-benefits__card">
          <p className="eyebrow">Free account</p>
          <h3 className="mt-2 text-lg font-bold">Wishlist and portfolio</h3>
          <ul>
            <li>Search cards and browse the daily V1 investment picks</li>
            <li>Keep a portfolio of cards you own</li>
            <li>Keep a wishlist of cards you want to watch</li>
          </ul>
        </article>
        <article className="membership-benefits__card membership-benefits__card--paid">
          <p className="eyebrow">Membership · {MEMBERSHIP_PRICE_LABEL}</p>
          <h3 className="mt-2 text-lg font-bold">V2 ranking and email alerts</h3>
          <ul>
            <li>The V2 ranking, with V1 still available</li>
            <li>Email alerts for cards on your wishlist</li>
            <li>Choose alert types: a target price, a price drop, or a new low since the alert was set</li>
          </ul>
        </article>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        {isMember ? (
          <Link href="/?formula=v2" className="btn btn-gold">
            View V2 picks
          </Link>
        ) : signedIn ? (
          <Link href="/dashboard" className="btn btn-gold">
            Subscribe from the dashboard
          </Link>
        ) : (
          <>
            <Link href="/signup" className="btn btn-gold">
              Create a free account
            </Link>
            <Link href="/login?next=/dashboard" className="btn btn-ghost">
              Log in to subscribe
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
