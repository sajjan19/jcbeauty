"use client";

import { useEffect } from "react";

/** Fired when someone signs in or out, so the sidebar's name keeps up. */
export const CLIENT_CHANGED = "jc:client-changed";

/** On the account page; `account` changes when they sign in or out. */
export function ClientNavRefresh({ account }: { account: string }) {
  useEffect(() => {
    window.dispatchEvent(new Event(CLIENT_CHANGED));
  }, [account]);
  return null;
}
