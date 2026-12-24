import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSetupNotice } from "@/components/AccountSetupNotice";
import { VerifyForm } from "@/components/AuthForms";
import { accountsReady } from "@/lib/accounts/config";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable, lastVerificationMailSent } from "@/lib/accounts/users";

export const metadata = { title: "Verify email" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/verify");
  if (user.emailVerified && accountIsUsable(user)) redirect("/dashboard");
  if (!user.email) redirect("/account/email");

  const sp = await searchParams;
  const mailSent = await lastVerificationMailSent(user.id);
  const mailFailed = sp.mail === "failed" || mailSent === false;
  const ready = accountsReady();

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Enter your verification code</h1>
      <p className="muted mt-2">
        {mailFailed
          ? `The verification email to ${user.email} could not be sent.`
          : `Check ${user.email} for a 6-digit PokeYield code.`}{" "}
        {accountIsUsable(user)
          ? "Member email alerts stay off until this email is verified."
          : "The account cannot be used until the code is entered."}
      </p>
      {mailFailed ? (
        <p className="form-error mt-3">
          The account stays locked until a code is entered. Request a new code after mail sending is working.
        </p>
      ) : (
        <p className="muted mt-3">If the email does not arrive, you can send a new code.</p>
      )}
      <div className="mt-5">
        <AccountSetupNotice />
      </div>
      <div className="panel mt-5 p-5">
        <VerifyForm disabled={!ready} />
      </div>
      <p className="muted mt-4">
        Wrong account? <Link href="/login">Log in</Link>
      </p>
    </section>
  );
}
