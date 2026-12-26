import Link from "next/link";
import { MarketingPreferencesForm } from "@/components/MarketingPreferencesForm";
import { NfaBanner } from "@/components/NfaBanner";
import { requireUsableUser } from "@/lib/accounts/session";
import { getMarketingOptInForUser } from "@/lib/marketing/preferences";

export const metadata = { title: "Marketing preferences" };

export default async function MarketingPreferencesPage() {
  const user = await requireUsableUser("/account/marketing");
  const optedIn = await getMarketingOptInForUser(user.id);

  return (
    <section className="account-page">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Marketing preferences</h1>
      <p className="muted mt-2">
        Weekly emails cover price updates, news, the strongest cards to invest in, and top performers for the week and
        the month. Occasional emails describe paid membership and compare the free and paid plans. These emails go only
        to people who have opted in, and only after the account email is verified.
      </p>
      <div className="mt-5">
        <NfaBanner />
      </div>
      {!user.emailVerified ? (
        <div className="empty-state mt-5">
          <p>Verify an email before this account can receive marketing emails.</p>
          <p className="mt-2">
            <Link href={user.email ? "/verify" : "/account/email"} className="text-[var(--teal)] underline">
              {user.email ? "Enter the verification code" : "Add an email"}
            </Link>
          </p>
        </div>
      ) : null}
      <div className="panel mt-5 p-5">
        <MarketingPreferencesForm optedIn={optedIn} />
      </div>
      <p className="muted mt-4">
        <Link href="/dashboard">Back to dashboard</Link>
      </p>
    </section>
  );
}
