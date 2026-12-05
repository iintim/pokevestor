import { FilterBar } from "@/components/FilterBar";
import { NfaBanner } from "@/components/NfaBanner";
import { PickCard } from "@/components/PickCard";
import { SearchForm } from "@/components/SearchForm";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { searchCards } from "@/lib/data/cards";
import { getPrice } from "@/lib/data/store";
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

  const cards = searchCards({
    q,
    lang,
    era,
    maxPriceUsd: maxUsd,
    limit: 60,
  });

  return (
    <div className="search-panel">
      <section className="hero">
        <p className="hero__brand">PokeVestor</p>
        <h1>Search the free catalog</h1>
        <p>English, Japanese, and Chinese cards. Printed names and English names both match.</p>
        <NfaBanner />
      </section>

      <SearchForm q={q} lang={lang} era={era} maxPrice={maxPrice} />

      <FilterBar
        basePath="/search"
        currency={currency}
        lang={lang}
        era={era}
        maxPrice={maxPrice}
        showFormula={false}
        q={q}
      />

      {cards.length === 0 ? (
        <div className="empty-state">
          <p>No cards matched these filters. Clear the query or widen language / era / budget.</p>
        </div>
      ) : (
        <div className="search-grid">
          {cards.map((card) => {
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
          })}
        </div>
      )}
    </div>
  );
}
