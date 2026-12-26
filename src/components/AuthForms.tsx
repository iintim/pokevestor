"use client";

import { useActionState } from "react";
import {
  addEmailAction,
  changePasswordAction,
  changeUsernameAction,
  forgotPasswordAction,
  loginAction,
  requestPasswordChangeAction,
  resendCodeAction,
  resetPasswordAction,
  signupAction,
  verifyAction,
  type AuthFormState,
} from "@/app/actions/auth";
import { PasswordField } from "@/components/PasswordField";
import { MARKETING_OPT_IN_LABEL } from "@/lib/marketing/site";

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
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        minLength={8}
        disabled={disabled}
      />
      <PasswordField
        label="Repeat password"
        name="passwordRepeat"
        autoComplete="new-password"
        required
        minLength={8}
        disabled={disabled}
      />
      <label className="marketing-check">
        <input
          type="checkbox"
          name="marketingOptIn"
          defaultChecked={state?.marketingOptIn ?? true}
          disabled={disabled}
        />
        <span>{MARKETING_OPT_IN_LABEL}</span>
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
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        disabled={disabled}
      />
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
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        required
        minLength={8}
        disabled={disabled}
      />
      <PasswordField
        label="Repeat new password"
        name="passwordRepeat"
        autoComplete="new-password"
        required
        minLength={8}
        disabled={disabled}
      />
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Saving..." : "Set new password"}
      </button>
    </form>
  );
}

export function ChangePasswordForm({
  email,
  codePending,
  disabled,
}: {
  email: string;
  codePending: boolean;
  disabled?: boolean;
}) {
  const [requestState, request, requestPending] = useActionState(requestPasswordChangeAction, undefined);
  const [changeState, change, changePending] = useActionState(changePasswordAction, undefined);
  const codeSent = codePending || Boolean(requestState?.message) || Boolean(requestState?.error);

  return (
    <div className="account-form-stack">
      <form action={request} className="account-form">
        <p className="muted">
          {codeSent
            ? `Enter the 6-digit code sent to ${email}, then choose a new password.`
            : `We will email a 6-digit code to ${email}. The password stays the same until that code is entered.`}
        </p>
        <FormError state={requestState} />
        <button
          className={codeSent ? "btn btn-ghost" : "btn btn-gold"}
          type="submit"
          disabled={disabled || requestPending}
        >
          {requestPending ? "Sending..." : codeSent ? "Send a new code" : "Send change code"}
        </button>
      </form>
      <form action={change} className="account-form">
        <label>
          Change code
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
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          disabled={disabled}
        />
        <PasswordField
          label="Repeat new password"
          name="passwordRepeat"
          autoComplete="new-password"
          required
          minLength={8}
          disabled={disabled}
        />
        <FormError state={changeState} />
        <button className="btn btn-gold" type="submit" disabled={disabled || changePending}>
          {changePending ? "Saving..." : "Set new password"}
        </button>
      </form>
    </div>
  );
}

export function ChangeUsernameForm({
  currentUsername,
  disabled,
}: {
  currentUsername: string;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(changeUsernameAction, undefined);
  return (
    <form action={action} className="account-form">
      <label>
        New username
        <input
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={32}
          defaultValue={state?.username ?? currentUsername}
          disabled={disabled}
        />
      </label>
      <p className="muted">Username must be 3 to 32 letters, numbers, or underscores.</p>
      <FormError state={state} />
      <button className="btn btn-gold" type="submit" disabled={disabled || pending}>
        {pending ? "Saving..." : "Save username"}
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
