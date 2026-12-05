import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { PriceStatus } from "@/components/PriceStatus";
import { PriceChart } from "@/components/PriceChart";
import { getCurrencyContext, formatMoney } from "@/lib/currency";
import { getCardById } from "@/lib/data/cards";
import { getCardPrice } from "@/lib/data/prices";
import { getCardRanks } from "@/lib/data/ranks";
import {
  cardImageUrl,
  decodeCardId,
  formatPct,
  formatScore,
  languageBadge,
  shortDash,
} from "@/lib/format";

async function CardDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: rawId } = await params;
  const sp = await searchParams;
  const formula = (Array.isArray(sp.formula) ? sp.formula[0] : sp.formula) === "v2"
    ? "v2"
    : "v1";
  const id = decodeCardId(rawId);
  const card = getCardById(id);
  if (!card) notFound();

  const { currency, rates } = await getCurrencyContext();
  const price = getCardPrice(id);
  const ranks = getCardRanks(id);
  const formulaRanks = ranks[formula];
  const img = cardImageUrl(card.image_id, 480);

  return (
    <>
      <SiteHeader currency={currency} active="/cards" />
      <main className="shell flex-1 py-8">
        <p className="muted text-sm mb-4">
          <Link href="/" className="hover:text-white">
            Top picks
          </Link>
          {" / "}
          <Link href="/search" className="hover:text-white">
            Search
          </Link>
          {" / "}
          <span>{card.name_en || card.name}</span>
        </p>

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <div>
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img}
                alt={card.name_en || card.name}
                className="w-full max-w-[280px] rounded-xl border border-[var(--border)] bg-[#0a1018]"
              />
            ) : (
              <div className="aspect-[5/7] max-w-[280px] rounded-xl border border-[var(--border)] bg-[#0a1018]" />
            )}
          </div>

          <div>
            <p className="eyebrow">{card.set_name_en || card.set_name}</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
              {card.name_en || card.name}
            </h1>
            <p className="muted mt-2">
              {languageBadge(card.language)} · {card.set_name} · #{card.number}
              {card.rarity ? ` · ${card.rarity}` : ""}
              {card.artist ? ` · Art by ${card.artist}` : ""}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <PriceStatus priced={!!price} />
              {price?.asOf && (
                <span className="muted text-sm">
                  as of {price.asOf.slice(0, 10)}
                </span>
              )}
            </div>

            <div className="mt-6">
              <p className="filter-label">Est. market value</p>
              <p className="price text-4xl mt-1">
                {price
                  ? formatMoney(price.valueUsd, currency, rates)
                  : "Unpriced"}
              </p>
              {price && (
                <p className="muted text-sm mt-1">
                  Free market data · {price.sources.join(" + ") || "CardCorpus"}
                  {price.variant ? ` · ${price.variant}` : ""} · {currency}
                </p>
              )}
            </div>

            <div className="panel mt-6 p-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-bold text-lg">Investment outlook</h2>
                <div className="seg">
                  <Link
                    href={`?formula=v1`}
                    className={formula === "v1" ? "active" : undefined}
                    prefetch={false}
                  >
                    Formula v1
                  </Link>
                  <Link
                    href={`?formula=v2`}
                    className={formula === "v2" ? "active" : undefined}
                    prefetch={false}
                  >
                    Formula v2
                  </Link>
                </div>
              </div>
              {price ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {(["months", "years"] as const).map((h) => {
                    const entry = formulaRanks[h];
                    return (
                      <div
                        key={h}
                        className="rounded-xl border border-[var(--border)] p-3"
                      >
                        <p className="filter-label">
                          {h === "months" ? "Months (90d)" : "Years (1y)"}
                        </p>
                        {entry ? (
                          <>
                            <p className="mt-2 text-2xl font-bold">
                              #{entry.rank}
                            </p>
                            <p className="muted text-sm">
                              score {formatScore(entry.score)} ·{" "}
                              <span
                                className={
                                  entry.changePct >= 0
                                    ? "text-[var(--teal)]"
                                    : "text-[var(--danger)]"
                                }
                              >
                                {formatPct(entry.changePct)}
                              </span>
                            </p>
                            <p className="mt-2 text-xs text-[var(--teal)]">
                              {entry.rationale}
                            </p>
                          </>
                        ) : (
                          <p className="muted mt-2 text-sm">
                            {shortDash(
                              "Insufficient evidence for this horizon.",
                            )}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="muted mt-3 text-sm">
                  {shortDash(
                    "Unpriced cards cannot appear in top picks. Search similar names or browse ranked picks once a free feed exists.",
                  )}{" "}
                  <Link href="/" className="text-[var(--teal)] underline">
                    Browse picks
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <DisclaimerBanner />
        </div>

        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">Price history</h2>
            <span className="chip chip-gold">Free series</span>
          </div>
          <div className="mt-4">
            <PriceChart
              history={price?.history ?? []}
              currency={currency}
              rates={rates}
            />
          </div>
        </section>
      </main>
    </>
  );
}

export default function CardPage({
  params,
  searchParams,
}: PageProps<"/cards/[id]">) {
  return (
    <Suspense fallback={<div className="shell py-20 muted">Loading card...</div>}>
      <CardDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
