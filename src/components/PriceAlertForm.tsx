"use client";

import { useActionState } from "react";
import { savePriceAlertAction, type CollectionFormState } from "@/app/actions/collections";
import { clearPriceAlertAction } from "@/app/actions/collections";
import type { CurrencyCode } from "@/lib/types";

export function PriceAlertForm({
  cardId,
  currency,
  currentTarget,
  alertDrop,
  alertSiteLow,
  hasAlert,
  disabled,
}: {
  cardId: string;
  currency: CurrencyCode;
  currentTarget: number | null;
  alertDrop: boolean;
  alertSiteLow: boolean;
  hasAlert: boolean;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(savePriceAlertAction, undefined);
  return (
    <div className="price-alert">
      <form action={action} className="price-alert__form">
        <input type="hidden" name="cardId" value={cardId} />
        <fieldset className="price-alert__types" disabled={disabled}>
          <legend>Email me when</legend>
          <label className="price-alert__check">
            <input name="alertTarget" type="checkbox" defaultChecked={currentTarget != null || !hasAlert} />
            Price crosses a target
          </label>
          <label className="price-alert__check">
            <input name="alertDrop" type="checkbox" defaultChecked={alertDrop} />
            Price goes down
          </label>
          <label className="price-alert__check">
            <input name="alertSiteLow" type="checkbox" defaultChecked={alertSiteLow} />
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
          />
        </label>
        <button className="btn btn-ghost" type="submit" disabled={disabled || pending}>
          {pending ? "Saving..." : hasAlert ? "Update alert" : "Set alert"}
        </button>
      </form>
      {hasAlert ? (
        <form action={clearPriceAlertAction}>
          <input type="hidden" name="cardId" value={cardId} />
          <button className="btn btn-ghost" type="submit">
            Clear alert
          </button>
        </form>
      ) : null}
      <p className="muted price-alert__note">
        An all-time low cannot be computed from the stored daily prices. The new-low alert uses the lowest site price
        recorded since this alert was set.
      </p>
      <Status state={state} />
    </div>
  );
}

function Status({ state }: { state: CollectionFormState }) {
  if (state?.error) return <p className="form-error">{state.error}</p>;
  if (state?.message) return <p className="form-ok">{state.message}</p>;
  return null;
}
