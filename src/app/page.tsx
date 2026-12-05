import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { SearchBox } from "@/components/SearchBox";
import { FiltersBar } from "@/components/FiltersBar";
import { CardListItem } from "@/components/CardListItem";
import { parseFilters } from "@/components/filters";
import { getCurrencyContext } from "@/lib/currency";
import { getCardsByIds } from "@/lib/data/cards";
import { loadPrices } from "@/lib/data/prices";
import { getRankList, loadRanks } from "@/lib/data/ranks";
import {
  matchesBudget,
  matchesEra,
  matchesLanguage,
} from "@/lib/filters-apply";
import { shortDash } from "@/lib/format";
import { cardCount } from "@/lib/db";

async function TopPicks({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const { currency, rates } = await getCurrencyContext();
  const ranks = getRankList(filters.formula, filters.horizon);
  const prices = loadPrices();
  const ranksMeta = loadRanks();
  const catalogSize = cardCount();

  const cards = getCardsByIds(ranks.map((r) => r.id));
  const byId = new Map(cards.map((c) => [c.id, c]));

  const picks = ranks
    .map((r) => {
      const card = byId.get(r.id);
      if (!card) return null;
      if (!matchesLanguage(card, filters.language)) return null;
      if (!matchesEra(card, filters.era)) return null;
      const price = prices.cards[r.id];
      if (
        !matchesBudget(price?.valueUsd, filters.maxPrice, currency, rates)
      ) {
        return null;
      }
      return { rank: r, card, price };
    })
    .filter(Boolean)
    .slice(0, 40) as {
    rank: (typeof ranks)[number];
    card: NonNullable<ReturnType<typeof byId.get>>;
    price: (typeof prices.cards)[string] | undefined;
  }[];

  const horizonLabel =
    filters.horizon === "months" ? "90-day" : "1-year";

  return (
    <>
      <SiteHeader currency={currency} active="/" />
      <main className="shell flex-1 py-8 sm:py-10">
        <section className="panel relative overflow-hidden px-5 py-8 sm:px-8 sm:py-10 anim-rise">
          <div className="pointer-events-none absolute inset-0 hero-glow bg-[radial-gradient(600px_280px_at_75%_20%,rgba(45,212,191,0.18),transparent_65%)]" />
          <div className="relative max-w-2xl">
            <p className="eyebrow">Free market data · Signal lab</p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight">
              PokeVestor
            </h1>
            <p className="mt-3 text-lg text-[var(--text-muted)]">
              {shortDash(
                "Find the best Pokemon cards to invest in - ranked by multi-horizon signals from free TCGPlayer and Cardmarket feeds.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#top-picks" className="btn btn-gold">
                View top picks
              </a>
              <Link href="/search" className="btn btn-ghost">
                Search catalog
              </Link>
            </div>
            <div className="mt-6 max-w-xl">
              <SearchBox large />
            </div>
          </div>
        </section>

        <div className="mt-5 anim-rise-delay">
          <DisclaimerBanner />
        </div>

        <section id="top-picks" className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold">Top picks</h2>
              <p className="muted mt-1">
                Ranked on {horizonLabel} free-market trends
                {catalogSize ? ` · catalog ${catalogSize.toLocaleString()} cards` : ""}
                {ranksMeta.asOf
                  ? ` · ranks as of ${ranksMeta.asOf.slice(0, 10)}`
                  : " · run compute:ranks after ingest"}
                .
              </p>
            </div>
          </div>

          <div className="mt-5">
            <FiltersBar basePath="/" state={filters} currency={currency} />
          </div>

          <div className="panel mt-6 px-4 sm:px-5">
            {picks.length === 0 ? (
              <div className="py-12 text-center muted">
                <p>
                  No ranked picks for these filters yet. Ingest free prices and
                  run <code className="text-[var(--teal)]">npm run compute:ranks</code>.
                </p>
                {filters.maxPrice || filters.era !== "all" || filters.language !== "all" ? (
                  <p className="mt-3">
                    <Link href="/" className="text-[var(--teal)] underline">
                      Clear filters
                    </Link>
                  </p>
                ) : null}
              </div>
            ) : (
              picks.map(({ rank, card, price }) => (
                <CardListItem
                  key={card.id}
                  card={card}
                  rank={rank.rank}
                  score={rank.score}
                  changePct={rank.changePct}
                  priceUsd={price?.valueUsd ?? null}
                  priced={!!price}
                  currency={currency}
                  rates={rates}
                  rationale={rank.rationale}
                />
              ))
            )}
          </div>
        </section>
      </main>
      <footer className="shell py-8 muted text-sm">
        PokeVestor · Not financial advice · Free CardCorpus market data
      </footer>
    </>
  );
}

export default function HomePage({
  searchParams,
}: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="shell py-20 muted">Loading top picks...</div>
      }
    >
      <TopPicks searchParams={searchParams} />
    </Suspense>
  );
}
