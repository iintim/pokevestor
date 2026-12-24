import { getMappedCard } from "@/lib/data/cards";
import { getPrice } from "@/lib/data/store";
import { formatMoney } from "@/lib/format";
import { accountsStorageReady, getAccountsDb } from "./db";
import { sendPriceAlertEmail } from "./email";
import { findUserById } from "./users";

export type PriceAlert = {
  cardId: string;
  targetUsd: number;
  lastSeenUsd: number | null;
};

export function priceCrossedTarget(
  lastSeenUsd: number | null,
  currentUsd: number,
  targetUsd: number,
): boolean {
  if (lastSeenUsd == null) return false;
  if (lastSeenUsd === currentUsd) return false;
  if (currentUsd === targetUsd) return lastSeenUsd !== targetUsd;
  const wasBelow = lastSeenUsd < targetUsd;
  const wasAbove = lastSeenUsd > targetUsd;
  const nowBelow = currentUsd < targetUsd;
  const nowAbove = currentUsd > targetUsd;
  return (wasBelow && nowAbove) || (wasAbove && nowBelow);
}

export async function getPriceAlert(userId: string, cardId: string): Promise<PriceAlert | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT card_id, target_usd, last_seen_usd FROM price_alerts WHERE user_id = ? AND card_id = ?",
    args: [userId, cardId],
  });
  const row = result.rows[0] as unknown as
    | { card_id: string; target_usd: number; last_seen_usd: number | null }
    | undefined;
  if (!row) return null;
  return {
    cardId: row.card_id,
    targetUsd: Number(row.target_usd),
    lastSeenUsd: row.last_seen_usd == null ? null : Number(row.last_seen_usd),
  };
}

export async function listPriceAlerts(userId: string): Promise<PriceAlert[]> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT card_id, target_usd, last_seen_usd FROM price_alerts WHERE user_id = ?",
    args: [userId],
  });
  return result.rows.map((raw) => {
    const row = raw as unknown as { card_id: string; target_usd: number; last_seen_usd: number | null };
    return {
      cardId: row.card_id,
      targetUsd: Number(row.target_usd),
      lastSeenUsd: row.last_seen_usd == null ? null : Number(row.last_seen_usd),
    };
  });
}

export async function upsertPriceAlert(opts: {
  userId: string;
  cardId: string;
  targetUsd: number;
}): Promise<{ error?: string }> {
  if (!getMappedCard(opts.cardId)) return { error: "That card is not in the catalog." };
  if (!Number.isFinite(opts.targetUsd) || opts.targetUsd <= 0 || opts.targetUsd > 1_000_000) {
    return { error: "Enter a target price greater than zero." };
  }
  const db = await getAccountsDb();
  const wish = await db.execute({
    sql: "SELECT card_id FROM wishlist_items WHERE user_id = ? AND card_id = ?",
    args: [opts.userId, opts.cardId],
  });
  if (wish.rows.length === 0) return { error: "Add the card to your wishlist before setting an alert." };

  const current = getPrice(opts.cardId)?.usd ?? null;
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO price_alerts (user_id, card_id, target_usd, last_seen_usd, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, card_id) DO UPDATE SET
            target_usd = excluded.target_usd,
            last_seen_usd = excluded.last_seen_usd,
            updated_at = excluded.updated_at`,
    args: [opts.userId, opts.cardId, opts.targetUsd, current, now, now],
  });
  return {};
}

export async function removePriceAlert(userId: string, cardId: string): Promise<void> {
  const db = await getAccountsDb();
  await db.execute({
    sql: "DELETE FROM price_alerts WHERE user_id = ? AND card_id = ?",
    args: [userId, cardId],
  });
}

async function markSeen(userId: string, cardId: string, currentUsd: number): Promise<void> {
  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE price_alerts SET last_seen_usd = ?, updated_at = ? WHERE user_id = ? AND card_id = ?",
    args: [currentUsd, new Date().toISOString(), userId, cardId],
  });
}

async function checkAlertRow(opts: {
  userId: string;
  cardId: string;
  targetUsd: number;
  lastSeenUsd: number | null;
}): Promise<"sent" | "skipped" | "failed"> {
  const current = getPrice(opts.cardId)?.usd;
  if (current == null) return "skipped";
  if (!priceCrossedTarget(opts.lastSeenUsd, current, opts.targetUsd)) {
    await markSeen(opts.userId, opts.cardId, current);
    return "skipped";
  }

  const user = await findUserById(opts.userId);
  const card = getMappedCard(opts.cardId);
  if (!user?.email || !user.emailVerified || !card) {
    await markSeen(opts.userId, opts.cardId, current);
    return "skipped";
  }

  try {
    await sendPriceAlertEmail({
      to: user.email,
      username: user.username,
      cardName: card.name,
      cardUrl: `https://pokeyield.co.uk/cards/${encodeURIComponent(card.id)}`,
      targetLabel: formatMoney(opts.targetUsd, "USD"),
      currentLabel: formatMoney(current, "USD"),
    });
    await markSeen(opts.userId, opts.cardId, current);
    return "sent";
  } catch {
    return "failed";
  }
}

export async function checkPriceAlertsForUser(userId: string): Promise<void> {
  if (!accountsStorageReady()) return;
  try {
    const alerts = await listPriceAlerts(userId);
    for (const alert of alerts) {
      await checkAlertRow({
        userId,
        cardId: alert.cardId,
        targetUsd: alert.targetUsd,
        lastSeenUsd: alert.lastSeenUsd,
      });
    }
  } catch {
    // A mail or storage error should not break the wishlist page.
  }
}

export async function checkAllPriceAlerts(): Promise<{ checked: number; sent: number; failed: number }> {
  if (!accountsStorageReady()) return { checked: 0, sent: 0, failed: 0 };
  const db = await getAccountsDb();
  const result = await db.execute(
    "SELECT user_id, card_id, target_usd, last_seen_usd FROM price_alerts",
  );
  let sent = 0;
  let failed = 0;
  for (const raw of result.rows) {
    const row = raw as unknown as {
      user_id: string;
      card_id: string;
      target_usd: number;
      last_seen_usd: number | null;
    };
    const outcome = await checkAlertRow({
      userId: row.user_id,
      cardId: row.card_id,
      targetUsd: Number(row.target_usd),
      lastSeenUsd: row.last_seen_usd == null ? null : Number(row.last_seen_usd),
    });
    if (outcome === "sent") sent += 1;
    if (outcome === "failed") failed += 1;
  }
  return { checked: result.rows.length, sent, failed };
}
