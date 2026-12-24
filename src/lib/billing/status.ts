export type MembershipStatus = "none" | "active" | "past_due" | "canceled";

export const MEMBERSHIP_STATUSES: MembershipStatus[] = ["none", "active", "past_due", "canceled"];

export function parseMembershipStatus(raw: string | null | undefined): MembershipStatus {
  if (raw === "active" || raw === "past_due" || raw === "canceled") return raw;
  return "none";
}

/** Only an active Stripe subscription unlocks the existing V2 ranking. */
export function membershipUnlocksV2(status: MembershipStatus | null | undefined): boolean {
  return status === "active";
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

export function membershipStatusLabel(status: MembershipStatus): string {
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
