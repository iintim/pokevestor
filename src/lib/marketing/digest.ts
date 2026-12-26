import { MEMBERSHIP_PRICE_LABEL } from "../billing/config";
import { convertFromUsd } from "../currency";
import { getMappedCard } from "../data/cards";
import { getPrice, readFx, readMeta, readRanks } from "../data/store";
import { formatMoney, formatPct, langBadge, plainRankNote } from "../format";
import { monthPerformers, weekPerformers, type PriceMove } from "./moves";
import { cardPageUrl, MARKETING_NFA, PUBLIC_SITE_URL, unsubscribeUrl } from "./site";

export type MarketingEmail = {
  subject: string;
  text: string;
};

function gbp(usd: number): string {
  return formatMoney(convertFromUsd(usd, "GBP", readFx()), "GBP");
}

function moveLines(moves: PriceMove[], period: "week" | "month"): string[] {
  if (moves.length === 0) {
    return [`No ${period} price rises were available from the current site snapshot.`];
  }
  return moves.map((move, index) => {
    const variant = move.card.variant && move.card.variant !== "default" ? ` (${move.card.variant})` : "";
    return [
      `${index + 1}. ${move.card.name}${variant} · ${move.card.setName} · ${langBadge(move.card.language)}`,
      `   Site price ${gbp(move.price.usd)}, ${formatPct(move.change)} over the past ${period}.`,
      `   ${cardPageUrl(move.card.id)}`,
    ].join("\n");
  });
}

function strongestLines(): string[] {
  const ranks = readRanks().months.v1.slice(0, 5);
  if (ranks.length === 0) return ["The current V1 investment picks are not available."];
  return ranks.map((rank, index) => {
    const card = getMappedCard(rank.id);
    if (!card) return `${index + 1}. A ranked card is missing from the catalog.`;
    const price = getPrice(card.id);
    const priceLabel = price ? gbp(price.usd) : "no current price";
    return [
      `${index + 1}. ${card.name} · ${card.setName} · ${langBadge(card.language)}`,
      `   V1 rank ${index + 1}. Site price ${priceLabel}. ${plainRankNote(rank, price?.change30d ?? null, "month")}.`,
      `   ${cardPageUrl(card.id)}`,
    ].join("\n");
  });
}

export function buildWeeklyEmail(opts: {
  name: string;
  unsubscribeToken: string;
  weekChanges: Map<string, number>;
}): MarketingEmail {
  const meta = readMeta();
  const asOf = meta.generatedAt ? meta.generatedAt.slice(0, 10) : "the latest snapshot";
  const month = monthPerformers(5);
  const week = weekPerformers(opts.weekChanges, 5);
  const newsMove = month[0];

  const lines = [
    `Hi ${opts.name},`,
    "",
    "Here is this week's PokeYield update.",
    "",
    "Price updates",
    `The catalog and prices were last updated on ${asOf}. ${meta.totalCards.toLocaleString()} cards are listed, and ${meta.priced.toLocaleString()} of them have a price.`,
    "",
    "News",
    `PokeYield refreshed the free CardCorpus catalog and market snapshot used by the site. The daily investment picks use that snapshot.`,
    newsMove
      ? `Among cards with a stored site price of $5 or more and a usable 30-day move, ${newsMove.card.name} had the largest rise this month, ${formatPct(newsMove.change)}. Prices in this email are shown in pounds.`
      : "No monthly price rise stood out in the current snapshot.",
    "",
    "Cards to look out for",
    "Strongest cards to invest in, from the current V1 months ranking:",
    ...strongestLines(),
    "",
    "Top performers for the week:",
    ...moveLines(week, "week"),
    "",
    "Top performers for the month:",
    ...moveLines(month, "month"),
    "",
    `See the current picks: ${PUBLIC_SITE_URL}/`,
    "",
    MARKETING_NFA,
    "",
    "You asked for these emails. Turn them off here:",
    unsubscribeUrl(opts.unsubscribeToken),
  ];

  return {
    subject: "PokeYield weekly: prices, news, and cards to look out for",
    text: lines.join("\n"),
  };
}

export function buildMembershipEmail(opts: {
  name: string;
  unsubscribeToken: string;
}): MarketingEmail {
  const lines = [
    `Hi ${opts.name},`,
    "",
    `PokeYield membership is ${MEMBERSHIP_PRICE_LABEL}.`,
    "",
    "What membership includes",
    "A free account can keep a wishlist and a portfolio. Paid membership, including complimentary membership, includes everything a free account includes, plus the V2 ranking and email alerts for tracked wishlist cards.",
    "",
    "Free and paid comparison",
    "Feature | Free | Paid",
    "Wishlist: cards you want to watch, with the current site price | Included | Included",
    "Portfolio: cards you own, with quantity, what you paid, and the current site price | Included | Included",
    "V2 ranking: a more accurate formula than V1 | Not included | Included",
    "Email alerts: a target price, a price drop, or a new low on wishlist cards | Not included | Included",
    "",
    `Compare the plans: ${PUBLIC_SITE_URL}/membership`,
    "",
    MARKETING_NFA,
    "",
    "You asked for these emails. Turn them off here:",
    unsubscribeUrl(opts.unsubscribeToken),
  ];

  return {
    subject: `PokeYield membership: ${MEMBERSHIP_PRICE_LABEL}`,
    text: lines.join("\n"),
  };
}
