import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { LoginForm } from "@/components/AuthForms";
import { accountsStorageReady } from "@/lib/accounts/db";
import { getCurrentUser } from "@/lib/accounts/session";

export const metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const sp = await searchParams;
  const nextPath = typeof sp.next === "string" ? sp.next : undefined;
  const ready = accountsStorageReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Log in</h1>
      <p className="muted mt-2">Use the username and password for your PokeYield account.</p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <LoginForm nextPath={nextPath} disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Need an account? <Link href="/signup">Sign up</Link>
      </p>
    </section>
  );
}
