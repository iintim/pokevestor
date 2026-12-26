import Link from "next/link";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { ChangeUsernameForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { requireUsableUser } from "@/lib/accounts/session";

export const metadata = { title: "Change username" };

export default async function ChangeUsernamePage() {
  const user = await requireUsableUser("/account/username");
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Change username</h1>
      <p className="muted mt-2">
        Choose a username that is not already taken. It must be 3 to 32 letters, numbers, or underscores.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <ChangeUsernameForm currentUsername={user.username} disabled={!ready} />
      </div>
      <p className="muted mt-4">
        <Link href="/dashboard">Back to dashboard</Link>
      </p>
    </section>
  );
}
