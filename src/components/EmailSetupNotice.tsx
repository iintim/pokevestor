import Link from "next/link";
import { accountNeedsEmail, type AccountUser } from "@/lib/accounts/users";

export function EmailSetupNotice({ user }: { user: AccountUser }) {
  if (!accountNeedsEmail(user)) return null;
  return (
    <div className="empty-state email-setup-notice" role="status">
      <p>
        {user.email
          ? "Verify the email on this account. Members need a verified email to receive price alerts."
          : "Add and verify an email on this account. You can keep using the portfolio and wishlist while you do that."}
      </p>
      <p className="mt-2">
        <Link href={user.email ? "/verify" : "/account/email"} className="text-[var(--teal)] underline">
          {user.email ? "Enter the verification code" : "Add an email"}
        </Link>
      </p>
    </div>
  );
}
