import Link from "next/link";
import { notFound } from "next/navigation";
import { CardArt } from "@/components/CardArt";
import { CardAccountActions } from "@/components/CardAccountActions";
import { LockedPaidAction } from "@/components/LockedPaidAction";
import { MembershipLockNotice } from "@/components/MembershipLockNotice";
import { NfaBanner } from "@/components/NfaBanner";
import { PriceChart } from "@/components/PriceChart";
import { PriceStatus } from "@/components/PriceStatus";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { usdToDisplay } from "@/lib/budget";
import { getMappedCard } from "@/lib/data/cards";
import { fetchCardHistory } from "@/lib/data/history";
import { getPrice, readRanks } from "@/lib/data/store";
import { getActiveCurrency } from "@/lib/currency";
import { formatMoney, formatPct, imageUrl, langBadge, plainRankNote, shortDash } from "@/lib/format";
import { getMembershipForUser } from "@/lib/billing/membership";
import { formulaForViewer } from "@/lib/billing/ranking";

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
  const card = getMappedCard(id);
  if (!card) notFound();

  const currency = await getActiveCurrency();
  const user = await getCurrentUser();
  const membership =
    user && accountIsUsable(user) ? await getMembershipForUser(user.id) : null;
  const ranking = formulaForViewer(
    typeof sp.formula === "string" ? sp.formula : undefined,
    membership?.status,
    membership?.complimentary,
  );
  const formula = ranking.formula;
  const price = getPrice(card.id);
  const ranks = readRanks();
  const monthRank = ranks.months[formula].find((r) => r.id === card.id);
  const yearRank = ranks.years[formula].find((r) => r.id === card.id);
  const history = await fetchCardHistory(card.setId, card.cardId, card.variant, currency);
  const img = imageUrl(card.image, 480);
  const largeImg = imageUrl(card.image, 960);
  const display = price ? usdToDisplay(price.usd, currency) : null;

  return (
    <div>
      <div className="mb-5">
        <NfaBanner />
      </div>

      <div className="detail-layout">
        <div className="detail-art">
          {img ? (
            <CardArt src={img} largeSrc={largeImg ?? img} alt={card.name} />
          ) : (
            <div className="detail-art__placeholder" />
          )}
        </div>

        <div className="detail-panel">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-muted">{langBadge(card.language)}</span>
            <PriceStatus priced={Boolean(price)} />
            <span className="chip chip-muted">{shortDash(card.variant)}</span>
          </div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{card.name}</h1>
          <p className="muted">
            {card.englishName !== card.name ? `${card.englishName} · ` : ""}
            {card.setName} · {card.number} · {card.rarity || "Unknown rarity"}
          </p>

          <CardAccountActions
            cardId={card.id}
            signedIn={Boolean(user && accountIsUsable(user))}
            needsVerify={Boolean(user && !accountIsUsable(user))}
            currency={currency}
          />

          {ranking.isMember ? (
            <p className="muted mt-4">
              Email price alerts are on your{" "}
              <Link href="/wishlist" className="text-[var(--teal)] underline">
                wishlist
              </Link>
              .
            </p>
          ) : (
            <div className="mt-4">
              <LockedPaidAction
                label="Email price alerts"
                feature="Email price alerts"
                signedIn={Boolean(user && accountIsUsable(user))}
              />
            </div>
          )}

          <div className="stat-row">
            <div className="stat-pill">
              <strong className="price">{display != null ? formatMoney(display, currency) : "-"}</strong>
              <span className="muted text-sm">Market value</span>
            </div>
            <div className="stat-pill">
              <strong>{formatPct(price?.change30d)}</strong>
              <span className="muted text-sm">30-day change</span>
            </div>
            <div className="stat-pill">
              <strong>{price?.sources ?? 0}</strong>
              <span className="muted text-sm">Sources</span>
            </div>
          </div>

          {!price ? (
            <div className="empty-state">
              <p>
                This card does not have a price yet, so it is not on the daily list.
              </p>
              <p className="mt-2">
                <Link href="/search" className="text-[var(--teal)] underline">
                  Search similar
                </Link>{" "}
                ·{" "}
                <Link href="/" className="text-[var(--teal)] underline">
                  Browse picks
                </Link>
              </p>
            </div>
          ) : (
            <div className="empty-state">
              <p>
                {monthRank
                  ? `On the recent list. ${plainRankNote(monthRank, price?.change30d)}`
                  : "Not on the current recent list."}
              </p>
              {yearRank ? (
                <p className="mt-2">{`On the longer-term list. ${plainRankNote(yearRank, null, "year")}`}</p>
              ) : null}
              <p className="mt-2">
                Ranking{" "}
                <Link href={`/cards/${encodeURIComponent(card.id)}?formula=v1`} className="text-[var(--teal)] underline">
                  V1
                </Link>{" "}
                ·{" "}
                <Link href={`/cards/${encodeURIComponent(card.id)}?formula=v2`} className="text-[var(--teal)] underline">
                  {ranking.isMember ? "V2" : "V2 · locked"}
                </Link>
              </p>
              {ranking.v2Blocked ? (
                <div className="mt-2">
                  <MembershipLockNotice
                    feature="V2 ranking"
                    signedIn={Boolean(user && accountIsUsable(user))}
                  />
                  <p className="mt-2 muted">This card is showing the V1 rank.</p>
                </div>
              ) : null}
            </div>
          )}

          <div>
            <h2 className="mb-2 text-xl font-bold">Price history</h2>
            <PriceChart data={history} currency={currency} />
          </div>
        </div>
      </div>
    </div>
  );
}
