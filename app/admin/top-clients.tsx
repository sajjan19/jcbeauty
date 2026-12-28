"use client";

import { useCallback, useState } from "react";
import type { TopClient } from "@/lib/insights";
import { formatDatePlain, formatDateShort, formatTime12 } from "@/lib/time";
import { ContactActions } from "./contact-actions";
import { Dialog } from "./dialog";
import styles from "./insights.module.css";

const money = (n: number) => `$${n.toLocaleString("en-CA")}`;
const visits = (n: number) => `${n} ${n === 1 ? "visit" : "visits"}`;

/** Insights: the five who've paid the most. A tap shows what makes it up. */
export function TopClients({
  clients,
  period,
}: {
  clients: TopClient[];
  /** "December 2026", "All time"… */
  period: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const client = open === null ? undefined : clients[open];

  return (
    <>
      <p className={styles.cardHint}>
        By how much they&apos;ve paid. Tap a name to see why.
      </p>
      <ol className={styles.topList}>
        {clients.map((c, i) => (
          <li key={c.key}>
            <button
              type="button"
              className={styles.topRow}
              onClick={() => setOpen(i)}
              aria-haspopup="dialog"
            >
              <span className={styles.rankName}>{c.name}</span>
              <span className={styles.rankSub}>{visits(c.visits)}</span>
              <span className={styles.rankValue}>{money(c.earned)}</span>
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </li>
        ))}
      </ol>

      {client && open !== null && (
        <Dialog
          title={client.name}
          sub={`Number ${open + 1} of your top clients, ${period === "All time" ? "all time" : period}`}
          onClose={close}
          foot={
            <button type="button" className="btn btn-sm" onClick={close}>
              Done
            </button>
          }
        >
          <Why client={client} above={open > 0 ? clients[open - 1] : undefined} />
        </Dialog>
      )}
    </>
  );
}

function Why({ client, above }: { client: TopClient; above?: TopClient }) {
  const { came, ever, next } = client;
  return (
    <>
      <p className={styles.whyLead}>
        {money(client.earned)} from {visits(client.visits)}
      </p>
      <p className={styles.whySub}>
        {client.share > 0 && `That's ${client.share}% of what you made in this period. `}
        {above &&
          (above.earned === client.earned
            ? `The same amount as ${above.name}.`
            : `${money(above.earned - client.earned)} behind ${above.name}.`)}
      </p>

      <h4 className={styles.whyTitle}>What they came for</h4>
      <ul className={styles.whyList}>
        {came.map((b) => (
          <li key={b.id}>
            <span>
              {b.service}
              <span className={styles.whyNote}>
                {formatDatePlain(b.date)}
                {b.off > 0 && `, after ${money(b.off)} off`}
                {b.tip > 0 && `, with a ${money(b.tip)} tip`}
              </span>
            </span>
            <span className={styles.rankValue}>{money(b.paid)}</span>
          </li>
        ))}
      </ul>

      <h4 className={styles.whyTitle}>Overall</h4>
      <dl className={styles.whyFacts}>
        <div>
          <dt>All time</dt>
          <dd>
            {money(ever.earned)} from {visits(ever.visits)}
          </dd>
        </div>
        <div>
          <dt>First visit</dt>
          <dd>{formatDatePlain(ever.first)}</dd>
        </div>
        {ever.last !== ever.first && (
          <div>
            <dt>Last visit</dt>
            <dd>{formatDatePlain(ever.last)}</dd>
          </div>
        )}
        <div>
          <dt>Next visit</dt>
          <dd>
            {next
              ? `${formatDateShort(next.date)} at ${formatTime12(next.startMinutes)}, ${next.service}`
              : "Nothing booked"}
          </dd>
        </div>
      </dl>

      <ContactActions name={client.name} phone={client.phone} />
    </>
  );
}
