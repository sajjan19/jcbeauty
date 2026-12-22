"use server";

import { redirect } from "next/navigation";
import {
  getClientEmail,
  looksLikePhone,
  requestLoginCode,
  signOutClient,
  verifyLoginCode,
} from "@/lib/client-auth";
import {
  removePushSubscription,
  savePushSubscription,
  validSubscription,
} from "@/lib/push";

export type SignInState = {
  step: "email" | "code";
  /** What they typed: an email or a mobile number. */
  email?: string;
  /** How the code went, for the wording on the code step. */
  via?: "email" | "text";
  error?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * One form, two steps: the first submit sends a code to the email, the
 * second checks the code. "Use a different email" goes back to step one.
 */
export async function signIn(
  prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const intent = String(formData.get("intent") ?? "");
  const email = String(formData.get("email") ?? prev.email ?? "").trim();

  if (intent === "restart") return { step: "email" };

  if (intent === "send" || intent === "resend") {
    if (!looksLikePhone(email) && (!EMAIL_RE.test(email) || email.length > 200)) {
      return {
        step: "email",
        email,
        error: "Please enter your email or a 10-digit mobile number.",
      };
    }
    const sent = await requestLoginCode(email);
    if (!sent.ok) {
      return {
        step: intent === "resend" ? "code" : "email",
        email,
        via: prev.via,
        error: sent.error,
      };
    }
    return { step: "code", email, via: sent.via };
  }

  const code = String(formData.get("code") ?? "");
  const result = await verifyLoginCode(email, code);
  if (!result.ok) return { step: "code", email, via: prev.via, error: result.error };

  redirect("/account");
}

export async function signOut() {
  await signOutClient();
  redirect("/account");
}

/* ── Notifications ─────────────────────────────────────────────────── */

/** Saves this phone for notifications, for whoever is signed in. */
export async function savePushSubscriptionAction(sub: unknown): Promise<{ ok: boolean }> {
  const email = await getClientEmail();
  const valid = validSubscription(sub);
  if (!email || !valid) return { ok: false };
  savePushSubscription(email, valid);
  return { ok: true };
}

/** Stops notifications to this phone. */
export async function removePushSubscriptionAction(endpoint: string): Promise<void> {
  const email = await getClientEmail();
  if (!email || typeof endpoint !== "string") return;
  removePushSubscription(email, endpoint);
}
