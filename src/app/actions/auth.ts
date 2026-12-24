"use server";

import { redirect } from "next/navigation";
import { accountSetupGaps, accountsReady } from "@/lib/accounts/config";
import { accountsStorageReady } from "@/lib/accounts/db";
import { clearSession, createSession } from "@/lib/accounts/session";
import { authenticate, createAccount } from "@/lib/accounts/users";

export type AuthFormState = {
  error?: string;
  message?: string;
} | undefined;

function setupError(): string | null {
  if (!accountsStorageReady() || !accountsReady()) {
    const missing = accountSetupGaps().map((gap) => gap.name).join(", ");
    return missing
      ? `Accounts are not set up on this host yet. Missing: ${missing}.`
      : "Account storage is not set up on this host yet.";
  }
  return null;
}

function safeNext(raw: FormDataEntryValue | null): string {
  const value = typeof raw === "string" ? raw : "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return "/dashboard";
}

export async function signupAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const result = await createAccount({
    username: String(formData.get("username") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if ("error" in result) return { error: result.error };

  await createSession(result.user.id);
  redirect("/dashboard");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const result = await authenticate(
    String(formData.get("username") ?? ""),
    String(formData.get("password") ?? ""),
  );
  if ("error" in result) return { error: result.error };

  await createSession(result.user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
