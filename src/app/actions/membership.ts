"use server";

import { redirect } from "next/navigation";
import { stripeCheckoutBlockedReason } from "@/lib/billing/config";
import { createMembershipCheckoutSession, createMembershipPortalSession } from "@/lib/billing/checkout";
import { requestOrigin } from "@/lib/billing/origin";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

export type MembershipFormState = { error?: string } | undefined;

async function requireMemberUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (!accountIsUsable(user)) redirect("/verify");
  return user;
}

export async function subscribeMembershipAction(
  prev: MembershipFormState,
  formData: FormData,
): Promise<MembershipFormState> {
  void prev;
  void formData;
  const blocked = stripeCheckoutBlockedReason();
  if (blocked) return { error: blocked };

  const user = await requireMemberUser();
  if (!user.email || !user.emailVerified) {
    return { error: "Verify the email on this account before subscribing." };
  }

  const origin = await requestOrigin();
  let checkoutUrl: string;
  try {
    const result = await createMembershipCheckoutSession({ userId: user.id, origin });
    if ("error" in result) return { error: result.error };
    checkoutUrl = result.url;
  } catch {
    return { error: "Could not start Stripe Checkout." };
  }
  redirect(checkoutUrl);
}

export async function manageMembershipAction(
  prev: MembershipFormState,
  formData: FormData,
): Promise<MembershipFormState> {
  void prev;
  void formData;
  const blocked = stripeCheckoutBlockedReason();
  if (blocked) return { error: blocked };

  const user = await requireMemberUser();
  const origin = await requestOrigin();
  let portalUrl: string;
  try {
    const result = await createMembershipPortalSession({ userId: user.id, origin });
    if ("error" in result) return { error: result.error };
    portalUrl = result.url;
  } catch {
    return { error: "Could not open the Stripe customer portal." };
  }
  redirect(portalUrl);
}
