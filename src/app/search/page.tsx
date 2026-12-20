import { FilterBar } from "@/components/FilterBar";
import { NfaBanner } from "@/components/NfaBanner";
import { PickCard } from "@/components/PickCard";
import { SearchForm } from "@/components/SearchForm";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { searchCards } from "@/lib/data/cards";
import { kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { getPrice, readMeta } from "@/lib/data/store";
import { getActiveCurrency } from "@/lib/currency";
import { parseEra, parseLang, parseMaxPrice } from "@/lib/filters";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const lang = parseLang(typeof sp.lang === "string" ? sp.lang : undefined);
  const era = parseEra(typeof sp.era === "string" ? sp.era : undefined);
  const maxPrice = parseMaxPrice(typeof sp.maxPrice === "string" ? sp.maxPrice : undefined);
  const currency = await getActiveCurrency();
  const maxUsd = maxPriceToUsd(maxPrice, currency);
  void kickRefreshIfStale();
  const meta = readMeta();

  const cards = searchCards({
    q,
    lang,
    era,
    maxPriceUsd: maxUsd,
    limit: 60,
  });

  return (
    <div>
      <section className="anim-rise">
        <p className="eyebrow">Catalog search</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Search the free catalog</h1>
        <p className="muted mt-2 max-w-2xl text-lg">
          English, Japanese, and Chinese cards. Printed names and English names both match.
          {meta.generatedAt ? ` Prices as of ${meta.generatedAt.slice(0, 10)}.` : ""}
        </p>
        <div className="mt-5">
          <NfaBanner />
        </div>
      </section>

      <div className="mt-6">
        <SearchForm q={q} lang={lang} era={era} maxPrice={maxPrice} currency={currency} />
      </div>

      <div className="mt-5">
        <FilterBar
          basePath="/search"
          currency={currency}
          lang={lang}
          era={era}
          maxPrice={maxPrice}
          showFormula={false}
          q={q}
        />
      </div>

      <div className="panel mt-6 px-4 sm:px-5">
        {cards.length === 0 ? (
          <div className="empty-state my-4 text-center">
            <p>No cards matched these filters. Clear the query or widen language / era / budget.</p>
          </div>
        ) : (
          cards.map((card) => {
            const price = getPrice(card.id);
            return (
              <PickCard
                key={card.id}
                card={card}
                priceUsd={price?.usd ?? null}
                change30d={price?.change30d ?? null}
                currency={currency}
                displayPrice={price ? usdToDisplay(price.usd, currency) : null}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
