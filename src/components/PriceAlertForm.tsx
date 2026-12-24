"use client";

import { useActionState } from "react";
import { savePriceAlertAction, type CollectionFormState } from "@/app/actions/collections";
import { clearPriceAlertAction } from "@/app/actions/collections";
import type { CurrencyCode } from "@/lib/types";

export function PriceAlertForm({
  cardId,
  currency,
  currentTarget,
  disabled,
}: {
  cardId: string;
  currency: CurrencyCode;
  currentTarget: number | null;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(savePriceAlertAction, undefined);
  return (
    <div className="price-alert">
      <form action={action} className="price-alert__form">
        <input type="hidden" name="cardId" value={cardId} />
        <label>
          Alert at ({currency})
          <input
            name="target"
            type="number"
            min={0.01}
            step="0.01"
            defaultValue={currentTarget ?? undefined}
            placeholder="Target"
            required
            disabled={disabled}
          />
        </label>
        <button className="btn btn-ghost" type="submit" disabled={disabled || pending}>
          {pending ? "Saving..." : currentTarget != null ? "Update alert" : "Set alert"}
        </button>
      </form>
      {currentTarget != null ? (
        <form action={clearPriceAlertAction}>
          <input type="hidden" name="cardId" value={cardId} />
          <button className="btn btn-ghost" type="submit">
            Clear alert
          </button>
        </form>
      ) : null}
      <Status state={state} />
    </div>
  );
}

function Status({ state }: { state: CollectionFormState }) {
  if (state?.error) return <p className="form-error">{state.error}</p>;
  if (state?.message) return <p className="form-ok">{state.message}</p>;
  return null;
}
