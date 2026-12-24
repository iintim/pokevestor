"use client";

import { useActionState } from "react";
import {
  addEmailAction,
  forgotPasswordAction,
  loginAction,
  resendCodeAction,
  resetPasswordAction,
  signupAction,
  verifyAction,
  type AuthFormState,
} from "@/app/actions/auth";

function FormError({ state }: { state: AuthFormState }) {
  if (state?.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state?.message) return <p className="form-ok" role="status">{state.message}</p>;
  return null;
}

export function SignupForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        Username
        <input
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={32}
          defaultValue={state?.username}
          disabled={disabled}
        />
      </label>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.email} disabled={disabled} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} disabled={disabled} />
      </label>
      <label>
        Repeat password
        <input
          name="passwordRepeat"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          disabled={disabled}
        />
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
        Username or email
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

export function VerifyForm({ disabled }: { disabled?: boolean }) {
  const [verifyState, verify, verifyPending] = useActionState(verifyAction, undefined);
  const [resendState, resend, resendPending] = useActionState(resendCodeAction, undefined);
  return (
    <div className="account-form-stack">
      <form action={verify} className="account-form">
        <label>
          Verification code
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            disabled={disabled}
          />
        </label>
        <FormError state={verifyState} />
        <button className="btn btn-gold" type="submit" disabled={disabled || verifyPending}>
          {verifyPending ? "Checking..." : "Confirm code"}
        </button>
      </form>
      <form action={resend} className="account-form">
        <FormError state={resendState} />
        <button className="btn btn-ghost" type="submit" disabled={disabled || resendPending}>
          {resendPending ? "Sending..." : "Send a new code"}
        </button>
      </form>
    </div>
  );
}

export function ForgotPasswordForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        Username or email
        <input name="login" autoComplete="username" required defaultValue={state?.login} disabled={disabled} />
      </label>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Sending..." : "Send reset code"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(resetPasswordAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        Username or email
        <input name="login" autoComplete="username" required disabled={disabled} />
      </label>
      <label>
        Reset code
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          disabled={disabled}
        />
      </label>
      <label>
        New password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} disabled={disabled} />
      </label>
      <label>
        Repeat new password
        <input
          name="passwordRepeat"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          disabled={disabled}
        />
      </label>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Saving..." : "Set new password"}
      </button>
    </form>
  );
}

export function AddEmailForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(addEmailAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required disabled={disabled} />
      </label>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Saving..." : "Send verification code"}
      </button>
    </form>
  );
}
