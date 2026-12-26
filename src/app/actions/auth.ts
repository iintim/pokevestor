"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { accountSetupGaps, accountsReady, signupReady } from "@/lib/accounts/config";
import { accountsStorageReady } from "@/lib/accounts/db";
import { clearSession, createSession, getCurrentUser } from "@/lib/accounts/session";
import {
  accountIsUsable,
  authenticate,
  changePasswordWithCode,
  changeUsername,
  createAccount,
  requestPasswordChange,
  requestPasswordReset,
  resetPasswordWithCode,
  resendVerificationCode,
  setAccountEmail,
  verifyEmailCode,
} from "@/lib/accounts/users";
import {
  normalizeUsername,
  validateCode,
  validatePassword,
  validatePasswordMatch,
  validateUsername,
} from "@/lib/accounts/validate";

export type AuthFormState = {
  error?: string;
  message?: string;
  username?: string;
  email?: string;
  login?: string;
  marketingOptIn?: boolean;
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

  const username = String(formData.get("username") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const repeat = String(formData.get("passwordRepeat") ?? "");
  const marketingOptIn = formData.get("marketingOptIn") === "on";
  const matchError = validatePasswordMatch(password, repeat);
  if (matchError) return { error: matchError, username, email, marketingOptIn };

  const result = await createAccount({
    username,
    email,
    password,
    marketingOptIn,
  });
  if ("error" in result) return { error: result.error, username, email, marketingOptIn };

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

export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const login = String(formData.get("login") ?? "");
  const result = await requestPasswordReset(login);
  if ("error" in result) return { error: result.error, login };
  if (result.mailFailed) return { error: result.message, login };
  return { message: result.message, login };
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const password = String(formData.get("password") ?? "");
  const repeat = String(formData.get("passwordRepeat") ?? "");
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  const matchError = validatePasswordMatch(password, repeat);
  if (matchError) return { error: matchError };

  const code = String(formData.get("code") ?? "");
  const codeError = validateCode(code);
  if (codeError) return { error: codeError };

  const result = await resetPasswordWithCode({
    login: String(formData.get("login") ?? ""),
    code,
    password,
  });
  if ("error" in result) return { error: result.error };
  redirect("/login?reset=1");
}

export async function requestPasswordChangeAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  void formData;
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) return { error: "Log in before changing the password." };
  if (!accountIsUsable(user)) return { error: "Verify the email on this account before changing the password." };

  const result = await requestPasswordChange(user.id);
  revalidatePath("/account/password");
  if ("error" in result) return { error: result.error };
  return { message: `A code was sent to ${user.email}. Check your email, then set a new password.` };
}

export async function changePasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) return { error: "Log in before changing the password." };
  if (!accountIsUsable(user)) return { error: "Verify the email on this account before changing the password." };

  const password = String(formData.get("password") ?? "");
  const repeat = String(formData.get("passwordRepeat") ?? "");
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  const matchError = validatePasswordMatch(password, repeat);
  if (matchError) return { error: matchError };

  const code = String(formData.get("code") ?? "");
  const codeError = validateCode(code);
  if (codeError) return { error: codeError };

  const result = await changePasswordWithCode({ userId: user.id, code, password });
  if ("error" in result) return { error: result.error };
  redirect("/dashboard?password=changed");
}

export async function changeUsernameAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const blocked = setupError();
  if (blocked) return { error: blocked };

  const user = await getCurrentUser();
  if (!user) return { error: "Log in before changing the username." };
  if (!accountIsUsable(user)) return { error: "Verify the email on this account before changing the username." };

  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const usernameError = validateUsername(username);
  if (usernameError) return { error: usernameError, username };

  const result = await changeUsername(user.id, username);
  if ("error" in result) return { error: result.error, username };
  revalidatePath("/", "layout");
  redirect("/dashboard?username=changed");
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
