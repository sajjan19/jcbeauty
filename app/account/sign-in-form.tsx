"use client";

import { useActionState, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { signIn, type SignInState } from "./actions";
import styles from "./page.module.css";

gsap.registerPlugin(useGSAP);

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signIn,
    { step: "email" },
  );

  // Going on to the code comes in from the right, going back from the left.
  const steps = useRef<HTMLDivElement>(null);
  const shown = useRef(state.step);
  useGSAP(
    () => {
      if (shown.current === state.step) return;
      shown.current = state.step;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.fromTo(
        steps.current,
        { opacity: 0, x: still ? 0 : state.step === "email" ? -20 : 20 },
        { opacity: 1, x: 0, duration: 0.24, ease: "power3.out", clearProps: "transform,opacity" },
      );
    },
    { dependencies: [state.step] },
  );

  return (
    <div className={styles.signInCard}>
      <div ref={steps} className={styles.signInSteps}>
      {state.step === "email" ? (
        <>
          <h2 className={styles.signInTitle}>Sign in</h2>
          <p className={styles.signInHint}>
            Type your email or mobile number and I&apos;ll send you a code. No
            password needed, and you&apos;ll stay signed in on this device.
          </p>
        </>
      ) : (
        <>
          <h2 className={styles.signInTitle}>
            {state.via === "text" ? "Check your messages" : "Check your email"}
          </h2>
          <p className={styles.signInHint}>
            {state.via === "text" ? (
              <>
                If <strong>{state.email}</strong> is the number I have for you,
                a 6-digit code is on its way by text. It works for 10 minutes.
              </>
            ) : (
              <>
                I&apos;ve sent a 6-digit code to <strong>{state.email}</strong>.
                It works for 10 minutes.
              </>
            )}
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
              <span className="label">Email or mobile number</span>
              <input
                className="input"
                name="email"
                type="text"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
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
              {pending ? "Sending…" : "Send me a code"}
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
                Use a different email or number
              </button>
            </div>
          </>
        )}
      </form>
      </div>
    </div>
  );
}
