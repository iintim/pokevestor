import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { AddEmailForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { requireUsableUser } from "@/lib/accounts/session";

export const metadata = { title: "Add email" };

export default async function AccountEmailPage() {
  const user = await requireUsableUser("/account/email");
  if (user.emailVerified) redirect("/dashboard");
  if (user.email) redirect("/verify");
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Add an email</h1>
      <p className="muted mt-2">
        This account was created before email signup. Add an address and confirm the code we send. You can keep using
        the portfolio and wishlist while you do that.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <AddEmailForm disabled={!ready} />
      </div>
      <p className="muted mt-4">
        <Link href="/dashboard">Back to dashboard</Link>
      </p>
    </section>
  );
}
