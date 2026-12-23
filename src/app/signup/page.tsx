import Link from "next/link";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { SignupForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Sign up" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Create a PokeYield account</h1>
      <p className="muted mt-2">
        Pick a username and password. We email a verification code before the account can be used.
      </p>
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <SignupForm disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </section>
  );
}
