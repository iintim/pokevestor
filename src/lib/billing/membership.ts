import { accountsStorageReady, getAccountsDb } from "../accounts/db";
import {
  parseComplimentaryMembership,
  parseMembershipStatus,
  type MembershipStatus,
} from "./status";

export type UserMembership = {
  userId: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  status: MembershipStatus;
  complimentary: boolean;
};

type MembershipRow = {
  id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  complimentary_membership: number | null;
};

function mapRow(row: MembershipRow): UserMembership {
  return {
    userId: row.id,
    stripeCustomerId: row.stripe_customer_id?.trim() ? row.stripe_customer_id.trim() : null,
    stripeSubscriptionId: row.stripe_subscription_id?.trim() ? row.stripe_subscription_id.trim() : null,
    status: parseMembershipStatus(row.subscription_status),
    complimentary: parseComplimentaryMembership(row.complimentary_membership),
  };
}

const MEMBERSHIP_SELECT =
  "SELECT id, stripe_customer_id, stripe_subscription_id, subscription_status, complimentary_membership FROM users";

export async function getMembershipForUser(userId: string): Promise<UserMembership | null> {
  if (!accountsStorageReady()) return null;
  try {
    const db = await getAccountsDb();
    const result = await db.execute({
      sql: `${MEMBERSHIP_SELECT} WHERE id = ?`,
      args: [userId],
    });
    const row = result.rows[0] as unknown as MembershipRow | undefined;
    return row ? mapRow(row) : null;
  } catch {
    return null;
  }
}

export async function findMembershipByCustomerId(customerId: string): Promise<UserMembership | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${MEMBERSHIP_SELECT} WHERE stripe_customer_id = ?`,
    args: [customerId],
  });
  const row = result.rows[0] as unknown as MembershipRow | undefined;
  return row ? mapRow(row) : null;
}

export async function findMembershipBySubscriptionId(subscriptionId: string): Promise<UserMembership | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${MEMBERSHIP_SELECT} WHERE stripe_subscription_id = ?`,
    args: [subscriptionId],
  });
  const row = result.rows[0] as unknown as MembershipRow | undefined;
  return row ? mapRow(row) : null;
}

export async function saveStripeCustomerId(userId: string, customerId: string): Promise<void> {
  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE users SET stripe_customer_id = ? WHERE id = ?",
    args: [customerId, userId],
  });
}

export async function applyMembershipUpdate(input: {
  userId?: string | null;
  customerId?: string | null;
  subscriptionId?: string | null;
  status?: MembershipStatus;
}): Promise<UserMembership | null> {
  const db = await getAccountsDb();
  let current: UserMembership | null = null;

  if (input.userId) {
    current = await getMembershipForUser(input.userId);
  }
  if (!current && input.customerId) {
    current = await findMembershipByCustomerId(input.customerId);
  }
  if (!current && input.subscriptionId) {
    current = await findMembershipBySubscriptionId(input.subscriptionId);
  }
  if (!current) return null;

  const nextCustomer = input.customerId?.trim() || current.stripeCustomerId;
  const nextSubscription =
    input.subscriptionId === null
      ? null
      : input.subscriptionId?.trim() || current.stripeSubscriptionId;
  const nextStatus = input.status ?? current.status;

  await db.execute({
    sql: `UPDATE users
          SET stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ?
          WHERE id = ?`,
    args: [nextCustomer, nextSubscription, nextStatus, current.userId],
  });

  return {
    userId: current.userId,
    stripeCustomerId: nextCustomer,
    stripeSubscriptionId: nextSubscription,
    status: nextStatus,
    complimentary: current.complimentary,
  };
}
