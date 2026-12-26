"use client";

import { useActionState } from "react";
import { unsubscribeAction } from "@/app/actions/marketing";

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(unsubscribeAction, undefined);
  if (state?.message) return <p className="form-ok" role="status">{state.message}</p>;
  return (
    <form action={action} className="account-form">
      <input type="hidden" name="token" value={token} />
      {state?.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <button className="btn btn-gold" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Unsubscribe"}
      </button>
    </form>
  );
}
