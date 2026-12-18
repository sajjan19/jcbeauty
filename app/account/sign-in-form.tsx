"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";
import styles from "./page.module.css";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signIn,
    { step: "email" },
  );

  return (
    <div className={styles.signInCard}>
      {state.step === "email" ? (
        <>
          <h2 className={styles.signInTitle}>Sign in</h2>
          <p className={styles.signInHint}>
            Type your email and I&apos;ll send you a code. No password needed,
            and you&apos;ll stay signed in on this device.
          </p>
        </>
      ) : (
        <>
          <h2 className={styles.signInTitle}>Check your email</h2>
          <p className={styles.signInHint}>
            I&apos;ve sent a 6-digit code to <strong>{state.email}</strong>. It
            works for 10 minutes.
          </p>
        </>
      )}

      {state.error && (
        <div className="notice notice-error" role="alert">
          {state.error}
        </div>
      )}

      <form action={action} className={styles.signInForm}>
        {state.step === "email" ? (
          <>
            <label className="field">
              <span className="label">Email</span>
              <input
                className="input"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                defaultValue={state.email ?? ""}
                required
                autoFocus
              />
            </label>
            <button
              type="submit"
              name="intent"
              value="send"
              className="btn btn-block"
              disabled={pending}
            >
              {pending ? "Sending…" : "Email me a code"}
            </button>
          </>
        ) : (
          <>
            <input type="hidden" name="email" value={state.email ?? ""} />
            <label className="field">
              <span className="label">Code</span>
              <input
                className={`input ${styles.codeInput}`}
                name="code"
                // iPhone offers the code from Mail above the keyboard.
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9 ]*"
                maxLength={7}
                required
                autoFocus
              />
            </label>
            <button
              type="submit"
              name="intent"
              value="verify"
              className="btn btn-block"
              disabled={pending}
            >
              {pending ? "Checking…" : "Sign in"}
            </button>
            <div className={styles.codeLinks}>
              <button
                type="submit"
                name="intent"
                value="resend"
                className={styles.textButton}
                formNoValidate
                disabled={pending}
              >
                Send a new code
              </button>
              <button
                type="submit"
                name="intent"
                value="restart"
                className={styles.textButton}
                formNoValidate
                disabled={pending}
              >
                Use a different email
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
