import Link from "next/link";
import { CollectionSearch } from "@/components/CollectionSearch";
import { EmailSetupNotice } from "@/components/EmailSetupNotice";
import { MembershipPanel } from "@/components/MembershipPanel";
import { NfaBanner } from "@/components/NfaBanner";
import { PctChange } from "@/components/PctChange";
import { PortfolioList, WishlistList } from "@/components/CollectionLists";
import { checkPriceAlertsForUser } from "@/lib/accounts/alerts";
import { listPortfolio, listWishlist, portfolioTotals } from "@/lib/accounts/collections";
import { requireUsableUser } from "@/lib/accounts/session";
import { usdToDisplay } from "@/lib/budget";
import { getActiveCurrency } from "@/lib/currency";
import { formatMoney } from "@/lib/format";
import { stripeCheckoutBlockedReason } from "@/lib/billing/config";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksAlerts } from "@/lib/billing/status";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUsableUser("/dashboard");
  await checkPriceAlertsForUser(user.id);
  const currency = await getActiveCurrency();
  const sp = await searchParams;
  const passwordChanged = sp.password === "changed";
  const usernameChanged = sp.username === "changed";
  const portfolio = await listPortfolio(user.id);
  const wishlist = await listWishlist(user.id);
  const totals = portfolioTotals(portfolio);
  const current = usdToDisplay(totals.currentUsd, currency);
  const paid = totals.paidUsd != null ? usdToDisplay(totals.paidUsd, currency) : null;
  const membership = await getMembershipForUser(user.id);
  const isMember = membershipUnlocksAlerts(membership?.status, membership?.complimentary);

  return (
    <div>
      <section className="dashboard-intro">
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Hello, {user.username}</h1>
        <p className="dashboard-intro__lead mt-2 max-w-2xl text-lg">
          Track cards you own and cards you want to watch. Values use the current prices on this site.
        </p>
        {passwordChanged ? <p className="form-ok mt-3">Password updated.</p> : null}
        {usernameChanged ? <p className="form-ok mt-3">Username updated.</p> : null}
        <div className="mt-5">
          <NfaBanner />
        </div>
        <div className="mt-5">
          <EmailSetupNotice user={user} />
        </div>
      </section>

      <MembershipPanel
        status={membership?.status ?? "none"}
        complimentary={Boolean(membership?.complimentary)}
        hasCustomer={Boolean(membership?.stripeCustomerId)}
        checkoutBlockedReason={stripeCheckoutBlockedReason()}
        emailVerified={user.emailVerified}
      />

      <div className="stat-row mt-6">
        <div className="stat-pill">
          <strong className="price">{formatMoney(current, currency)}</strong>
          <span className="muted text-sm">Portfolio value</span>
        </div>
        <div className="stat-pill">
          <strong>{paid != null ? formatMoney(paid, currency) : "-"}</strong>
          <span className="muted text-sm">Amount paid</span>
        </div>
        <div className="stat-pill">
          <strong>{portfolio.length}</strong>
          <span className="muted text-sm">Portfolio cards</span>
        </div>
        <div className="stat-pill">
          <strong>{wishlist.length}</strong>
          <span className="muted text-sm">Wishlist cards</span>
        </div>
        <div className="stat-pill">
          <strong>
            <PctChange value={totals.change30d} />
          </strong>
          <span className="muted text-sm">Portfolio 30-day change</span>
        </div>
        <div className="stat-pill">
          <strong>
            <PctChange value={totals.profitPct} />
          </strong>
          <span className="muted text-sm">Profit vs paid</span>
        </div>
      </div>

      <section className="mt-8">
        <div className="section-head">
          <h2>Portfolio</h2>
          <Link href="/portfolio">Open portfolio</Link>
        </div>
        <CollectionSearch currency={currency} mode="portfolio" />
        <div className="mt-4">
          <PortfolioList items={portfolio} currency={currency} />
        </div>
      </section>

      <section className="mt-8">
        <div className="section-head">
          <h2>Wishlist</h2>
          <Link href="/wishlist">Open wishlist</Link>
        </div>
        <CollectionSearch currency={currency} mode="wishlist" />
        <div className="mt-4">
          <WishlistList
            items={wishlist}
            currency={currency}
            canSetAlerts={isMember && user.emailVerified}
            alertsNeedMembership={!isMember}
            emailVerified={user.emailVerified}
          />
        </div>
      </section>
    </div>
  );
}
