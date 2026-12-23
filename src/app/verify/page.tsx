import Link from "next/link";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { VerifyForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getPendingVerify } from "@/lib/accounts/session";

export const metadata = { title: "Verify email" };

export default async function VerifyPage() {
  const pending = await getPendingVerify();
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Enter your verification code</h1>
      <p className="muted mt-2">
        Check the email for this account and enter the 6-digit code. The account stays locked until the code matches.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <VerifyForm defaultLogin={pending ?? undefined} disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Need a new account? <Link href="/signup">Sign up</Link>
      </p>
    </section>
  );
}
