import { getMappedCard } from "@/lib/data/cards";
import { getPrice } from "@/lib/data/store";
import { formatMoney } from "@/lib/format";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksAlerts } from "@/lib/billing/status";
import { accountsStorageReady, getAccountsDb } from "./db";
import { sendPriceAlertEmail } from "./email";
import { findUserById } from "./users";

export type PriceAlert = {
  cardId: string;
  targetUsd: number | null;
  lastSeenUsd: number | null;
  minSeenUsd: number | null;
  alertTarget: boolean;
  alertDrop: boolean;
  alertSiteLow: boolean;
};

export type AlertTrigger = "target" | "drop" | "site_low";

type AlertRow = {
  card_id: string;
  target_usd: number;
  last_seen_usd: number | null;
  min_seen_usd: number | null;
  alert_target: number | null;
  alert_drop: number | null;
  alert_site_low: number | null;
};

const ALERT_SELECT =
  "SELECT card_id, target_usd, last_seen_usd, min_seen_usd, alert_target, alert_drop, alert_site_low FROM price_alerts";

function flagOn(raw: number | null | undefined, fallback = false): boolean {
  if (raw == null) return fallback;
  return Number(raw) !== 0;
}

function mapAlert(row: AlertRow): PriceAlert {
  const alertTarget = flagOn(row.alert_target, true);
  const target = Number(row.target_usd);
  return {
    cardId: row.card_id,
    targetUsd: alertTarget && Number.isFinite(target) && target > 0 ? target : null,
    lastSeenUsd: row.last_seen_usd == null ? null : Number(row.last_seen_usd),
    minSeenUsd: row.min_seen_usd == null ? (row.last_seen_usd == null ? null : Number(row.last_seen_usd)) : Number(row.min_seen_usd),
    alertTarget,
    alertDrop: flagOn(row.alert_drop),
    alertSiteLow: flagOn(row.alert_site_low),
  };
}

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

/** Daily site price is lower than the last checked site price. */
export function priceWentDown(lastSeenUsd: number | null, currentUsd: number): boolean {
  if (lastSeenUsd == null) return false;
  return currentUsd < lastSeenUsd;
}

/**
 * Current site price is below every site price recorded for this alert.
 * This is the closest supported stand-in for an all-time low: PokeYield stores
 * the daily snapshot, not a complete all-time series.
 */
export function priceHitSiteLow(
  lastSeenUsd: number | null,
  minSeenUsd: number | null,
  currentUsd: number,
): boolean {
  if (lastSeenUsd == null || minSeenUsd == null) return false;
  return currentUsd < minSeenUsd;
}

export function triggeredAlertKinds(
  alert: Pick<PriceAlert, "alertTarget" | "alertDrop" | "alertSiteLow" | "targetUsd" | "lastSeenUsd" | "minSeenUsd">,
  currentUsd: number,
): AlertTrigger[] {
  const kinds: AlertTrigger[] = [];
  if (alert.alertTarget && alert.targetUsd != null && priceCrossedTarget(alert.lastSeenUsd, currentUsd, alert.targetUsd)) {
    kinds.push("target");
  }
  if (alert.alertDrop && priceWentDown(alert.lastSeenUsd, currentUsd)) {
    kinds.push("drop");
  }
  if (alert.alertSiteLow && priceHitSiteLow(alert.lastSeenUsd, alert.minSeenUsd, currentUsd)) {
    kinds.push("site_low");
  }
  return kinds;
}

export async function getPriceAlert(userId: string, cardId: string): Promise<PriceAlert | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${ALERT_SELECT} WHERE user_id = ? AND card_id = ?`,
    args: [userId, cardId],
  });
  const row = result.rows[0] as unknown as AlertRow | undefined;
  if (!row) return null;
  return mapAlert(row);
}

export async function listPriceAlerts(userId: string): Promise<PriceAlert[]> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${ALERT_SELECT} WHERE user_id = ?`,
    args: [userId],
  });
  return result.rows.map((raw) => mapAlert(raw as unknown as AlertRow));
}

export async function upsertPriceAlert(opts: {
  userId: string;
  cardId: string;
  targetUsd: number | null;
  alertTarget: boolean;
  alertDrop: boolean;
  alertSiteLow: boolean;
}): Promise<{ error?: string }> {
  if (!getMappedCard(opts.cardId)) return { error: "That card is not in the catalog." };
  if (!opts.alertTarget && !opts.alertDrop && !opts.alertSiteLow) {
    return { error: "Choose at least one alert type." };
  }
  if (opts.alertTarget) {
    if (opts.targetUsd == null || !Number.isFinite(opts.targetUsd) || opts.targetUsd <= 0 || opts.targetUsd > 1_000_000) {
      return { error: "Enter a target price greater than zero." };
    }
  }
  const db = await getAccountsDb();
  const wish = await db.execute({
    sql: "SELECT card_id FROM wishlist_items WHERE user_id = ? AND card_id = ?",
    args: [opts.userId, opts.cardId],
  });
  if (wish.rows.length === 0) return { error: "Add the card to your wishlist before setting an alert." };

  const current = getPrice(opts.cardId)?.usd ?? null;
  const now = new Date().toISOString();
  const targetUsd = opts.alertTarget && opts.targetUsd != null ? opts.targetUsd : 0;
  await db.execute({
    sql: `INSERT INTO price_alerts (
            user_id, card_id, target_usd, last_seen_usd, min_seen_usd,
            alert_target, alert_drop, alert_site_low, created_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, card_id) DO UPDATE SET
            target_usd = excluded.target_usd,
            last_seen_usd = excluded.last_seen_usd,
            min_seen_usd = excluded.min_seen_usd,
            alert_target = excluded.alert_target,
            alert_drop = excluded.alert_drop,
            alert_site_low = excluded.alert_site_low,
            updated_at = excluded.updated_at`,
    args: [
      opts.userId,
      opts.cardId,
      targetUsd,
      current,
      current,
      opts.alertTarget ? 1 : 0,
      opts.alertDrop ? 1 : 0,
      opts.alertSiteLow ? 1 : 0,
      now,
      now,
    ],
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

async function markSeen(userId: string, cardId: string, currentUsd: number, minSeenUsd: number | null): Promise<void> {
  const nextMin = minSeenUsd == null ? currentUsd : Math.min(minSeenUsd, currentUsd);
  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE price_alerts SET last_seen_usd = ?, min_seen_usd = ?, updated_at = ? WHERE user_id = ? AND card_id = ?",
    args: [currentUsd, nextMin, new Date().toISOString(), userId, cardId],
  });
}

async function userCanReceiveAlerts(userId: string): Promise<boolean> {
  const membership = await getMembershipForUser(userId);
  return membershipUnlocksAlerts(membership?.status, membership?.complimentary);
}

function alertReasonLines(opts: {
  kinds: AlertTrigger[];
  targetLabel: string | null;
  previousLabel: string | null;
  currentLabel: string;
}): string[] {
  const lines: string[] = [];
  if (opts.kinds.includes("target") && opts.targetLabel) {
    lines.push(`The site price crossed your target of ${opts.targetLabel}.`);
  }
  if (opts.kinds.includes("drop") && opts.previousLabel) {
    lines.push(`The site price went down from ${opts.previousLabel} to ${opts.currentLabel}.`);
  }
  if (opts.kinds.includes("site_low")) {
    lines.push(
      `The site price is at a new low since this alert was set. Current site price: ${opts.currentLabel}.`,
    );
  }
  return lines;
}

async function checkAlertRow(opts: {
  userId: string;
  alert: PriceAlert;
}): Promise<"sent" | "skipped" | "failed"> {
  const current = getPrice(opts.alert.cardId)?.usd;
  if (current == null) return "skipped";

  const kinds = triggeredAlertKinds(opts.alert, current);
  const canSend = await userCanReceiveAlerts(opts.userId);
  if (!canSend || kinds.length === 0) {
    await markSeen(opts.userId, opts.alert.cardId, current, opts.alert.minSeenUsd);
    return "skipped";
  }

  const user = await findUserById(opts.userId);
  const card = getMappedCard(opts.alert.cardId);
  if (!user?.email || !user.emailVerified || !card) {
    await markSeen(opts.userId, opts.alert.cardId, current, opts.alert.minSeenUsd);
    return "skipped";
  }

  try {
    await sendPriceAlertEmail({
      to: user.email,
      username: user.username,
      cardName: card.name,
      cardUrl: `https://pokeyield.co.uk/cards/${encodeURIComponent(card.id)}`,
      currentLabel: formatMoney(current, "USD"),
      reasonLines: alertReasonLines({
        kinds,
        targetLabel: opts.alert.targetUsd != null ? formatMoney(opts.alert.targetUsd, "USD") : null,
        previousLabel: opts.alert.lastSeenUsd != null ? formatMoney(opts.alert.lastSeenUsd, "USD") : null,
        currentLabel: formatMoney(current, "USD"),
      }),
    });
    await markSeen(opts.userId, opts.alert.cardId, current, opts.alert.minSeenUsd);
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
      await checkAlertRow({ userId, alert });
    }
  } catch {
    // A mail or storage error should not break the wishlist page.
  }
}

export async function checkAllPriceAlerts(): Promise<{ checked: number; sent: number; failed: number }> {
  if (!accountsStorageReady()) return { checked: 0, sent: 0, failed: 0 };
  const db = await getAccountsDb();
  const result = await db.execute(
    "SELECT user_id, card_id, target_usd, last_seen_usd, min_seen_usd, alert_target, alert_drop, alert_site_low FROM price_alerts",
  );
  let sent = 0;
  let failed = 0;
  for (const raw of result.rows) {
    const row = raw as unknown as AlertRow & { user_id: string };
    const outcome = await checkAlertRow({
      userId: row.user_id,
      alert: mapAlert(row),
    });
    if (outcome === "sent") sent += 1;
    if (outcome === "failed") failed += 1;
  }
  return { checked: result.rows.length, sent, failed };
}
