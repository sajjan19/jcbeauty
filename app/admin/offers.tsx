import { services } from "@/lib/content";
import { db } from "@/lib/db";
import {
  listPromotions,
  promoServices,
  promoValue,
  type Promotion,
} from "@/lib/promotions";
import { formatDateShort, studioNow } from "@/lib/time";
import { pushClientCount, pushConfigured } from "@/lib/push";
import { OfferActions, OfferForm } from "./offer-form";
import styles from "./offers.module.css";

/** The Offers tab: make an offer, and see the ones running and done. */
export function OffersTab() {
  const today = studioNow().date;
  const all = listPromotions();
  const live = all.filter((p) => p.starts <= today && p.ends >= today);
  const soon = all.filter((p) => p.starts > today);
  const over = all.filter((p) => p.ends < today);

  // How many appointments each offer has been used on (not cancelled).
  const used = new Map(
    (
      db
        .prepare(
          `SELECT promo_id AS id, COUNT(*) AS n, SUM(discount) AS off FROM bookings
           WHERE promo_id IS NOT NULL AND status <> 'cancelled' GROUP BY promo_id`,
        )
        .all() as { id: number; n: number; off: number }[]
    ).map((r) => [r.id, r]),
  );

  const options = services.map((s) => ({
    slug: s.slug,
    name: s.name,
    price: s.price,
    category: s.category,
  }));

  const notifiable = pushConfigured() ? pushClientCount() : 0;

  const list = (title: string, items: Promotion[], state: "live" | "soon" | "over") =>
    items.length > 0 && (
      <section className={styles.listBlock}>
        <h2 className={styles.listTitle}>{title}</h2>
        <ul className={styles.list}>
          {items.map((p) => {
            const u = used.get(p.id);
            return (
              <li key={p.id} className={`${styles.row} ${state === "over" ? styles.rowOver : ""}`}>
                <span className={styles.badge}>{promoValue(p)}</span>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{p.title}</span>
                  <span className={styles.rowSub}>
                    {promoServices(p)} · {formatDateShort(p.starts)} to {formatDateShort(p.ends)}
                  </span>
                  {p.details && <span className={styles.rowDetails}>{p.details}</span>}
                  <span className={styles.rowUsed}>
                    {u
                      ? `Booked ${u.n} ${u.n === 1 ? "time" : "times"}, $${u.off} off in total`
                      : "Not booked yet"}
                    {p.announced_at ? " · Clients notified" : ""}
                  </span>
                </span>
                <OfferActions id={p.id} title={p.title} live={state !== "over"}
                  notifyCount={state !== "over" && !p.announced_at ? notifiable : 0}
                />
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <div className={styles.tab}>
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>New offer</h2>
        <p className={styles.cardIntro}>
          Clients see it when they pick a service to book and on their
          account, and it comes off automatically for appointments between
          the two dates. A client gets the offer or their 6th visit reward,
          whichever is more, never both.
        </p>
        <OfferForm services={options} today={today} />
      </section>

      {list("Running now", live, "live")}
      {list("Coming up", soon, "soon")}
      {list("Finished", over, "over")}
      {all.length === 0 && <p className="muted">No offers yet.</p>}
    </div>
  );
}
