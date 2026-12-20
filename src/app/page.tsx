import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { FilterBar } from "@/components/FilterBar";
import { NfaBanner } from "@/components/NfaBanner";
import { PickCard } from "@/components/PickCard";
import { SearchForm } from "@/components/SearchForm";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { getMappedCard, matchesEra, matchesLang } from "@/lib/data/cards";
import { kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { getPrice, readMeta, readRanks } from "@/lib/data/store";
import { getActiveCurrency } from "@/lib/currency";
import { parseEra, parseFormula, parseHorizon, parseLang, parseMaxPrice } from "@/lib/filters";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const formula = parseFormula(typeof sp.formula === "string" ? sp.formula : undefined);
  const horizon = parseHorizon(typeof sp.horizon === "string" ? sp.horizon : undefined);
  const lang = parseLang(typeof sp.lang === "string" ? sp.lang : undefined);
  const era = parseEra(typeof sp.era === "string" ? sp.era : undefined);
  const maxPrice = parseMaxPrice(typeof sp.maxPrice === "string" ? sp.maxPrice : undefined);
  const currency = await getActiveCurrency();
  const maxUsd = maxPriceToUsd(maxPrice, currency);
  void kickRefreshIfStale();

  const ranks = readRanks();
  const list = ranks[horizon][formula];
  const meta = readMeta();

  const picks = list
    .map((rank, index) => {
      const card = getMappedCard(rank.id);
      if (!card) return null;
      if (!matchesLang(card, lang)) return null;
      if (!matchesEra(card, era)) return null;
      const price = getPrice(card.id);
      if (maxUsd != null && (!price || price.usd >= maxUsd)) return null;
      return {
        rank,
        card,
        price,
        place: index + 1,
      };
    })
    .filter(Boolean)
    .slice(0, 40) as Array<{
    rank: (typeof list)[number];
    card: NonNullable<ReturnType<typeof getMappedCard>>;
    price: ReturnType<typeof getPrice>;
    place: number;
  }>;

  const horizonLabel = horizon === "months" ? "90-day" : "1-year";

  return (
    <div>
      <section className="panel hero-panel anim-rise relative overflow-visible px-5 py-8 sm:px-8 sm:py-10">
        <div className="hero-glow pointer-events-none absolute inset-0 bg-[radial-gradient(600px_280px_at_75%_20%,rgba(45,212,191,0.18),transparent_65%)]" />
        <div className="relative max-w-2xl">
          <p className="eyebrow">Market data · Signal lab</p>
          <h1 className="mt-3">
            <BrandLogo size="lg" />
          </h1>
          <p className="mt-3 text-lg text-[var(--text-muted)]">
            Find the best Pokemon cards to invest in - ranked by multi-horizon signals from TCGPlayer and Cardmarket
            feeds across English, Japanese, and Chinese print lines.
          </p>
          <p className="mt-3 text-[var(--text-muted)]">
            Use the filters below to compare Formula v1 / v2, months vs years outlooks, era, language, and budget caps.
            Every pick is for research only.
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
            <SearchForm q="" lang="all" era="all" maxPrice={null} currency={currency} />
          </div>
        </div>
      </section>

      <div className="anim-rise-delay mt-5">
        <NfaBanner />
      </div>

      <section id="top-picks" className="mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold">Top picks</h2>
            <p className="muted mt-1">
              Ranked on {horizonLabel} market trends · catalog {meta.totalCards.toLocaleString()} cards · priced{" "}
              {meta.priced.toLocaleString()}
              {meta.generatedAt ? ` · prices as of ${meta.generatedAt.slice(0, 10)}` : ""}
              {ranks.generatedAt ? ` · ranks as of ${ranks.generatedAt.slice(0, 10)}` : ""}.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <FilterBar
            basePath="/"
            currency={currency}
            formula={formula}
            horizon={horizon}
            lang={lang}
            era={era}
            maxPrice={maxPrice}
          />
        </div>

        <div className="panel mt-6 px-4 sm:px-5">
          {picks.length === 0 ? (
            <div className="empty-state my-4 text-center">
              <p>
                No picks for this filter set
                {horizon === "years"
                  ? " - years ranks need longer price history, which is still filling in."
                  : "."}{" "}
                <Link href="/" className="text-[var(--teal)] underline">
                  Clear filters
                </Link>{" "}
                or try <Link href="/search" className="text-[var(--teal)] underline">search</Link>.
              </p>
            </div>
          ) : (
            picks.map(({ card, rank, price, place }) => (
              <PickCard
                key={card.id}
                card={card}
                rank={rank}
                place={place}
                priceUsd={price?.usd ?? null}
                change30d={price?.change30d ?? null}
                currency={currency}
                displayPrice={price ? usdToDisplay(price.usd, currency) : null}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
