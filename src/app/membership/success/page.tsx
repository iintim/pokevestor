import Link from "next/link";
import { MembershipPanel } from "@/components/MembershipPanel";
import { NfaBanner } from "@/components/NfaBanner";
import { stripeCheckoutBlockedReason, stripeCheckoutReady } from "@/lib/billing/config";
import { syncCheckoutSessionForUser } from "@/lib/billing/checkout";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksV2 } from "@/lib/billing/status";
import { requireUsableUser } from "@/lib/accounts/session";

export const metadata = { title: "Membership started" };

export default async function MembershipSuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUsableUser("/membership/success");
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : "";

  let syncError: string | null = null;
  if (sessionId && stripeCheckoutReady()) {
    const synced = await syncCheckoutSessionForUser(user.id, sessionId);
    if ("error" in synced) syncError = synced.error;
  }

  const membership = await getMembershipForUser(user.id);
  const status = membership?.status ?? "none";
  const complimentary = Boolean(membership?.complimentary);
  const active = membershipUnlocksV2(status, complimentary);

  return (
    <section className="account-page" style={{ maxWidth: "40rem" }}>
      <p className="eyebrow">Membership</p>
      <h1 className="mt-2 text-3xl font-bold">{active ? "Membership is active" : "Checkout finished"}</h1>
      <div className="mt-5">
        <NfaBanner />
      </div>
      <p className="muted mt-4">
        {active
          ? "This account now uses the V2 ranking and can set email alerts on wishlist cards."
          : "Stripe returned you to PokeYield. If the membership is not active yet, wait a moment and refresh, or open the dashboard."}
      </p>
      {syncError ? <p className="form-error mt-3">{syncError}</p> : null}
      <MembershipPanel
        status={status}
        complimentary={complimentary}
        hasCustomer={Boolean(membership?.stripeCustomerId)}
        checkoutBlockedReason={stripeCheckoutBlockedReason()}
        emailVerified={user.emailVerified}
      />
      <p className="mt-5">
        <Link href={active ? "/?formula=v2" : "/dashboard"} className="btn btn-gold">
          {active ? "View V2 picks" : "Back to dashboard"}
        </Link>
      </p>
    </section>
  );
}
