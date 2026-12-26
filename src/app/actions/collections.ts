"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { maxPriceToUsd } from "@/lib/budget";
import { getActiveCurrency } from "@/lib/currency";
import { removePriceAlert, upsertPriceAlert } from "@/lib/accounts/alerts";
import {
  addWishlistItem,
  removePortfolioItem,
  removeWishlistItem,
  upsertPortfolioItem,
} from "@/lib/accounts/collections";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksAlerts } from "@/lib/billing/status";

export type CollectionFormState = { error?: string; message?: string } | undefined;

async function requireSignedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (!accountIsUsable(user)) redirect("/verify");
  return user;
}

function refreshAccountPages() {
  revalidatePath("/dashboard");
  revalidatePath("/portfolio");
  revalidatePath("/wishlist");
  revalidatePath("/account/alerts");
}

export async function addPortfolioAction(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const user = await requireSignedIn();
  const cardId = String(formData.get("cardId") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);
  const paidRaw = String(formData.get("paid") ?? "").trim();
  const currency = await getActiveCurrency();
  let paidUsd: number | null = null;
  if (paidRaw) {
    const paidDisplay = Number(paidRaw);
    if (!Number.isFinite(paidDisplay) || paidDisplay < 0) {
      return { error: "Enter a valid amount paid." };
    }
    paidUsd = maxPriceToUsd(paidDisplay, currency);
  }

  const result = await upsertPortfolioItem({
    userId: user.id,
    cardId,
    quantity,
    paidUsd,
  });
  if (result.error) return { error: result.error };
  refreshAccountPages();
  return { message: "Saved to your portfolio." };
}

export async function addPortfolioFormAction(formData: FormData): Promise<void> {
  await addPortfolioAction(undefined, formData);
}

export async function addWishlistFormAction(formData: FormData): Promise<void> {
  await addWishlistAction(undefined, formData);
}

export async function removePortfolioAction(formData: FormData): Promise<void> {
  const user = await requireSignedIn();
  await removePortfolioItem(user.id, String(formData.get("cardId") ?? ""));
  refreshAccountPages();
}

export async function addWishlistAction(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const user = await requireSignedIn();
  const result = await addWishlistItem(user.id, String(formData.get("cardId") ?? ""));
  if (result.error) return { error: result.error };
  refreshAccountPages();
  return { message: "Saved to your wishlist." };
}

export async function removeWishlistAction(formData: FormData): Promise<void> {
  const user = await requireSignedIn();
  const cardId = String(formData.get("cardId") ?? "");
  await removeWishlistItem(user.id, cardId);
  await removePriceAlert(user.id, cardId);
  refreshAccountPages();
}

export async function savePriceAlertAction(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const user = await requireSignedIn();
  const membership = await getMembershipForUser(user.id);
  if (!membershipUnlocksAlerts(membership?.status, membership?.complimentary)) {
    return { error: "Price alerts are for members. Free accounts can keep a wishlist and portfolio." };
  }
  if (!user.emailVerified || !user.email) {
    return { error: "Add and verify an email before setting a price alert." };
  }
  const cardId = String(formData.get("cardId") ?? "");
  const alertTarget = formData.get("alertTarget") === "on";
  const alertDrop = formData.get("alertDrop") === "on";
  const alertSiteLow = formData.get("alertSiteLow") === "on";
  if (!alertTarget && !alertDrop && !alertSiteLow) {
    return { error: "Choose at least one alert type." };
  }

  let targetUsd: number | null = null;
  if (alertTarget) {
    const targetRaw = String(formData.get("target") ?? "").trim();
    const targetDisplay = Number(targetRaw);
    if (!Number.isFinite(targetDisplay) || targetDisplay <= 0) {
      return { error: "Enter a target price greater than zero." };
    }
    const currency = await getActiveCurrency();
    targetUsd = maxPriceToUsd(targetDisplay, currency);
    if (targetUsd == null) return { error: "Enter a target price greater than zero." };
  }

  const result = await upsertPriceAlert({
    userId: user.id,
    cardId,
    targetUsd,
    alertTarget,
    alertDrop,
    alertSiteLow,
  });
  if (result.error) return { error: result.error };
  refreshAccountPages();
  return { message: "Price alert saved. Members get an email when a chosen alert fires." };
}

export async function clearPriceAlertAction(formData: FormData): Promise<void> {
  const user = await requireSignedIn();
  const membership = await getMembershipForUser(user.id);
  if (!membershipUnlocksAlerts(membership?.status, membership?.complimentary)) {
    return;
  }
  await removePriceAlert(user.id, String(formData.get("cardId") ?? ""));
  refreshAccountPages();
}
