import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { SearchBox } from "@/components/SearchBox";
import { FiltersBar } from "@/components/FiltersBar";
import { CardListItem } from "@/components/CardListItem";
import { parseFilters } from "@/components/filters";
import { getCurrencyContext } from "@/lib/currency";
import { searchCards } from "@/lib/data/cards";
import { loadPrices } from "@/lib/data/prices";
import {
  matchesBudget,
  matchesEra,
} from "@/lib/filters-apply";
import { shortDash } from "@/lib/format";

async function SearchBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qRaw = sp.q;
  const q = (Array.isArray(qRaw) ? qRaw[0] : qRaw) ?? "";
  const filters = parseFilters(sp);
  const { currency, rates } = await getCurrencyContext();
  const prices = loadPrices();

  const rows = searchCards({
    q,
    language: filters.language,
    limit: 80,
  }).filter((card) => {
    if (!matchesEra(card, filters.era)) return false;
    const price = prices.cards[card.id];
    if (filters.maxPrice) {
      return matchesBudget(price?.valueUsd, filters.maxPrice, currency, rates);
    }
    return true;
  });

  return (
    <>
      <SiteHeader currency={currency} active="/search" />
      <main className="shell flex-1 py-8">
        <h1 className="text-3xl font-bold">Search</h1>
        <p className="muted mt-1">
          {shortDash(
            "Browse the full Pokemon TCG catalog. Free price labels show when CardCorpus has a spot feed.",
          )}
        </p>
        <div className="mt-5 max-w-2xl">
          <SearchBox initialQuery={q} large />
        </div>
        <div className="mt-5">
          <DisclaimerBanner compact />
        </div>
        <div className="mt-6">
          <FiltersBar
            basePath="/search"
            state={filters}
            currency={currency}
            showFormula={false}
            extra={{ q: q || undefined }}
          />
        </div>
        <div className="panel mt-6 px-4 sm:px-5">
          {rows.length === 0 ? (
            <div className="py-12 text-center muted">
              <p>No cards match these filters.</p>
              <p className="mt-3">
                <Link
                  href={q ? `/search?q=${encodeURIComponent(q)}` : "/search"}
                  className="text-[var(--teal)] underline"
                >
                  Clear era / budget filters
                </Link>
              </p>
            </div>
          ) : (
            rows.map((card) => {
              const price = prices.cards[card.id];
              return (
                <CardListItem
                  key={card.id}
                  card={card}
                  priceUsd={price?.valueUsd ?? null}
                  priced={!!price}
                  currency={currency}
                  rates={rates}
                  changePct={price?.change30d ?? undefined}
                />
              );
            })
          )}
        </div>
      </main>
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<div className="shell py-20 muted">Loading search...</div>}>
      <SearchBody searchParams={searchParams} />
    </Suspense>
  );
}
