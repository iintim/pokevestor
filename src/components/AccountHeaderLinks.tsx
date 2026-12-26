import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5.5 19.2c.7-3.2 3.3-5 6.5-5s5.8 1.8 6.5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export async function AccountHeaderLinks() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link href="/login" className="site-header__link">
          Log in
        </Link>
        <Link href="/signup" className="site-header__link">
          Sign up
        </Link>
      </>
    );
  }

  const usable = accountIsUsable(user);
  const href = usable ? "/dashboard" : "/verify";
  const label = usable ? "Account" : "Verify email";

  return (
    <>
      <Link href={href} className="site-header__account" aria-label={usable ? "Your account" : "Verify email"}>
        <AccountIcon />
        <span className="site-header__account-label">{label}</span>
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="site-header__link site-header__logout">
          Log out
        </button>
      </form>
    </>
  );
}
