import type { OpenRequest } from "@/lib/change-requests";
import { formatDateShort, formatTime12 } from "@/lib/time";
import { mergeVisit } from "@/lib/visits";
import { ContactActions } from "./contact-actions";
import { RequestButtons } from "./request-buttons";
import styles from "./site.module.css";

/** Clients asking to move or cancel, at the top of Awaiting confirmation. */
export function ChangeRequests({ requests }: { requests: OpenRequest[] }) {
  if (requests.length === 0) return null;
  return (
    <section className={styles.requests}>
      <h2 className={styles.heading}>Clients asking for a change</h2>
      <p className={styles.intro}>
        Nothing changes until you answer. They&apos;re told either way.
      </p>
      <ul className={styles.list}>
        {requests.map(({ request, visit }) => {
          const b = mergeVisit(visit);
          const at = (date: string, start: number) =>
            `${formatDateShort(date)} at ${formatTime12(start)}`;
          return (
            <li key={request.id} className={styles.request}>
              <div className={styles.rowMain}>
                <span className={styles.rowTitle}>
                  {b.client_name} would like to {request.kind === "move" ? "move" : "cancel"}
                </span>
                <span className={styles.rowSub}>{b.service_name}</span>
                <span>
                  {request.kind === "move" ? (
                    <>
                      <s className={styles.rowSub}>{at(b.date, b.start_minutes)}</s>{" "}
                      {at(request.to_date!, request.to_start!)}
                    </>
                  ) : (
                    at(b.date, b.start_minutes)
                  )}
                </span>
                {request.reason && <span className={styles.rowSub}>“{request.reason}”</span>}
                {request.late === 1 && (
                  <span className={styles.off}>
                    Less than 24 hours&apos; notice, so they were told the deposit
                    is forfeited.
                  </span>
                )}
              </div>
              <RequestButtons id={request.id} kind={request.kind} />
              <ContactActions name={b.client_name} phone={b.phone} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
