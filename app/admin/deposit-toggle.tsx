"use client";

import { useOptimistic, useTransition } from "react";
import { markDeposit } from "./site-actions";
import styles from "./site.module.css";

/** A tick for "the deposit has arrived". Covers the whole visit. */
export function DepositToggle({
  id,
  amount,
  paid,
}: {
  id: number;
  amount: number;
  paid: boolean;
}) {
  const [shown, setShown] = useOptimistic(paid);
  const [, start] = useTransition();

  return (
    <label className={`${styles.deposit} ${shown ? styles.depositPaid : ""}`}>
      <input
        type="checkbox"
        checked={shown}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setShown(next);
            await markDeposit(id, next);
          });
        }}
      />
      ${amount} deposit paid
    </label>
  );
}
