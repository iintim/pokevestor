"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { maxPriceToUsd } from "@/lib/budget";
import { getActiveCurrency } from "@/lib/currency";
import {
  addWishlistItem,
  removePortfolioItem,
  removeWishlistItem,
  upsertPortfolioItem,
} from "@/lib/accounts/collections";
import { getCurrentUser } from "@/lib/accounts/session";

export type CollectionFormState = { error?: string; message?: string } | undefined;

async function requireSignedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  return user;
}

function refreshAccountPages() {
  revalidatePath("/dashboard");
  revalidatePath("/portfolio");
  revalidatePath("/wishlist");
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
  await removeWishlistItem(user.id, String(formData.get("cardId") ?? ""));
  refreshAccountPages();
}
