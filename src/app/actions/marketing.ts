"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import {
  setMarketingOptInForUser,
  subscribeEmail,
  unsubscribeByToken,
} from "@/lib/marketing/preferences";

export type MarketingFormState = {
  error?: string;
  message?: string;
  email?: string;
} | undefined;

function refreshMarketingViews() {
  revalidatePath("/", "layout");
  revalidatePath("/account/marketing");
}

export async function footerMarketingAction(
  _prev: MarketingFormState,
  formData: FormData,
): Promise<MarketingFormState> {
  const user = await getCurrentUser();
  const optedIn = formData.get("marketingOptIn") === "on";

  if (user && accountIsUsable(user)) {
    await setMarketingOptInForUser(user.id, optedIn);
    refreshMarketingViews();
    return {
      message: optedIn
        ? "Marketing emails are on for this account."
        : "Marketing emails are off for this account.",
    };
  }

  if (!optedIn) {
    return { error: "Tick the box and enter an email to receive these messages." };
  }

  const result = await subscribeEmail(String(formData.get("email") ?? ""));
  if ("error" in result) return { error: result.error, email: String(formData.get("email") ?? "") };
  refreshMarketingViews();
  return {
    message: "That email is now signed up for PokeYield marketing emails. Each email includes an unsubscribe link.",
    email: result.email,
  };
}

export async function saveMarketingPreferencesAction(
  _prev: MarketingFormState,
  formData: FormData,
): Promise<MarketingFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Log in to change marketing preferences." };
  if (!accountIsUsable(user)) return { error: "Verify the email on this account first." };

  const optedIn = formData.get("marketingOptIn") === "on";
  await setMarketingOptInForUser(user.id, optedIn);
  refreshMarketingViews();
  return {
    message: optedIn
      ? "Marketing emails are on. Weekly updates and occasional membership emails can be sent to the verified address on this account."
      : "Marketing emails are off for this account.",
  };
}

export async function unsubscribeAction(
  _prev: MarketingFormState,
  formData: FormData,
): Promise<MarketingFormState> {
  const result = await unsubscribeByToken(String(formData.get("token") ?? ""));
  if ("error" in result) return { error: result.error };
  refreshMarketingViews();
  return { message: "You are unsubscribed from PokeYield marketing emails." };
}
