import Link from "next/link";
import {
  FOLLOW_UP_DAYS,
  getInsights,
  resolveRange,
  shortDate,
  type RangePreset,
} from "@/lib/insights";
import { dueFor } from "@/lib/paid";
import { formatTime12 } from "@/lib/time";
import { GrowBars } from "./grow-bars";
import { PaidButton } from "./paid";
import { RangeSelect } from "./range-select";
import { TopClients } from "./top-clients";
import styles from "./insights.module.css";

const PRESETS: { preset: RangePreset; label: string }[] = [
  { preset: "this-month", label: "This month" },
  { preset: "last-month", label: "Last month" },
  { preset: "this-year", label: "This year" },
  { preset: "last-year", label: "Last year" },
  { preset: "all", label: "All time" },
];

const money = (n: number) => `$${n.toLocaleString("en-CA")}`;

const STATE_LABEL = {
  done: "Done",
  booked: "Booked",
  waiting: "Awaiting",
  missed: "Never confirmed",
} as const;

/**
 * The Insights tab: what she's made and how busy she's been, for this
 * month, a whole year or any dates she picks.
 */
export function InsightsTab({
  preset,
  from,
  to,
}: {
  preset?: string;
  from?: string;
  to?: string;
}) {
  const data = getInsights(resolveRange(preset, from, to));
  const { range } = data;
  const topService = Math.max(1, ...data.services.map((s) => s.earned));

  return (
    <GrowBars range={`${range.from} ${range.to}`}>
    <div className={styles.wrap}>
      {/* ── Which dates ── */}
      <div className={styles.rangeBar}>
        <RangeSelect
          value={range.preset}
          options={PRESETS}
          className={styles.rangeSelect}
        />
        <nav className={styles.presets} aria-label="Time period">
          {PRESETS.map((p) => (
            <Link
              key={p.preset}
              href={`/admin?tab=insights&range=${p.preset}`}
              className={`${styles.preset} ${range.preset === p.preset ? styles.presetActive : ""}`}
              aria-current={range.preset === p.preset ? "page" : undefined}
            >
              {p.label}
            </Link>
          ))}
        </nav>

        <form className={styles.custom} action="/admin" method="get">
          <input type="hidden" name="tab" value="insights" />
          <input type="hidden" name="range" value="custom" />
          <label className={styles.dateField}>
            <span>From</span>
            <input type="date" name="from" defaultValue={range.from} required />
          </label>
          <label className={styles.dateField}>
            <span>To</span>
            <input type="date" name="to" defaultValue={range.to} required />
          </label>
          <button type="submit" className="btn btn-outline btn-sm">
            Show
          </button>
        </form>
      </div>

      <h2 className={styles.rangeTitle}>
        {range.label}
        {range.preset !== "custom" && range.preset !== "all" && (
          <span className={styles.rangeDates}>
            {shortDate(range.from)} to {shortDate(range.to)}
          </span>
        )}
      </h2>

      {/* ── The headline ── */}
      <section className={styles.hero}>
        <div className={styles.heroMain}>
          <span className={styles.heroLabel}>Made</span>
          <span className={styles.heroValue}>{money(data.earned)}</span>
          <span className={styles.heroSub}>
            from {data.done} {data.done === 1 ? "appointment" : "appointments"} done
          </span>
          {data.previous && <Change now={data.earned} before={data.previous.earned} label={data.previous.label} />}
        </div>
        <div className={styles.heroSide}>
          <div>
            <span className={styles.heroLabel}>Still to come</span>
            <span className={styles.sideValue}>{money(data.booked)}</span>
            <span className={styles.heroSub}>{data.bookedCount} confirmed</span>
          </div>
          <div>
            <span className={styles.heroLabel}>Awaiting you</span>
            <span className={styles.sideValue}>{money(data.waiting)}</span>
            <span className={styles.heroSub}>
              {data.waitingCount} {data.waitingCount === 1 ? "request" : "requests"}
            </span>
          </div>
        </div>
      </section>

      <div className={styles.twoUp}>
        {/* ── Due for a rebook ── */}
        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Due for a rebook</h3>
          <p className={styles.cardHint}>
            Clients who haven&apos;t been in for {Math.round(FOLLOW_UP_DAYS / 7)}+ weeks and
            have nothing booked. Regulars first. Text opens your message, ready to
            send. <Link href="/admin?tab=messages">Change the words</Link>
          </p>
          {data.followUps.length === 0 ? (
            <p className={styles.empty}>Everyone&apos;s been in recently or has something booked.</p>
          ) : (
            <ul className={styles.clientList}>
              {data.followUps.map((f) => (
                <li key={f.name + f.lastDate} className={styles.followRow}>
                  <span className={styles.followMain}>
                    <span className={styles.rankName}>{f.name}</span>
                    <span className={styles.rankSub}>
                      {f.lastService} · {Math.round(f.daysSince / 7)} weeks ago · {f.visits}{" "}
                      {f.visits === 1 ? "visit" : "visits"}
                    </span>
                  </span>
                  {f.phone && (
                    // "?&body=" is the form both iPhone and Android understand.
                    <a
                      className={styles.textLink}
                      href={`sms:${f.phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(f.message)}`}
                      aria-label={`Text ${f.name}`}
                    >
                      Text
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Clients ── */}
        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Top clients</h3>
          {data.topClients.length === 0 ? (
            <p className={styles.empty}>No appointments done in this period yet.</p>
          ) : (
            <TopClients clients={data.topClients} period={range.label} />
          )}
        </section>
      </div>

      {/* ── By month, for a longer stretch ── */}
      {data.periodUnit === "month" && data.periods.some((p) => p.appointments > 0) && (
        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Month by month</h3>
          <table className={styles.table}>
            <thead>
              <tr><th>Month</th><th>Appts</th><th>Made</th><th>To come</th></tr>
            </thead>
            <tbody>
              {data.periods
                .filter((p) => p.appointments > 0)
                .reverse()
                .map((p) => (
                  <tr key={p.key}>
                    <td>{p.label}</td>
                    <td>{p.appointments}</td>
                    <td>{money(p.earned)}</td>
                    <td className={styles.muted}>{p.booked ? money(p.booked) : ""}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      )}

      <dl className={styles.stats}>
        <div>
          <dt>Clients seen</dt>
          <dd>{data.clients}</dd>
        </div>
        <div>
          <dt>New clients</dt>
          <dd>
            {data.newClientList.length > 0 ? (
              <a href="#new-clients" className={styles.statLink}>
                {data.newClientList.length}
              </a>
            ) : (
              0
            )}
          </dd>
        </div>
        <div>
          <dt>Came back</dt>
          <dd>
            {data.clients ? `${Math.round((data.returningClients / data.clients) * 100)}%` : "–"}
            {data.clients > 0 && (
              <span className={styles.statNote}> {data.returningClients} of {data.clients}</span>
            )}
          </dd>
        </div>
        <div><dt>Average visit</dt><dd>{money(data.average)}</dd></div>
        <div><dt>Hours worked</dt><dd>{data.hours}</dd></div>
        <div><dt>Tips</dt><dd>{money(data.tips)}</dd></div>
        <div><dt>Discounts given</dt><dd>{money(data.discounts)}</dd></div>
        <div>
          <dt>Cancelled</dt>
          <dd>
            {data.cancelledCount}
            {data.cancelledCount > 0 && (
              <span className={styles.statNote}> ({money(data.cancelledValue)})</span>
            )}
          </dd>
        </div>
      </dl>

      <div className={styles.twoUp}>
        {/* ── Services ── */}
        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Services</h3>
          {data.services.length === 0 ? (
            <p className={styles.empty}>No appointments done in this period yet.</p>
          ) : (
            <ul className={styles.rankList}>
              {data.services.map((s) => (
                <li key={s.name}>
                  <div className={styles.rankRow}>
                    <span className={styles.rankName}>{s.name}</span>
                    <span className={styles.rankValue}>{money(s.earned)}</span>
                  </div>
                  <div className={styles.rankTrack}>
                    <span data-line style={{ width: `${(s.earned / topService) * 100}%` }} />
                  </div>
                  <span className={styles.rankSub}>
                    {s.appointments} {s.appointments === 1 ? "appointment" : "appointments"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Busiest days ── */}
        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Busiest days</h3>
          {data.weekdays.every((w) => w.appointments === 0) ? (
            <p className={styles.empty}>No appointments in this period.</p>
          ) : (
            <ul className={styles.rankList}>
              {data.weekdays.map((w) => {
                const most = Math.max(1, ...data.weekdays.map((x) => x.appointments));
                return (
                  <li key={w.day} className={styles.dayRow}>
                    <span className={styles.dayName}>{w.day}</span>
                    <div className={styles.rankTrack}>
                      <span data-line style={{ width: `${(w.appointments / most) * 100}%` }} />
                    </div>
                    <span className={styles.rankSub}>
                      {w.appointments} · {money(w.earned)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* ── New clients ── */}
      <section className={styles.card} id="new-clients">
        <h3 className={styles.cardTitle}>
          New clients <span className={styles.count}>{data.newClientList.length}</span>
        </h3>
        <p className={styles.cardHint}>
          People whose first appointment with you falls in this period,
          including first visits still to come.
        </p>
        {data.newClientList.length === 0 ? (
          <p className={styles.empty}>No new clients in this period.</p>
        ) : (
          <ul className={styles.clientList}>
            {data.newClientList.map((c) => (
              <li key={c.name + c.firstDate} className={styles.followRow}>
                <span className={styles.followMain}>
                  <span className={styles.rankName}>{c.name}</span>
                  <span className={styles.rankSub}>
                    First: {c.firstService}, {shortDate(c.firstDate).replace(/, \d{4}$/, "")}
                    {" · "}
                    {c.visits === 0
                      ? "not in yet"
                      : c.visits === 1
                        ? c.booked ? "1 visit, booked again" : "1 visit, not rebooked"
                        : `${c.visits} visits`}
                  </span>
                </span>
                {c.phone && (
                  <a className={styles.textLink} href={`sms:${c.phone.replace(/[^\d+]/g, "")}`}>
                    Text
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Which ones ── */}
      <section className={styles.card}>
        <h3 className={styles.cardTitle}>
          Appointments <span className={styles.count}>{data.appointments.length}</span>
        </h3>
        {data.done > 0 && (
          <p className={styles.cardHint}>
            Did they tip, or did you take some off? Tap the price and enter what they paid.
          </p>
        )}
        {data.appointments.length === 0 ? (
          <p className={styles.empty}>No appointments in this period.</p>
        ) : (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr><th>Date</th><th>Client</th><th>Service</th><th>Price</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.appointments.map((b) => (
                  <tr key={b.id}>
                    <td className={styles.nowrap}>
                      {shortDate(b.date).replace(/, \d{4}$/, "")}
                      <span className={styles.muted}> {formatTime12(b.start_minutes)}</span>
                    </td>
                    <td>{b.client_name}</td>
                    <td>{b.service_name}</td>
                    <td className={styles.nowrap}>
                      {b.state === "done" ? <PaidButton booking={b} /> : money(dueFor(b))}
                      {b.discount > 0 && <span className={styles.muted}> (reward)</span>}
                    </td>
                    <td>
                      <span className={`${styles.state} ${styles[`state_${b.state}`]}`}>
                        {STATE_LABEL[b.state]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className={styles.footnote}>
        Made counts confirmed appointments that have already happened, after
        discounts and with any tips you&apos;ve entered. Anything not booked through
        the site or the calendar here isn&apos;t included.
      </p>
    </div>
    </GrowBars>
  );
}

/** "▲ 18% vs November", or the same downward. */
function Change({ now, before, label }: { now: number; before: number; label: string }) {
  if (before === 0) {
    return now > 0 ? (
      <span className={styles.change}>Nothing made in {label}</span>
    ) : null;
  }
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={`${styles.change} ${up ? styles.changeUp : styles.changeDown}`}>
      {up ? "▲" : "▼"} {Math.abs(pct)}% vs {label} ({money(before)})
    </span>
  );
}
