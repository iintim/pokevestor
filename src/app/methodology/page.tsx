import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { getCurrencyContext } from "@/lib/currency";
import { shortDash } from "@/lib/format";

async function Body() {
  const { currency } = await getCurrencyContext();
  return (
    <>
      <SiteHeader currency={currency} active="/methodology" />
      <main className="shell flex-1 py-8 max-w-3xl">
        <h1 className="text-3xl font-bold">Methodology</h1>
        <p className="muted mt-2">
          {shortDash(
            "How PokeVestor turns free market snapshots into multi-horizon investment signals.",
          )}
        </p>

        <div className="mt-6">
          <DisclaimerBanner />
        </div>

        <section className="prose-invert mt-8 space-y-4 text-[var(--text)] leading-relaxed">
          <h2 className="text-xl font-bold">Horizons</h2>
          <p className="muted">
            <strong className="text-white">Months</strong> uses about a 90-day
            window. When history is thin, we scale the free 30-day change from
            CardCorpus sets feeds.{" "}
            <strong className="text-white">Years</strong> targets about 365 days
            and stays empty until a card has enough history span (about 120+
            days).
          </p>

          <h2 className="text-xl font-bold">Formula v1</h2>
          <p className="muted">
            {shortDash(
              "score ≈ trend - volatility + liquidity. Trend is capped at ±250%. Liquidity rises when both TCGPlayer and Cardmarket quotes exist and when history is longer. Cards under about $5 USD are excluded from ranks.",
            )}
          </p>

          <h2 className="text-xl font-bold">Formula v2</h2>
          <p className="muted">
            {shortDash(
              "v1 core plus small boosts for popular Pokemon names, chase rarities / types (ex, VMAX, SAR, Secret Rare, Illustrator, and similar), recent set heat, and a light chart-shape match. Boosts reorder picks; they do not invent prices.",
            )}
          </p>

          <h2 className="text-xl font-bold">Era filter</h2>
          <p className="muted">
            Vintage = release before 2013-10-12. Modern = on or after that date
            (XY onward).
          </p>

          <h2 className="text-xl font-bold">Data</h2>
          <p className="muted">
            Catalog and free prices come from CardCorpus (CC BY 4.0) aggregating
            public TCGPlayer and Cardmarket fields. FX rates come from
            Frankfurter (ECB). No scraping. No paid APIs. No secrets.
          </p>

          <h2 className="text-xl font-bold">Limits</h2>
          <p className="muted">
            {shortDash(
              "Not every catalog card has a free price. Spot coverage beats deep history on first ingest. Ranks are heuristics, not forecasts. This is not financial advice.",
            )}
          </p>
        </section>
      </main>
    </>
  );
}

export default function MethodologyPage() {
  return (
    <Suspense fallback={<div className="shell py-20 muted">Loading...</div>}>
      <Body />
    </Suspense>
  );
}
