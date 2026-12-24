import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { LoginForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";

export const metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user && accountIsUsable(user)) redirect("/dashboard");
  if (user) redirect("/verify");
  const sp = await searchParams;
  const nextPath = typeof sp.next === "string" ? sp.next : undefined;
  const resetDone = sp.reset === "1";
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Log in</h1>
      <p className="muted mt-2">Use the username or email and the password for your PokeYield account.</p>
      {resetDone ? <p className="form-ok mt-3">Password updated. Log in with the new password.</p> : null}
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <LoginForm nextPath={nextPath} disabled={!ready} />
      </div>
      <p className="muted mt-4">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="muted mt-2">
        Need an account? <Link href="/signup">Sign up</Link>
      </p>
    </section>
  );
}
