import { upcomingDeposits, type VisitDeposit } from "@/lib/deposits";
import { getProfile } from "@/lib/site-content";
import { formatDateShort, formatTime12, studioNow } from "@/lib/time";
import { DepositToggle } from "./deposit-toggle";
import styles from "./site.module.css";

/** The Deposits tab: who has paid and who hasn't, for what's coming up. */
export function DepositsTab() {
  const all = upcomingDeposits(studioNow().date);
  const due = all.filter((d) => !d.paid);
  const paid = all.filter((d) => d.paid);
  const total = due.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className={styles.tab}>
      <p className={styles.intro}>
        Tick a deposit when the e-transfer arrives at {getProfile().payTo}. You
        can also tick it on the appointment itself.
      </p>
      <List
        title={due.length ? `Not paid yet, $${total} in total` : "Not paid yet"}
        items={due}
        empty="Every upcoming appointment's deposit is paid."
      />
      {paid.length > 0 && <List title="Paid" items={paid} />}
    </div>
  );
}

function List({
  title,
  items,
  empty,
}: {
  title: string;
  items: VisitDeposit[];
  empty?: string;
}) {
  return (
    <section>
      <h2 className={styles.heading}>{title}</h2>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className={styles.list}>
          {items.map(({ visit, amount, paid }) => (
            <li key={visit[0].id} className={styles.row}>
              <span className={styles.rowMain}>
                <span className={styles.rowTitle}>{visit[0].client_name}</span>
                <span className={styles.rowSub}>
                  {formatDateShort(visit[0].date)} at {formatTime12(visit[0].start_minutes)}
                </span>
                <span className={styles.rowSub}>
                  {visit.map((b) => b.service_name).join(" + ")}
                </span>
              </span>
              <DepositToggle id={visit[0].id} amount={amount} paid={paid} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
