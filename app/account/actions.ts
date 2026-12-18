"use server";

import { redirect } from "next/navigation";
import {
  requestLoginCode,
  signOutClient,
  verifyLoginCode,
} from "@/lib/client-auth";

export type SignInState = {
  step: "email" | "code";
  email?: string;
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
    if (!EMAIL_RE.test(email) || email.length > 200) {
      return { step: "email", email, error: "Please enter a valid email." };
    }
    const sent = await requestLoginCode(email);
    if (!sent.ok) {
      return {
        step: intent === "resend" ? "code" : "email",
        email,
        error: sent.error,
      };
    }
    return { step: "code", email };
  }

  const code = String(formData.get("code") ?? "");
  const result = await verifyLoginCode(email, code);
  if (!result.ok) return { step: "code", email, error: result.error };

  redirect("/account");
}

export async function signOut() {
  await signOutClient();
  redirect("/account");
}
