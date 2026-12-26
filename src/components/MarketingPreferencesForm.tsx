"use client";

import { useActionState } from "react";
import { saveMarketingPreferencesAction } from "@/app/actions/marketing";
import { MARKETING_OPT_IN_LABEL } from "@/lib/marketing/site";

export function MarketingPreferencesForm({ optedIn }: { optedIn: boolean }) {
  const [state, action, pending] = useActionState(saveMarketingPreferencesAction, undefined);
  return (
    <form action={action} className="account-form">
      <label className="marketing-check">
        <input type="checkbox" name="marketingOptIn" defaultChecked={optedIn} disabled={pending} />
        <span>{MARKETING_OPT_IN_LABEL}</span>
      </label>
      {state?.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state?.message ? <p className="form-ok" role="status">{state.message}</p> : null}
      <button className="btn btn-gold" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save preferences"}
      </button>
    </form>
  );
}
