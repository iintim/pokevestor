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
  hasCustomer,
  checkoutBlockedReason,
  emailVerified,
}: {
  status: MembershipStatus;
  hasCustomer: boolean;
  checkoutBlockedReason: string | null;
  emailVerified: boolean;
}) {
  const [subscribeState, subscribeAction, subscribePending] = useActionState(
    subscribeMembershipAction,
    undefined,
  );
  const [manageState, manageAction, managePending] = useActionState(manageMembershipAction, undefined);
  const canManage = hasCustomer && (status === "active" || status === "past_due" || status === "canceled");
  const canSubscribe = status !== "active";

  return (
    <section className="panel membership-panel mt-6 p-5">
      <div className="section-head">
        <h2>Membership</h2>
        <span className={`chip ${status === "active" ? "chip-gold" : "chip-muted"}`}>
          {membershipStatusLabel(status)}
        </span>
      </div>
      <p className="muted">
        PokeYield membership is {MEMBERSHIP_PRICE_LABEL}. Active members get the V2 ranking. Free accounts keep the V1
        ranking. Price alerts stay available on every logged-in account.
      </p>
      {status === "past_due" ? (
        <p className="form-error mt-3">
          The last membership payment did not go through. Update the card in the billing portal to restore V2.
        </p>
      ) : null}
      {status === "canceled" ? (
        <p className="muted mt-3">This membership is canceled. Subscribe again to unlock V2.</p>
      ) : null}
      {!emailVerified ? (
        <p className="muted mt-3">Verify the email on this account before subscribing.</p>
      ) : null}
      {checkoutBlockedReason && !subscribeState?.error && !manageState?.error ? (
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
