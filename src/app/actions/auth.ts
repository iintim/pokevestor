"use server";

import { redirect } from "next/navigation";
import { accountSetupGaps, accountsReady } from "@/lib/accounts/config";
import { accountsStorageReady } from "@/lib/accounts/db";
import {
  clearPendingVerify,
  clearSession,
  createSession,
  setPendingVerify,
} from "@/lib/accounts/session";
import { authenticate, createAccount, resendVerificationCode, verifyEmailCode } from "@/lib/accounts/users";
import { validateCode } from "@/lib/accounts/validate";

export type AuthFormState = {
  error?: string;
  message?: string;
} | undefined;

function setupError(): string | null {
  if (!accountsStorageReady()) {
    return "Account storage is not set up on this host yet.";
  }
  if (!accountsReady()) {
    const missing = accountSetupGaps().map((gap) => gap.name).join(", ");
    return missing
      ? `Accounts cannot send a verification email yet. Missing: ${missing}.`
      : "Accounts are not ready yet.";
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
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if ("error" in result) return { error: result.error };

  await setPendingVerify(result.user.username);
  redirect("/verify");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!accountsStorageReady()) {
    return { error: "Account storage is not set up on this host yet." };
  }

  const result = await authenticate(
    String(formData.get("login") ?? ""),
    String(formData.get("password") ?? ""),
  );
  if ("error" in result) {
    if (result.needsVerification && result.username) {
      await setPendingVerify(result.username);
      redirect("/verify");
    }
    return { error: result.error };
  }

  await createSession(result.user.id);
  redirect(safeNext(formData.get("next")));
}

export async function verifyAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const login = String(formData.get("login") ?? "");
  const code = String(formData.get("code") ?? "");
  const codeError = validateCode(code);
  if (codeError) return { error: codeError };

  const result = await verifyEmailCode(login, code);
  if ("error" in result) return { error: result.error };

  await clearPendingVerify();
  await createSession(result.user.id);
  redirect("/dashboard");
}

export async function resendCodeAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const login = String(formData.get("login") ?? "");
  const result = await resendVerificationCode(login);
  if ("error" in result) return { error: result.error };
  await setPendingVerify(login);
  return { message: "A new code was sent. Check your email." };
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
