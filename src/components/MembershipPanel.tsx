"use client";

import { useActionState } from "react";
import {
  manageMembershipAction,
  subscribeMembershipAction,
  type MembershipFormState,
} from "@/app/actions/membership";
import { MEMBERSHIP_PRICE_LABEL } from "@/lib/billing/config";
import { membershipStatusLabel, type MembershipStatus } from "@/lib/billing/status";

function FormError({ state }: { state: MembershipFormState }) {
  if (!state?.error) return null;
  return (
    <p className="form-error" role="alert">
      {state.error}
    </p>
  );
}

export function MembershipPanel({
  status,
  complimentary = false,
  hasCustomer,
  checkoutBlockedReason,
  emailVerified,
}: {
  status: MembershipStatus;
  complimentary?: boolean;
  hasCustomer: boolean;
  checkoutBlockedReason: string | null;
  emailVerified: boolean;
}) {
  const [subscribeState, subscribeAction, subscribePending] = useActionState(
    subscribeMembershipAction,
    undefined,
  );
  const [manageState, manageAction, managePending] = useActionState(manageMembershipAction, undefined);
  const member = complimentary || status === "active";
  const canManage =
    !complimentary && hasCustomer && (status === "active" || status === "past_due" || status === "canceled");
  const canSubscribe = !member;

  return (
    <section className="panel membership-panel mt-6 p-5">
      <div className="section-head">
        <h2>Membership</h2>
        <span className={`chip ${member ? "chip-gold" : "chip-muted"}`}>
          {membershipStatusLabel(status, complimentary)}
        </span>
      </div>
      <p className="muted">
        PokeYield membership is {MEMBERSHIP_PRICE_LABEL}. Members get the V2 ranking and email alerts for tracked
        wishlist cards. Free accounts keep V1, plus a wishlist and a portfolio.
      </p>
      {complimentary ? (
        <p className="muted mt-3">
          This account has a permanent complimentary membership. V2 and email alerts stay unlocked with no payment and no
          end date.
        </p>
      ) : null}
      {!complimentary && status === "past_due" ? (
        <p className="form-error mt-3">
          The last membership payment did not go through. Update the card in the billing portal to restore V2.
        </p>
      ) : null}
      {!complimentary && status === "canceled" ? (
        <p className="muted mt-3">This membership is canceled. Subscribe again to unlock V2.</p>
      ) : null}
      {!complimentary && !emailVerified ? (
        <p className="muted mt-3">Verify the email on this account before subscribing.</p>
      ) : null}
      {!complimentary && canSubscribe && checkoutBlockedReason && !subscribeState?.error && !manageState?.error ? (
        <p className="form-error mt-3">{checkoutBlockedReason}</p>
      ) : null}

      <div className="account-actions__row mt-4">
        {canSubscribe ? (
          <form action={subscribeAction}>
            <button className="btn btn-gold" type="submit" disabled={!emailVerified || subscribePending}>
              {subscribePending ? "Opening checkout..." : "Subscribe"}
            </button>
          </form>
        ) : null}
        {canManage ? (
          <form action={manageAction}>
            <button className="btn btn-ghost" type="submit" disabled={managePending}>
              {managePending ? "Opening portal..." : "Manage or cancel"}
            </button>
          </form>
        ) : null}
      </div>
      <div className="mt-3">
        <FormError state={subscribeState} />
        <FormError state={manageState} />
      </div>
    </section>
  );
}
