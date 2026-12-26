"use client";

import { useState, useTransition } from "react";
import { footerMarketingAction, type MarketingFormState } from "@/app/actions/marketing";
import { MARKETING_OPT_IN_LABEL } from "@/lib/marketing/site";

export function MarketingOptIn({
  signedIn,
  optedIn,
}: {
  signedIn: boolean;
  optedIn: boolean;
}) {
  const [checked, setChecked] = useState(signedIn ? optedIn : false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<MarketingFormState>();
  const [pending, startTransition] = useTransition();

  function saveLoggedIn(next: boolean) {
    setChecked(next);
    const formData = new FormData();
    if (next) formData.set("marketingOptIn", "on");
    startTransition(async () => {
      const result = await footerMarketingAction(undefined, formData);
      setState(result);
      if (result?.error) setChecked(!next);
    });
  }

  function saveGuest() {
    const formData = new FormData();
    formData.set("marketingOptIn", "on");
    formData.set("email", email);
    startTransition(async () => {
      const result = await footerMarketingAction(undefined, formData);
      setState(result);
      if (result?.message) setChecked(true);
    });
  }

  return (
    <div className="marketing-optin">
      <label className="marketing-check">
        <input
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(event) => {
            const next = event.target.checked;
            if (signedIn) saveLoggedIn(next);
            else setChecked(next);
          }}
        />
        <span>{MARKETING_OPT_IN_LABEL}</span>
      </label>
      {!signedIn && checked ? (
        <div className="marketing-optin__email">
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              disabled={pending}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <button className="btn btn-gold" type="button" disabled={pending} onClick={saveGuest}>
            {pending ? "Saving..." : "Sign up for emails"}
          </button>
        </div>
      ) : null}
      <FormNote state={state} />
    </div>
  );
}

function FormNote({ state }: { state: MarketingFormState }) {
  if (state?.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state?.message) return <p className="form-ok" role="status">{state.message}</p>;
  return null;
}
