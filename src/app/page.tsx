import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { FilterBar } from "@/components/FilterBar";
import { MembershipBenefits } from "@/components/MembershipBenefits";
import { NfaBanner } from "@/components/NfaBanner";
import { PickCard } from "@/components/PickCard";
import { SearchForm } from "@/components/SearchForm";
import { maxPriceToUsd, usdToDisplay } from "@/lib/budget";
import { getMappedCard, matchesEra, matchesLang } from "@/lib/data/cards";
import { getPrice, readMeta, readRanks } from "@/lib/data/store";
import { getActiveCurrency } from "@/lib/currency";
import { parseEra, parseHorizon, parseLang, parseMaxPrice } from "@/lib/filters";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { getMembershipForUser } from "@/lib/billing/membership";
import { formulaForViewer } from "@/lib/billing/ranking";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const membership =
    user && accountIsUsable(user) ? await getMembershipForUser(user.id) : null;
  const ranking = formulaForViewer(
    typeof sp.formula === "string" ? sp.formula : undefined,
    membership?.status,
    membership?.complimentary,
  );
  const formula = ranking.formula;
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
    .slice(0, 40) as Array<{
    rank: (typeof list)[number];
    card: NonNullable<ReturnType<typeof getMappedCard>>;
    price: ReturnType<typeof getPrice>;
    place: number;
  }>;

  const timeLabel = horizon === "months" ? "recent" : "longer-term";

  return (
    <div>
      <section className="panel hero-panel anim-rise relative overflow-visible px-5 py-8 sm:px-8 sm:py-10">
        <div className="hero-glow pointer-events-none absolute inset-0 bg-[radial-gradient(600px_280px_at_75%_20%,rgba(45,212,191,0.18),transparent_65%)]" />
        <div className="relative max-w-2xl">
          <p className="eyebrow">Pokemon cards</p>
          <h1 className="mt-3">
            <BrandLogo size="lg" />
          </h1>
          <p className="mt-3 text-lg text-[var(--text-muted)]">
            Look up Pokemon card prices, and see the cards PokeYield predicts are the best to invest in. Search by name,
            or browse the daily investment picks.
          </p>
          <p className="mt-3 text-[var(--text-muted)]">
            You can filter by language, older or newer cards, and budget. Prices refresh about once a day. This is not
            financial advice.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#top-picks" className="btn btn-gold">
              View investment picks
            </a>
            <Link href="/search" className="btn btn-ghost">
              Search cards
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

      <div className="anim-rise-delay">
        <MembershipBenefits signedIn={Boolean(user && accountIsUsable(user))} isMember={ranking.isMember} />
      </div>

      <section id="top-picks" className="mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold">Investment picks</h2>
            <p className="muted mt-1">
              {timeLabel === "recent" ? "Recent price moves" : "Longer-term price moves"}
              {meta.generatedAt ? ` as of ${meta.generatedAt.slice(0, 10)}.` : "."}{" "}
              {meta.totalCards.toLocaleString()} cards, {meta.priced.toLocaleString()} with a price.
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
            canUseV2={ranking.isMember}
          />
        </div>
        {ranking.v2Blocked ? (
          <p className="muted mt-3">
            V2 ranking is for members. This list is using V1.{" "}
            <Link href={user ? "/dashboard" : "/login?next=/dashboard"} className="text-[var(--teal)] underline">
              {user ? "Subscribe from the dashboard" : "Log in to subscribe"}
            </Link>
            .
          </p>
        ) : ranking.isMember ? (
          <p className="muted mt-3">Membership unlocks the V2 ranking. V1 stays available.</p>
        ) : (
          <p className="muted mt-3">Free accounts and logged-out visitors use the V1 ranking. Members get V2.</p>
        )}

        <div className="panel mt-6 px-4 sm:px-5">
          {picks.length === 0 ? (
            <div className="empty-state my-4 text-center">
              <p>
                No cards match these filters
                {horizon === "years" ? ". The longer-term list needs more price history." : "."}{" "}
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
                change30d={
                  horizon === "years"
                    ? Math.abs(rank.trend) >= 2.5
                      ? null
                      : rank.trend
                    : (price?.change30d ?? null)
                }
                currency={currency}
                displayPrice={price ? usdToDisplay(price.usd, currency) : null}
                period={horizon === "years" ? "year" : "month"}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
