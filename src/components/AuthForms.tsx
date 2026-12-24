"use client";

import { useActionState } from "react";
import { loginAction, signupAction, type AuthFormState } from "@/app/actions/auth";

function FormError({ state }: { state: AuthFormState }) {
  if (state?.error) return <p className="form-error">{state.error}</p>;
  if (state?.message) return <p className="form-ok">{state.message}</p>;
  return null;
}

export function SignupForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        Username
        <input name="username" autoComplete="username" required minLength={3} maxLength={32} disabled={disabled} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} disabled={disabled} />
      </label>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

export function LoginForm({ nextPath, disabled }: { nextPath?: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="account-form">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <label>
        Username
        <input name="username" autoComplete="username" required disabled={disabled} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required disabled={disabled} />
      </label>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
