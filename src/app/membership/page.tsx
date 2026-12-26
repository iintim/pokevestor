import { MembershipBenefits } from "@/components/MembershipBenefits";
import { MembershipPanel } from "@/components/MembershipPanel";
import { NfaBanner } from "@/components/NfaBanner";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { stripeCheckoutBlockedReason } from "@/lib/billing/config";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksV2 } from "@/lib/billing/status";

export const metadata = { title: "Membership" };

export default async function MembershipPage() {
  const user = await getCurrentUser();
  const usable = Boolean(user && accountIsUsable(user));
  const membership = usable && user ? await getMembershipForUser(user.id) : null;
  const isMember = membershipUnlocksV2(membership?.status, membership?.complimentary);

  return (
    <div>
      <section className="anim-rise">
        <p className="eyebrow">Membership</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Free and paid membership</h1>
        <p className="muted mt-2 max-w-2xl text-lg">
          A free account keeps a wishlist and a portfolio. Paid membership is £2 a month and adds the V2 ranking and
          email price alerts.
        </p>
        <div className="mt-5">
          <NfaBanner />
        </div>
      </section>

      <MembershipBenefits signedIn={usable} isMember={isMember} subscribeOnPage={usable && !isMember} />

      {usable && user ? (
        <div id="subscribe">
          <MembershipPanel
            status={membership?.status ?? "none"}
            complimentary={Boolean(membership?.complimentary)}
            hasCustomer={Boolean(membership?.stripeCustomerId)}
            checkoutBlockedReason={stripeCheckoutBlockedReason()}
            emailVerified={user.emailVerified}
          />
        </div>
      ) : null}
    </div>
  );
}
