import { getMappedCard } from "@/lib/data/cards";
import { getPrice } from "@/lib/data/store";
import type { SlimCard } from "@/lib/types";
import { getAccountsDb } from "./db";

export type PortfolioItem = {
  card: SlimCard;
  quantity: number;
  paidUsd: number | null;
  priceUsd: number | null;
};

export type WishlistItem = {
  card: SlimCard;
  priceUsd: number | null;
};

function langOrder(language: string): number {
  if (language === "en") return 0;
  if (language === "ja") return 1;
  return 2;
}

function sortCards<T extends { card: SlimCard }>(items: T[]): T[] {
  return items.sort((a, b) => {
    const lang = langOrder(a.card.language) - langOrder(b.card.language);
    if (lang !== 0) return lang;
    return a.card.name.localeCompare(b.card.name);
  });
}

export async function listPortfolio(userId: string): Promise<PortfolioItem[]> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT card_id, quantity, paid_usd FROM portfolio_items WHERE user_id = ?",
    args: [userId],
  });
  const items: PortfolioItem[] = [];
  for (const raw of result.rows) {
    const row = raw as unknown as { card_id: string; quantity: number; paid_usd: number | null };
    const card = getMappedCard(row.card_id);
    if (!card) continue;
    items.push({
      card,
      quantity: Number(row.quantity),
      paidUsd: row.paid_usd == null ? null : Number(row.paid_usd),
      priceUsd: getPrice(card.id)?.usd ?? null,
    });
  }
  return sortCards(items);
}

export async function listWishlist(userId: string): Promise<WishlistItem[]> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT card_id FROM wishlist_items WHERE user_id = ?",
    args: [userId],
  });
  const items: WishlistItem[] = [];
  for (const raw of result.rows) {
    const row = raw as unknown as { card_id: string };
    const card = getMappedCard(row.card_id);
    if (!card) continue;
    items.push({
      card,
      priceUsd: getPrice(card.id)?.usd ?? null,
    });
  }
  return sortCards(items);
}

export async function upsertPortfolioItem(opts: {
  userId: string;
  cardId: string;
  quantity: number;
  paidUsd: number | null;
}): Promise<{ error?: string }> {
  if (!getMappedCard(opts.cardId)) return { error: "That card is not in the catalog." };
  const quantity = Math.floor(opts.quantity);
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 9999) {
    return { error: "Quantity must be between 1 and 9999." };
  }
  if (opts.paidUsd != null && (!Number.isFinite(opts.paidUsd) || opts.paidUsd < 0 || opts.paidUsd > 1_000_000)) {
    return { error: "Paid amount is not valid." };
  }
  const db = await getAccountsDb();
  await db.execute({
    sql: `INSERT INTO portfolio_items (user_id, card_id, quantity, paid_usd, updated_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(user_id, card_id) DO UPDATE SET
            quantity = excluded.quantity,
            paid_usd = excluded.paid_usd,
            updated_at = excluded.updated_at`,
    args: [opts.userId, opts.cardId, quantity, opts.paidUsd, new Date().toISOString()],
  });
  return {};
}

export async function removePortfolioItem(userId: string, cardId: string): Promise<void> {
  const db = await getAccountsDb();
  await db.execute({
    sql: "DELETE FROM portfolio_items WHERE user_id = ? AND card_id = ?",
    args: [userId, cardId],
  });
}

export async function addWishlistItem(userId: string, cardId: string): Promise<{ error?: string }> {
  if (!getMappedCard(cardId)) return { error: "That card is not in the catalog." };
  const db = await getAccountsDb();
  await db.execute({
    sql: `INSERT INTO wishlist_items (user_id, card_id, created_at)
          VALUES (?, ?, ?)
          ON CONFLICT(user_id, card_id) DO NOTHING`,
    args: [userId, cardId, new Date().toISOString()],
  });
  return {};
}

export async function removeWishlistItem(userId: string, cardId: string): Promise<void> {
  const db = await getAccountsDb();
  await db.execute({
    sql: "DELETE FROM wishlist_items WHERE user_id = ? AND card_id = ?",
    args: [userId, cardId],
  });
}

export function portfolioTotals(items: PortfolioItem[]): {
  currentUsd: number;
  paidUsd: number | null;
  pricedCount: number;
} {
  let currentUsd = 0;
  let paidUsd = 0;
  let paidKnown = false;
  let pricedCount = 0;
  for (const item of items) {
    if (item.priceUsd != null) {
      currentUsd += item.priceUsd * item.quantity;
      pricedCount += 1;
    }
    if (item.paidUsd != null) {
      paidUsd += item.paidUsd * item.quantity;
      paidKnown = true;
    }
  }
  return { currentUsd, paidUsd: paidKnown ? paidUsd : null, pricedCount };
}
