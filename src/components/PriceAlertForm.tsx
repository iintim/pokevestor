"use client";

import { useActionState, useState } from "react";
import { savePriceAlertAction, type CollectionFormState } from "@/app/actions/collections";
import { clearPriceAlertAction } from "@/app/actions/collections";
import { MembershipLockNotice } from "@/components/MembershipLockNotice";
import type { CurrencyCode } from "@/lib/types";

export function PriceAlertForm({
  cardId,
  currency,
  currentTarget,
  alertDrop,
  alertSiteLow,
  hasAlert,
  disabled,
  locked = false,
  signedIn = true,
}: {
  cardId: string;
  currency: CurrencyCode;
  currentTarget: number | null;
  alertDrop: boolean;
  alertSiteLow: boolean;
  hasAlert: boolean;
  disabled?: boolean;
  locked?: boolean;
  signedIn?: boolean;
}) {
  const [state, action, pending] = useActionState(savePriceAlertAction, undefined);
  const [lockShown, setLockShown] = useState(false);

  function revealLock() {
    if (locked) setLockShown(true);
  }

  return (
    <div className={`price-alert${locked ? " price-alert--locked" : ""}`}>
      {locked ? (
        <p className="price-alert__lock-label">
          Email price alerts <span>Locked</span>
        </p>
      ) : null}
      <form
        action={locked ? undefined : action}
        className="price-alert__form"
        onSubmit={(event) => {
          if (!locked) return;
          event.preventDefault();
          setLockShown(true);
        }}
        onFocus={revealLock}
      >
        <input type="hidden" name="cardId" value={cardId} />
        <fieldset className="price-alert__types" disabled={disabled}>
          <legend>Email me when</legend>
          <label className="price-alert__check">
            <input
              name="alertTarget"
              type="checkbox"
              defaultChecked={currentTarget != null || !hasAlert}
              onChange={revealLock}
            />
            Price crosses a target
          </label>
          <label className="price-alert__check">
            <input name="alertDrop" type="checkbox" defaultChecked={alertDrop} onChange={revealLock} />
            Price goes down
          </label>
          <label className="price-alert__check">
            <input name="alertSiteLow" type="checkbox" defaultChecked={alertSiteLow} onChange={revealLock} />
            Price hits a new low since this alert was set
          </label>
        </fieldset>
        <label>
          Target ({currency})
          <input
            name="target"
            type="number"
            min={0.01}
            step="0.01"
            defaultValue={currentTarget ?? undefined}
            placeholder="Target price"
            disabled={disabled}
            onChange={revealLock}
          />
        </label>
        <button className="btn btn-ghost" type="submit" disabled={disabled || pending}>
          {pending ? "Saving..." : hasAlert ? "Update alert" : "Set alert"}
        </button>
      </form>
      {hasAlert && !locked ? (
        <form action={clearPriceAlertAction}>
          <input type="hidden" name="cardId" value={cardId} />
          <button className="btn btn-ghost" type="submit">
            Remove alert
          </button>
        </form>
      ) : null}
      <p className="muted price-alert__note">
        An all-time low cannot be computed from the stored daily prices. The new-low alert uses the lowest site price
        recorded since this alert was set.
      </p>
      {lockShown ? <MembershipLockNotice feature="Email price alerts" signedIn={signedIn} /> : null}
      <Status state={state} />
    </div>
  );
}

function Status({ state }: { state: CollectionFormState }) {
  if (state?.error) return <p className="form-error">{state.error}</p>;
  if (state?.message) return <p className="form-ok">{state.message}</p>;
  return null;
}
