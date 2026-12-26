import Link from "next/link";
import type { Booking } from "@/lib/bookings";
import { openRequestFor } from "@/lib/change-requests";
import { CategoryIcon } from "@/components/motifs";
import { careGuideFor, deposit, phoneHref } from "@/lib/content";
import { getBusiness } from "@/lib/site-content";
import { formatDateShort, formatTime12, nowInSeconds } from "@/lib/time";
import { mergeVisit } from "@/lib/visits";
import { monthDay, TimeRange, weekday } from "./bits";
import { CareGroups, type CareGroup } from "./care-groups";
import { Countdown } from "./countdown";
import dash from "./dashboard.module.css";
import { VisitStatus } from "./visit-status";
import { WithdrawButton } from "./withdraw-button";
import styles from "./page.module.css";

/** Their next appointment: when, what's owed, and what they can do about it. */
export function NextVisit({ visit }: { visit: Booking[] }) {
  const b = mergeVisit(visit);
  const { phone, email } = getBusiness();
  const paid = visit.every((v) => v.deposit_paid_at !== null);
  const pending = visit.some((v) => v.status === "pending");
  const amount = deposit.amount * visit.length;
  // A text opens ready to send, already saying which appointment.
  const about = encodeURIComponent(
    `Hi Japman, it's ${b.client_name}. About my appointment on ${formatDateShort(b.date)} at ${formatTime12(b.start_minutes)}: `,
  );
  const tel = phoneHref(phone)?.replace("tel:", "");
  const message = tel ? `sms:${tel}?&body=${about}` : `mailto:${email}?body=${about}`;

  return (
    <article className={dash.lead} aria-label="Next appointment">
      <div className={dash.leadBody}>
        <div>
          <div className={dash.state} data-show>
            <VisitStatus id={b.id} status={pending ? "pending" : "confirmed"} />
          </div>
          <h2 className={dash.date}>
            <span className={dash.window}>
              <span data-rise>
                {weekday(b.date)}, <span className={dash.day}>{monthDay(b.date)}</span>
              </span>
            </span>
          </h2>
          <p className={dash.time} data-show>
            <TimeRange booking={b} />
          </p>
          <Countdown
            date={b.date}
            start={b.start_minutes}
            end={b.end_minutes}
            now={nowInSeconds()}
          />
        </div>
        <div>
          <ul className={dash.services} data-show>
            {visit.map((v) => (
              <li key={v.id}>
                <span>{v.service_name}</span>
                <Amount price={v.price} discount={v.discount} />
              </li>
            ))}
            {visit.length > 1 && (
              <li className={dash.total}>
                <span>Total</span>
                <Amount price={b.price} discount={b.discount} />
              </li>
            )}
          </ul>
          {paid && (
            <p className={dash.paid} data-show>
              Your ${amount} deposit is paid.
            </p>
          )}
          <RequestLine visit={visit} className={dash.request} />
          <div className={dash.actions} data-show>
            <a href={message} className={dash.action}>
              <Icon>
                <path d="M20 11.5a7.5 7 0 0 1-11 6.2L4.5 19l1.3-3.8A6.8 6.8 0 0 1 4.5 11.5a7.75 7 0 0 1 15.5 0z" />
              </Icon>
              Message
              <span className="sr-only"> Japman</span>
            </a>
            <a href={`/account/calendar/${b.reference}`} className={dash.action}>
              <Icon>
                <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
                <path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5" />
              </Icon>
              <span className="sr-only">Add to </span>
              Calendar
            </a>
            <Link href={`/account/change/${b.reference}`} className={dash.change}>
              Change or cancel
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function Amount({ price, discount }: { price: number; discount: number }) {
  if (!discount) return <span>${price}</span>;
  return (
    <span>
      <s>${price}</s> ${price - discount}
    </span>
  );
}

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export function ChangeLink({ reference }: { reference: string }) {
  return (
    <Link href={`/account/change/${reference}`} className={styles.quietLink}>
      Change or cancel
    </Link>
  );
}

/** What they've asked Japman for, while it waits for her answer. */
export function RequestLine({
  visit,
  className = "",
}: {
  visit: Booking[];
  className?: string;
}) {
  const request = openRequestFor(visit);
  if (!request) return null;
  return (
    <p className={`${styles.requestLine} ${className}`}>
      {request.kind === "move"
        ? `You asked to move this to ${formatDateShort(request.to_date!)} at ${formatTime12(request.to_start!)}.`
        : "You asked to cancel this."}{" "}
      Waiting for Japman. Until she answers, it stays as it is.{" "}
      <WithdrawButton reference={visit[0].reference} />
    </p>
  );
}

const CARE_FOR = {
  brows: "For your brows",
  lashes: "For your lashes",
  skin: "For your skin",
};

/** Before-care for a coming visit, or aftercare for one just had. */
export function CareList({
  visit,
  when,
}: {
  visit: Booking[];
  when: "before" | "after";
}) {
  const groups: CareGroup[] = [];
  for (const b of visit) {
    const guide = careGuideFor(b.service_slug);
    if (!guide || groups.some((g) => g.title === CARE_FOR[guide.category])) continue;
    // Advice that goes for both is only said once.
    const said = groups.flatMap((g) => g.lines);
    const lines = guide[when].filter((line) => !said.includes(line));
    if (lines.length) {
      groups.push({
        title: CARE_FOR[guide.category],
        icon: <CategoryIcon category={guide.category} size={24} />,
        lines,
      });
    }
  }
  if (groups.length === 0) return null;
  return (
    <section className={styles.block} data-show>
      <h2 className={styles.sectionTitle}>
        {when === "before"
          ? "How to get ready"
          : `Looking after your ${mergeVisit(visit).service_name}`}
      </h2>
      <CareGroups groups={groups} />
    </section>
  );
}
