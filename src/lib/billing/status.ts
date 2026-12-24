export type MembershipStatus = "none" | "active" | "past_due" | "canceled";

export const MEMBERSHIP_STATUSES: MembershipStatus[] = ["none", "active", "past_due", "canceled"];

export function parseMembershipStatus(raw: string | null | undefined): MembershipStatus {
  if (raw === "active" || raw === "past_due" || raw === "canceled") return raw;
  return "none";
}

export function parseComplimentaryMembership(raw: unknown): boolean {
  return raw === true || raw === 1 || raw === "1";
}

/** Active Stripe subscriptions and complimentary grants unlock member benefits. */
export function membershipUnlocksV2(
  status: MembershipStatus | null | undefined,
  complimentary?: boolean | null,
): boolean {
  return Boolean(complimentary) || status === "active";
}

/** Same paid or complimentary membership that unlocks V2 also unlocks email alerts. */
export function membershipUnlocksAlerts(
  status: MembershipStatus | null | undefined,
  complimentary?: boolean | null,
): boolean {
  return membershipUnlocksV2(status, complimentary);
}

export function mapStripeSubscriptionStatus(stripeStatus: string | null | undefined): MembershipStatus {
  switch (stripeStatus) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
    case "unpaid":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
    case "paused":
      return "canceled";
    case "incomplete":
      return "none";
    default:
      return "none";
  }
}

export function membershipStatusLabel(status: MembershipStatus, complimentary?: boolean | null): string {
  if (complimentary) return "Complimentary";
  switch (status) {
    case "active":
      return "Active";
    case "past_due":
      return "Past due";
    case "canceled":
      return "Canceled";
    default:
      return "Free";
  }
}
