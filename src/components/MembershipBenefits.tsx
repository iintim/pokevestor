import Link from "next/link";
import { MEMBERSHIP_PRICE_LABEL } from "@/lib/billing/config";

const ROWS: Array<{
  feature: string;
  detail?: string;
  free: boolean;
  paid: boolean;
}> = [
  {
    feature: "Wishlist",
    detail: "Cards you want to watch, with the current site price",
    free: true,
    paid: true,
  },
  {
    feature: "Portfolio",
    detail: "Cards you own, with quantity, what you paid, and the current site price",
    free: true,
    paid: true,
  },
  {
    feature: "V2 ranking",
    detail: "A more accurate formula than V1",
    free: false,
    paid: true,
  },
  {
    feature: "Email alerts",
    detail: "Emails for a target price, a price drop, or a new low on wishlist cards",
    free: false,
    paid: true,
  },
];

function PlanMark({ included }: { included: boolean }) {
  if (included) {
    return (
      <span className="membership-table__yes" title="Included">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
          <path
            d="M4.2 10.4 8 14.1 15.8 5.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="sr-only">Included</span>
      </span>
    );
  }

  return (
    <span className="membership-table__no" title="Not included">
      —
      <span className="sr-only">Not included</span>
    </span>
  );
}

export function MembershipBenefits({
  signedIn,
  isMember,
  subscribeOnPage = false,
}: {
  signedIn: boolean;
  isMember: boolean;
  subscribeOnPage?: boolean;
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
        A free account can keep a wishlist and a portfolio. Paid membership, including complimentary membership, includes
        everything a free account includes, plus the V2 ranking and email alerts for tracked wishlist cards.
      </p>
      <div className="membership-table-wrap mt-5">
        <table className="membership-table">
          <caption className="sr-only">Free and paid PokeYield membership features</caption>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Free</th>
              <th scope="col">
                Paid
                <span className="membership-table__price">{MEMBERSHIP_PRICE_LABEL}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.feature}>
                <th scope="row">
                  {row.feature}
                  {row.detail ? <span className="membership-table__detail">{row.detail}</span> : null}
                </th>
                <td>
                  <PlanMark included={row.free} />
                </td>
                <td>
                  <PlanMark included={row.paid} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        {isMember ? (
          <Link href="/?formula=v2" className="btn btn-gold">
            View V2 picks
          </Link>
        ) : signedIn ? (
          <Link href={subscribeOnPage ? "#subscribe" : "/dashboard"} className="btn btn-gold">
            {subscribeOnPage ? "Subscribe" : "Subscribe from the dashboard"}
          </Link>
        ) : (
          <>
            <Link href="/signup" className="btn btn-gold">
              Create a free account
            </Link>
            <Link href="/login?next=/membership" className="btn btn-ghost">
              Log in to subscribe
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
