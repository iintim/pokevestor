import Link from "next/link";
import { FilterBar } from "@/components/FilterBar";
import { NfaBanner } from "@/components/NfaBanner";
import { PickCard } from "@/components/PickCard";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { getMappedCard, matchesEra, matchesLang } from "@/lib/data/cards";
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
    .slice(0, 24) as Array<{
    rank: (typeof list)[number];
    card: NonNullable<ReturnType<typeof getMappedCard>>;
    price: ReturnType<typeof getPrice>;
    place: number;
  }>;

  return (
    <div>
      <section className="hero">
        <p className="hero__brand">PokeVestor</p>
        <h1>Find the best Pokemon cards to invest in</h1>
        <p>
          Free English, Japanese, and Chinese catalog plus market snapshots. Rank by months or years with
          transparent v1 / v2 formulas.
        </p>
        <NfaBanner />
      </section>

      <FilterBar
        basePath="/"
        currency={currency}
        formula={formula}
        horizon={horizon}
        lang={lang}
        era={era}
        maxPrice={maxPrice}
      />

      {picks.length === 0 ? (
        <div className="empty-state">
          <p>
            No picks for this filter set
            {horizon === "years"
              ? " - years ranks need longer free history archives, which are still filling in."
              : "."}{" "}
            <Link href="/">Clear filters</Link> or try{" "}
            <Link href="/search">search</Link>.
          </p>
          <p>
            Catalog {meta.totalCards.toLocaleString()} cards · priced {meta.priced.toLocaleString()}.
          </p>
        </div>
      ) : (
        <div className="picks-grid">
          {picks.map(({ card, rank, price, place }) => (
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
          ))}
        </div>
      )}
    </div>
  );
}
