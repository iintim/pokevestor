import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { ForgotPasswordForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

export const metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const user = await getCurrentUser();
  if (user && accountIsUsable(user)) redirect("/dashboard");
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Forgot your password?</h1>
      <p className="muted mt-2">
        Enter the username or email for a verified account. We email a reset code to the verified address. If that
        account has no verified email, log in and add one first.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <ForgotPasswordForm disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Have a reset code? <Link href="/reset-password">Set a new password</Link>
      </p>
      <p className="muted mt-2">
        Remembered it? <Link href="/login">Log in</Link>
      </p>
    </section>
  );
}
