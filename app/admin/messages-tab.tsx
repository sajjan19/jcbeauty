import { scheduling } from "@/lib/content";
import { emailConfigured } from "@/lib/email";
import { MESSAGES } from "@/lib/message-wording";
import { recentMessages, wordingFor } from "@/lib/messages";
import { formatDateShort, formatTime12 } from "@/lib/time";
import { WordingForm } from "./wording-form";
import styles from "./site.module.css";

/** The Messages tab: the words clients get, and what has gone out. */
export function MessagesTab() {
  const sent = recentMessages(40);

  return (
    <div className={styles.tab}>
      {!emailConfigured() && (
        <div className="notice notice-warn">
          Emails aren&apos;t switched on yet, so clients aren&apos;t getting
          these. Until they are, text or call to confirm. You can still get the
          wording ready.
        </div>
      )}

      <section>
        <h2 className={styles.heading}>What they say</h2>
        <ul className={styles.list}>
          {MESSAGES.map((m) => (
            <li key={m.kind}>
              <WordingForm message={m} current={wordingFor(m.kind)} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={styles.heading}>What&apos;s gone out</h2>
        {sent.length === 0 ? (
          <p className="muted">
            Nothing yet. Each email and phone notification will be listed here.
          </p>
        ) : (
          <ul className={styles.list}>
            {sent.map((m) => (
              <li key={m.id} className={styles.row}>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{m.client_name ?? "Deleted appointment"}</span>
                  <span className={styles.rowSub}>
                    {MESSAGES.find((x) => x.kind === m.kind)?.label ?? m.kind} {m.channel}
                    {m.service_name && `, ${m.service_name}`}
                  </span>
                  <span className={styles.rowSub}>{studioTime(m.sent_at)}</span>
                </span>
                <span className={m.error ? styles.failed : styles.sent}>
                  {m.error ? "Not sent" : "Sent"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** A moment as the date and time in Vancouver. */
function studioTime(ms: number): string {
  const local = new Date(ms + scheduling.utcOffsetMinutes * 60_000);
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  return `${formatDateShort(local.toISOString().slice(0, 10))} at ${formatTime12(minutes)}`;
}
