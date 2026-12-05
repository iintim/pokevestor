import Link from "next/link";
import { notFound } from "next/navigation";
import { NfaBanner } from "@/components/NfaBanner";
import { PriceChart } from "@/components/PriceChart";
import { PriceStatus } from "@/components/PriceStatus";
import { usdToDisplay } from "@/lib/budget";
import { getMappedCard } from "@/lib/data/cards";
import { fetchCardHistory } from "@/lib/data/history";
import { getPrice, readRanks } from "@/lib/data/store";
import { getActiveCurrency } from "@/lib/currency";
import { formatMoney, formatPct, imageUrl, langBadge, shortDash } from "@/lib/format";
import { parseFormula } from "@/lib/filters";

export default async function CardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const sp = await searchParams;
  const formula = parseFormula(typeof sp.formula === "string" ? sp.formula : undefined);
  const card = getMappedCard(id);
  if (!card) notFound();

  const currency = await getActiveCurrency();
  const price = getPrice(card.id);
  const ranks = readRanks();
  const monthRank = ranks.months[formula].find((r) => r.id === card.id);
  const yearRank = ranks.years[formula].find((r) => r.id === card.id);
  const history = await fetchCardHistory(card.setId, card.cardId, card.variant, currency);
  const img = imageUrl(card.image, 480);
  const display = price ? usdToDisplay(price.usd, currency) : null;

  return (
    <div>
      <section className="hero">
        <p className="hero__brand">PokeVestor</p>
        <NfaBanner />
      </section>

      <div className="detail-layout">
        <div className="detail-art">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt={card.name} width={480} height={672} />
          ) : (
            <div className="detail-art__placeholder" />
          )}
        </div>

        <div className="detail-panel">
          <div className="pick-card__meta">
            <span className="lang-badge">{langBadge(card.language)}</span>
            <PriceStatus priced={Boolean(price)} />
            <span className="price-status">{shortDash(card.variant)}</span>
          </div>
          <h1>{card.name}</h1>
          <p className="pick-card__set">
            {card.englishName !== card.name ? `${card.englishName} · ` : ""}
            {card.setName} · {card.number} · {card.rarity || "Unknown rarity"}
          </p>

          <div className="stat-row">
            <div className="stat-pill">
              <strong>{display != null ? formatMoney(display, currency) : "-"}</strong>
              <span>Free market value</span>
            </div>
            <div className="stat-pill">
              <strong>{formatPct(price?.change30d)}</strong>
              <span>30-day change</span>
            </div>
            <div className="stat-pill">
              <strong>{price?.sources ?? 0}</strong>
              <span>Free sources</span>
            </div>
          </div>

          {!price ? (
            <div className="empty-state">
              <p>
                This card has no free TCGPlayer / Cardmarket snapshot. It cannot appear in ranked picks until a free
                feed covers it.
              </p>
              <p>
                <Link href="/search">Search similar</Link> · <Link href="/">Browse picks</Link>
              </p>
            </div>
          ) : (
            <div className="empty-state">
              <p>
                Outlook ({formula.toUpperCase()}):{" "}
                {monthRank
                  ? `Months rank score ${monthRank.score.toFixed(2)} - ${monthRank.rationale}`
                  : "Not in current months top list."}
              </p>
              <p>
                {yearRank
                  ? `Years rank score ${yearRank.score.toFixed(2)} - ${yearRank.rationale}`
                  : "Years outlook needs a longer free archive for this card."}
              </p>
              <p>
                Formula{" "}
                <Link href={`/cards/${encodeURIComponent(card.id)}?formula=v1`}>v1</Link> ·{" "}
                <Link href={`/cards/${encodeURIComponent(card.id)}?formula=v2`}>v2</Link>
              </p>
            </div>
          )}

          <div>
            <h2 style={{ fontFamily: "var(--font-display)", marginBottom: "0.5rem" }}>Price history</h2>
            <PriceChart data={history} currency={currency} />
          </div>
        </div>
      </div>
    </div>
  );
}
