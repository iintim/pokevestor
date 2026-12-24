import { CollectionSearch } from "@/components/CollectionSearch";
import { EmailSetupNotice } from "@/components/EmailSetupNotice";
import { NfaBanner } from "@/components/NfaBanner";
import { PctChange } from "@/components/PctChange";
import { PortfolioList } from "@/components/CollectionLists";
import { listPortfolio, portfolioTotals } from "@/lib/accounts/collections";
import { requireUsableUser } from "@/lib/accounts/session";
import { usdToDisplay } from "@/lib/budget";
import { getActiveCurrency } from "@/lib/currency";
import { formatMoney } from "@/lib/format";

export const metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const user = await requireUsableUser("/portfolio");
  const currency = await getActiveCurrency();
  const items = await listPortfolio(user.id);
  const totals = portfolioTotals(items);

  return (
    <div>
      <section className="anim-rise">
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Portfolio</h1>
        <p className="muted mt-2 max-w-2xl text-lg">
          Cards you own, with quantity, what you paid, and the current site price.
        </p>
        <div className="mt-5">
          <NfaBanner />
        </div>
        <div className="mt-5">
          <EmailSetupNotice user={user} />
        </div>
      </section>
      <div className="stat-row mt-6">
        <div className="stat-pill">
          <strong className="price">{formatMoney(usdToDisplay(totals.currentUsd, currency), currency)}</strong>
          <span className="muted text-sm">Current value</span>
        </div>
        <div className="stat-pill">
          <strong>
            {totals.paidUsd != null ? formatMoney(usdToDisplay(totals.paidUsd, currency), currency) : "-"}
          </strong>
          <span className="muted text-sm">Amount paid</span>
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
      <div className="mt-6">
        <CollectionSearch currency={currency} mode="portfolio" />
      </div>
      <div className="mt-4">
        <PortfolioList items={items} currency={currency} />
      </div>
    </div>
  );
}
