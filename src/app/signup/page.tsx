import Link from "next/link";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { SignupForm } from "@/components/AuthForms";
import { signupReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { redirect } from "next/navigation";

export const metadata = { title: "Sign up" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user && accountIsUsable(user)) redirect("/dashboard");
  if (user) redirect("/verify");
  const ready = signupReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Create a PokeYield account</h1>
      <p className="muted mt-2">
        Enter a username, email, and password, then repeat the password. We email a verification code, and the account
        stays unused until that code is entered. The marketing email tickbox is on unless you turn it off.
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
