import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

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

  return (
    <>
      {accountIsUsable(user) ? (
        <Link href="/dashboard" className="site-header__link">
          Dashboard
        </Link>
      ) : (
        <Link href="/verify" className="site-header__link">
          Verify email
        </Link>
      )}
      <form action={logoutAction}>
        <button type="submit" className="site-header__link site-header__logout">
          Log out
        </button>
      </form>
    </>
  );
}
