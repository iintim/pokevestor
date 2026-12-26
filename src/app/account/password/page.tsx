import Link from "next/link";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { ChangePasswordForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { requireUsableUser } from "@/lib/accounts/session";
import { accountNeedsEmail, lastPasswordChangeMailSent } from "@/lib/accounts/users";

export const metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const user = await requireUsableUser("/account/password");
  const ready = accountsReady();
  const needsEmail = accountNeedsEmail(user);
  const mailSent = needsEmail ? null : await lastPasswordChangeMailSent(user.id);
  const codePending = mailSent !== null;

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Change password</h1>
      <p className="muted mt-2">
        Confirm the change with a code emailed to the verified address on this account, then choose a new password.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      {needsEmail ? (
        <div className="empty-state mt-5" role="status">
          <p>
            {user.email
              ? "Verify the email on this account before changing the password."
              : "Add and verify an email on this account before changing the password."}
          </p>
          <p className="mt-2">
            <Link href={user.email ? "/verify" : "/account/email"} className="text-[var(--teal)] underline">
              {user.email ? "Enter the verification code" : "Add an email"}
            </Link>
          </p>
        </div>
      ) : (
        <div className="panel mt-5 p-5">
          <ChangePasswordForm email={user.email ?? ""} codePending={codePending} disabled={!ready} />
        </div>
      )}
      <p className="muted mt-4">
        <Link href="/dashboard">Back to dashboard</Link>
      </p>
    </section>
  );
}
