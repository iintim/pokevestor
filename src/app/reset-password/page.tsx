import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { ResetPasswordForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

export const metadata = { title: "Reset password" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  if (user && accountIsUsable(user)) redirect("/dashboard");
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Set a new password</h1>
      <p className="muted mt-2">Enter the reset code from the verified email, then choose a new password.</p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <ResetPasswordForm disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Need a code? <Link href="/forgot-password">Request a reset</Link>
      </p>
    </section>
  );
}
