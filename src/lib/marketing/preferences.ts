import { getAccountsDb } from "../accounts/db";
import { newId } from "../accounts/crypto";
import { findUserById } from "../accounts/users";
import { normalizeEmail, validateEmail } from "../accounts/validate";
import { getMembershipForUser } from "../billing/membership";
import { membershipUnlocksV2 } from "../billing/status";
import { membershipEmailDue } from "./site";

export type MarketingRecipient = {
  email: string;
  name: string;
  unsubscribeToken: string;
  userId: string | null;
  weeklyKey: string | null;
  membershipSentAt: string | null;
  isMember: boolean;
};

type UserMarketingRow = {
  id: string;
  username: string;
  email: string | null;
  email_verified: number | null;
  marketing_opt_in: number | null;
  marketing_unsub_token: string | null;
  marketing_weekly_key: string | null;
  marketing_membership_sent_at: string | null;
};

type SubscriberRow = {
  email: string;
  opted_in: number | null;
  unsub_token: string;
  user_id: string | null;
  weekly_key: string | null;
  membership_sent_at: string | null;
};

function flagOn(raw: number | null | undefined): boolean {
  return Number(raw) === 1;
}

async function ensureUserToken(userId: string, existing: string | null): Promise<string> {
  if (existing?.trim()) return existing.trim();
  const token = newId() + newId();
  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE users SET marketing_unsub_token = ? WHERE id = ? AND (marketing_unsub_token IS NULL OR marketing_unsub_token = '')",
    args: [token, userId],
  });
  const stored = await db.execute({
    sql: "SELECT marketing_unsub_token FROM users WHERE id = ?",
    args: [userId],
  });
  return String((stored.rows[0] as unknown as { marketing_unsub_token: string }).marketing_unsub_token);
}

export async function getMarketingOptInForUser(userId: string): Promise<boolean> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT marketing_opt_in FROM users WHERE id = ?",
    args: [userId],
  });
  const row = result.rows[0] as unknown as { marketing_opt_in: number | null } | undefined;
  return flagOn(row?.marketing_opt_in);
}

export async function setMarketingOptInForUser(userId: string, optedIn: boolean): Promise<void> {
  const user = await findUserById(userId);
  if (!user) return;
  const db = await getAccountsDb();
  const current = await db.execute({
    sql: "SELECT marketing_unsub_token FROM users WHERE id = ?",
    args: [userId],
  });
  const token = await ensureUserToken(
    userId,
    (current.rows[0] as unknown as { marketing_unsub_token: string | null } | undefined)?.marketing_unsub_token ?? null,
  );
  await db.execute({
    sql: "UPDATE users SET marketing_opt_in = ? WHERE id = ?",
    args: [optedIn ? 1 : 0, userId],
  });
  if (user.email) {
    await upsertSubscriber({
      email: user.email,
      optedIn,
      userId,
      token,
    });
  }
}

async function upsertSubscriber(opts: {
  email: string;
  optedIn: boolean;
  userId: string | null;
  token: string;
}): Promise<void> {
  const db = await getAccountsDb();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO marketing_subscribers (email, opted_in, unsub_token, user_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(email) DO UPDATE SET
            opted_in = excluded.opted_in,
            user_id = COALESCE(excluded.user_id, marketing_subscribers.user_id),
            updated_at = excluded.updated_at`,
    args: [opts.email, opts.optedIn ? 1 : 0, opts.token, opts.userId, now, now],
  });
}

export async function subscribeEmail(
  rawEmail: string,
): Promise<{ ok: true; email: string } | { error: string }> {
  const email = normalizeEmail(rawEmail);
  const emailError = validateEmail(email);
  if (emailError) return { error: emailError };

  const db = await getAccountsDb();
  const userResult = await db.execute({
    sql: "SELECT id, email_verified, marketing_unsub_token FROM users WHERE email = ? COLLATE NOCASE",
    args: [email],
  });
  const user = userResult.rows[0] as unknown as
    | { id: string; email_verified: number | null; marketing_unsub_token: string | null }
    | undefined;

  if (user) {
    await setMarketingOptInForUser(user.id, true);
    return { ok: true, email };
  }

  const existing = await db.execute({
    sql: "SELECT unsub_token FROM marketing_subscribers WHERE email = ? COLLATE NOCASE",
    args: [email],
  });
  const token =
    (existing.rows[0] as unknown as { unsub_token: string } | undefined)?.unsub_token ?? newId() + newId();
  await upsertSubscriber({ email, optedIn: true, userId: null, token });
  return { ok: true, email };
}

export async function unsubscribeByToken(
  token: string,
): Promise<{ ok: true } | { error: string }> {
  const value = token.trim();
  if (!value) return { error: "That unsubscribe link is not valid." };
  const db = await getAccountsDb();

  const userResult = await db.execute({
    sql: "SELECT id, email FROM users WHERE marketing_unsub_token = ?",
    args: [value],
  });
  const user = userResult.rows[0] as unknown as { id: string; email: string | null } | undefined;
  if (user) {
    await db.execute({
      sql: "UPDATE users SET marketing_opt_in = 0 WHERE id = ?",
      args: [user.id],
    });
    if (user.email) {
      await db.execute({
        sql: "UPDATE marketing_subscribers SET opted_in = 0, updated_at = ? WHERE email = ? COLLATE NOCASE",
        args: [new Date().toISOString(), user.email],
      });
    }
    return { ok: true };
  }

  const subResult = await db.execute({
    sql: "SELECT email FROM marketing_subscribers WHERE unsub_token = ?",
    args: [value],
  });
  const sub = subResult.rows[0] as unknown as { email: string } | undefined;
  if (!sub) return { error: "That unsubscribe link is not valid." };
  await db.execute({
    sql: "UPDATE marketing_subscribers SET opted_in = 0, updated_at = ? WHERE unsub_token = ?",
    args: [new Date().toISOString(), value],
  });
  return { ok: true };
}

export async function findUnsubscribeTarget(
  token: string,
): Promise<{ email: string } | null> {
  const value = token.trim();
  if (!value) return null;
  const db = await getAccountsDb();
  const userResult = await db.execute({
    sql: "SELECT email FROM users WHERE marketing_unsub_token = ?",
    args: [value],
  });
  const user = userResult.rows[0] as unknown as { email: string | null } | undefined;
  if (user?.email) return { email: user.email };
  const subResult = await db.execute({
    sql: "SELECT email FROM marketing_subscribers WHERE unsub_token = ?",
    args: [value],
  });
  const sub = subResult.rows[0] as unknown as { email: string } | undefined;
  return sub ? { email: sub.email } : null;
}

async function userIsMember(userId: string): Promise<boolean> {
  const membership = await getMembershipForUser(userId);
  return membershipUnlocksV2(membership?.status, membership?.complimentary);
}

export async function listWeeklyRecipients(): Promise<MarketingRecipient[]> {
  const db = await getAccountsDb();
  const recipients = new Map<string, MarketingRecipient>();

  const users = await db.execute(
    `SELECT id, username, email, email_verified, marketing_opt_in, marketing_unsub_token,
            marketing_weekly_key, marketing_membership_sent_at
     FROM users
     WHERE marketing_opt_in = 1 AND email IS NOT NULL AND email != '' AND email_verified = 1`,
  );
  for (const raw of users.rows) {
    const row = raw as unknown as UserMarketingRow;
    const email = row.email?.trim().toLowerCase();
    if (!email) continue;
    const token = await ensureUserToken(row.id, row.marketing_unsub_token);
    recipients.set(email, {
      email,
      name: row.username,
      unsubscribeToken: token,
      userId: row.id,
      weeklyKey: row.marketing_weekly_key,
      membershipSentAt: row.marketing_membership_sent_at,
      isMember: await userIsMember(row.id),
    });
  }

  const subscribers = await db.execute(
    "SELECT email, opted_in, unsub_token, user_id, weekly_key, membership_sent_at FROM marketing_subscribers WHERE opted_in = 1",
  );
  for (const raw of subscribers.rows) {
    const row = raw as unknown as SubscriberRow;
    const email = row.email.trim().toLowerCase();
    if (recipients.has(email)) continue;

    const account = await db.execute({
      sql: "SELECT id, username, email_verified, marketing_opt_in, marketing_unsub_token, marketing_weekly_key, marketing_membership_sent_at FROM users WHERE email = ? COLLATE NOCASE",
      args: [email],
    });
    const user = account.rows[0] as unknown as UserMarketingRow | undefined;
    if (user) {
      // An account that has not opted in must not receive marketing mail,
      // even if a logged-out signup used the same address earlier.
      if (!flagOn(user.marketing_opt_in) || !flagOn(user.email_verified)) continue;
    }

    recipients.set(email, {
      email,
      name: user?.username ?? "there",
      unsubscribeToken: user ? await ensureUserToken(user.id, user.marketing_unsub_token) : row.unsub_token,
      userId: user?.id ?? row.user_id,
      weeklyKey: user?.marketing_weekly_key ?? row.weekly_key,
      membershipSentAt: user?.marketing_membership_sent_at ?? row.membership_sent_at,
      isMember: user ? await userIsMember(user.id) : false,
    });
  }

  return [...recipients.values()];
}

export async function listMembershipRecipients(now = new Date()): Promise<MarketingRecipient[]> {
  const weekly = await listWeeklyRecipients();
  return weekly.filter((recipient) => !recipient.isMember && membershipEmailDue(recipient.membershipSentAt, now));
}

export async function markWeeklySent(recipient: MarketingRecipient, weekKey: string): Promise<void> {
  const db = await getAccountsDb();
  if (recipient.userId) {
    await db.execute({
      sql: "UPDATE users SET marketing_weekly_key = ? WHERE id = ?",
      args: [weekKey, recipient.userId],
    });
  }
  await db.execute({
    sql: "UPDATE marketing_subscribers SET weekly_key = ?, updated_at = ? WHERE email = ? COLLATE NOCASE",
    args: [weekKey, new Date().toISOString(), recipient.email],
  });
}

export async function markMembershipSent(recipient: MarketingRecipient, sentAt = new Date()): Promise<void> {
  const db = await getAccountsDb();
  const stamp = sentAt.toISOString();
  if (recipient.userId) {
    await db.execute({
      sql: "UPDATE users SET marketing_membership_sent_at = ? WHERE id = ?",
      args: [stamp, recipient.userId],
    });
  }
  await db.execute({
    sql: "UPDATE marketing_subscribers SET membership_sent_at = ?, updated_at = ? WHERE email = ? COLLATE NOCASE",
    args: [stamp, stamp, recipient.email],
  });
}
