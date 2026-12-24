"use server";

import { redirect } from "next/navigation";
import { accountSetupGaps, accountsReady, signupReady } from "@/lib/accounts/config";
import { accountsStorageReady } from "@/lib/accounts/db";
import { clearSession, createSession, getCurrentUser } from "@/lib/accounts/session";
import {
  accountIsUsable,
  authenticate,
  createAccount,
  resendVerificationCode,
  setAccountEmail,
  verifyEmailCode,
} from "@/lib/accounts/users";
import { validateCode } from "@/lib/accounts/validate";

export type AuthFormState = {
  error?: string;
  message?: string;
} | undefined;

function setupError(): string | null {
  if (!accountsStorageReady() || !accountsReady()) {
    const missing = accountSetupGaps()
      .filter((gap) => gap.name !== "RESEND_API_KEY and EMAIL_FROM")
      .map((gap) => gap.name)
      .join(", ");
    return missing
      ? `Accounts are not set up on this host yet. Missing: ${missing}.`
      : "Account storage is not set up on this host yet.";
  }
  return null;
}

function signupSetupError(): string | null {
  const blocked = setupError();
  if (blocked) return blocked;
  if (!signupReady()) {
    return "Signup cannot send a verification email yet. Missing: RESEND_API_KEY and EMAIL_FROM.";
  }
  return null;
}

function safeNext(raw: FormDataEntryValue | null): string {
  const value = typeof raw === "string" ? raw : "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return "/dashboard";
}

function verifyPath(mailSent: boolean): string {
  return mailSent ? "/verify" : "/verify?mail=failed";
}

export async function signupAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = signupSetupError();
  if (blocked) return { error: blocked };

  const result = await createAccount({
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if ("error" in result) return { error: result.error };

  await createSession(result.user.id);
  redirect(verifyPath(result.mailSent));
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
  if (!accountIsUsable(result.user)) redirect("/verify");
  redirect(safeNext(formData.get("next")));
}

export async function verifyAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) return { error: "Log in or sign up before entering the code." };

  const code = String(formData.get("code") ?? "");
  const codeError = validateCode(code);
  if (codeError) return { error: codeError };

  const result = await verifyEmailCode(user.id, code);
  if ("error" in result) return { error: result.error };

  redirect("/dashboard");
}

export async function resendCodeAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  void formData;
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) return { error: "Log in or sign up before requesting a new code." };

  const result = await resendVerificationCode(user.id);
  if ("error" in result) return { error: result.error };
  return { message: "A new code was sent. Check your email." };
}

export async function addEmailAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/email");
  if (!accountIsUsable(user)) redirect("/verify");

  const result = await setAccountEmail(user.id, String(formData.get("email") ?? ""));
  if ("error" in result) return { error: result.error };
  redirect(verifyPath(result.mailSent));
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
