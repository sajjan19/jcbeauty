"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { FitHeading } from "@/components/fit-heading";
import Link from "next/link";
import {
  deposit,
  policies,
  careGuideFor,
  services,
  type Service,
} from "@/lib/content";
import {
  formatDateLong,
  formatDuration,
  formatTime12,
  parseTime,
} from "@/lib/time";
import { Calendar } from "@/components/calendar";
import { CategoryIcon, LineIcon } from "@/components/motifs";
import { AddToCalendar } from "@/components/add-to-calendar";
import {
  fetchMonthAvailability,
  fetchSlots,
  lookupReturningClient,
  submitBooking,
  type BookingFormState,
} from "./actions";
import styles from "./booking-flow.module.css";

const STEPS = ["You", "Service", "Date", "Time", "Details"] as const;

type SavedClient = { name: string; email: string; phone: string };

/** A signed-in client: details to fill in, and their loyalty reward. */
type Account = SavedClient & { reward: number };

export function BookingFlow({
  initialService,
  account,
  minDate,
  maxDate,
}: {
  initialService: string | null;
  account: Account | null;
  minDate: string;
  maxDate: string;
}) {
  // Opens on the new-or-returning question, even when a service link picked
  // the service already. Signed-in clients have answered it already.
  const [step, setStep] = useState(
    account ? (initialService ? 2 : 1) : 0,
  );
  const [service, setService] = useState<Service | null>(
    services.find((s) => s.slug === initialService) ?? null,
  );
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  // null until they answer; false = new here, true = has booked before.
  const [returning, setReturning] = useState<boolean | null>(
    account ? true : null,
  );
  const [prefill, setPrefill] = useState<SavedClient | null>(account);
  const [lookupValue, setLookupValue] = useState("");
  const [looking, startLookup] = useTransition();

  const [cursor, setCursor] = useState(() => {
    const [y, m] = minDate.split("-").map(Number);
    return { year: y, month: m };
  });
  const [availability, setAvailability] = useState<Record<string, boolean>>({});
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingMonth, startMonthLoad] = useTransition();
  const [loadingSlots, startSlotLoad] = useTransition();

  const [state, formAction, submitting] = useActionState<
    BookingFormState,
    FormData
  >(submitBooking, { status: "idle" });

  // Refresh the month grid whenever the service or visible month changes.
  useEffect(() => {
    if (!service) return;
    startMonthLoad(async () => {
      const result = await fetchMonthAvailability(
        service.slug,
        cursor.year,
        cursor.month,
      );
      setAvailability(result);
    });
  }, [service, cursor.year, cursor.month]);

  // Reload the times whenever the chosen day changes. Clearing stale slots is
  // handled by whoever changes the date, so this effect only ever fetches.
  useEffect(() => {
    if (!service || !date) return;
    startSlotLoad(async () => {
      setSlots(await fetchSlots(service.slug, date));
    });
  }, [service, date]);

  /* ── Confirmation ─────────────────────── */
  if (state.status === "success") {
    return (
      <Confirmation
        reference={state.reference!}
        service={service}
        date={date}
        time={time}
        needsIntake={Boolean(state.needsIntake)}
        intakeReason={state.intakeReason}
        account={account}
      />
    );
  }

  // A service link lands them on the date step once the intro is answered.
  const afterIntro = () => setStep(service ? 2 : 1);

  function startAsNew() {
    setReturning(false);
    setPrefill(null);
    afterIntro();
  }

  /* Looks them up and moves on either way. No "we found you" or "we didn't":
     the page shouldn't tell a stranger whether an address is on file. */
  function continueAsReturning() {
    startLookup(async () => {
      setPrefill(await lookupReturningClient(lookupValue));
      afterIntro();
    });
  }

  function chooseService(next: Service) {
    setService(next);
    // A different duration changes which slots fit, so start the time over.
    setDate(null);
    setTime(null);
    setSlots([]);
    setStep(2);
  }

  function chooseDate(next: string) {
    setDate(next);
    setTime(null);
    setSlots([]);
    setStep(3);
  }

  function chooseTime(next: string) {
    setTime(next);
    setStep(4);
  }

  const canReachStep = (i: number) => {
    if (i === 0) return true;
    if (i === 1) return returning !== null;
    if (i === 2) return Boolean(returning !== null && service);
    if (i === 3) return Boolean(service && date);
    return Boolean(service && date && time);
  };

  return (
    <div className={styles.wrap}>
      {/* ── Step rail ───────────────────── */}
      <ol className={styles.rail}>
        {STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={label} className={styles.railItem}>
              <button
                type="button"
                className={`${styles.railBtn} ${active ? styles.railActive : ""} ${
                  done ? styles.railDone : ""
                }`}
                disabled={!canReachStep(i)}
                onClick={() => setStep(i)}
              >
                <span className={styles.railNum}>{i + 1}</span>
                <span className={styles.railLabel}>{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className={styles.panel}>
        {/* ── Step 1 — new or returning ── */}
        {step === 0 && (
          <section>
            <FitHeading className={styles.stepTitle}>
              Have you been before?
            </FitHeading>
            <p className={styles.stepHint}>
              Returning clients don&apos;t have to retype anything.
            </p>

            <div className={styles.choiceGrid}>
              <button
                type="button"
                className={`${styles.choice} ${
                  returning === false ? styles.choiceSelected : ""
                }`}
                onClick={startAsNew}
              >
                <span className={styles.choiceTitle}>First time here</span>
                <span className={styles.choiceSub}>
                  I haven&apos;t had an appointment with JC Beauty before.
                </span>
              </button>

              <button
                type="button"
                className={`${styles.choice} ${
                  returning === true ? styles.choiceSelected : ""
                }`}
                onClick={() => setReturning(true)}
              >
                <span className={styles.choiceTitle}>
                  I&apos;ve booked before
                </span>
                <span className={styles.choiceSub}>
                  Fill my details in from last time.
                </span>
              </button>
            </div>

            {returning === true && (
              <div className={styles.lookup}>
                <div className={styles.lookupRow}>
                  <label className="field">
                    <span className="label">Email or phone number</span>
                    <input
                      className="input"
                      id="lookup"
                      value={lookupValue}
                      onChange={(e) => setLookupValue(e.target.value)}
                      placeholder="you@example.com or 604 555 0123"
                      autoComplete="email"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          continueAsReturning();
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn"
                    onClick={continueAsReturning}
                    disabled={looking}
                  >
                    {looking ? "Checking…" : "Continue"}
                  </button>
                </div>
                <p className={styles.stepHint}>
                  Anything on file gets filled in at the last step, where you
                  can change it. Carry on without it if you&apos;d rather type
                  it fresh.
                </p>
              </div>
            )}
          </section>
        )}

        {/* ── Step 2 — service ──────────── */}
        {step === 1 && (
          <section>
            <FitHeading className={styles.stepTitle}>Which service?</FitHeading>
            <p className={styles.stepHint}>
              Appointment length is set by the service, so this decides which
              times are available.
            </p>
            <div className={styles.serviceList}>
              {services.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  className={`${styles.serviceOption} ${
                    service?.slug === s.slug ? styles.serviceSelected : ""
                  }`}
                  onClick={() => chooseService(s)}
                >
                  <span className={styles.serviceMain}>
                    <span className={styles.serviceNameRow}>
                      <CategoryIcon category={s.category} size={24} />
                      <span className={styles.serviceName}>{s.name}</span>
                    </span>
                    <span className={styles.serviceSummary}>{s.summary}</span>
                  </span>
                  <span className={styles.serviceMeta}>
                    <span className={styles.servicePrice}>${s.price}</span>
                    <span className={styles.serviceDuration}>
                      {formatDuration(s.durationMinutes)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── Step 2 — date ─────────────── */}
        {step === 2 && service && (
          <section>
            <FitHeading className={styles.stepTitle}>Pick a date</FitHeading>
            <p className={styles.stepHint}>
              Showing days with room for {service.name}, taking{" "}
              {formatDuration(service.durationMinutes)}.
            </p>
            <Calendar
              year={cursor.year}
              month={cursor.month}
              availability={availability}
              selected={date}
              loading={loadingMonth}
              minDate={minDate}
              maxDate={maxDate}
              onSelect={chooseDate}
              onMonthChange={(year, month) => setCursor({ year, month })}
            />
            <div className={styles.stepNav}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStep(1)}
              >
                ← Change service
              </button>
            </div>
          </section>
        )}

        {/* ── Step 3 — time ─────────────── */}
        {step === 3 && service && date && (
          <section>
            <FitHeading className={styles.stepTitle}>Pick a time</FitHeading>
            <p className={styles.stepHint}>{formatDateLong(date)}</p>

            {loadingSlots ? (
              <p className="muted">Loading times…</p>
            ) : slots.length === 0 ? (
              <div className="notice notice-warn">
                No times left on this date. Please choose another day.
              </div>
            ) : (
              <div className={styles.slotGrid}>
                {slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`${styles.slot} ${
                      time === slot ? styles.slotSelected : ""
                    }`}
                    onClick={() => chooseTime(slot)}
                  >
                    {formatTime12(parseTime(slot))}
                  </button>
                ))}
              </div>
            )}

            <div className={styles.stepNav}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStep(2)}
              >
                ← Change date
              </button>
            </div>
          </section>
        )}

        {/* ── Step 4 — details ──────────── */}
        {step === 4 && service && date && time && (
          <section>
            <FitHeading className={styles.stepTitle}>Your details</FitHeading>
            <p className={styles.stepHint}>
              I&apos;ll confirm your appointment by email once I&apos;ve had a
              look at the request.
            </p>

            <div className={styles.summary}>
              <div>
                <span className={styles.summaryLabel}>Service</span>
                <span className={styles.summaryValue}>{service.name}</span>
              </div>
              <div>
                <span className={styles.summaryLabel}>When</span>
                <span className={styles.summaryValue}>
                  {formatDateLong(date)} at {formatTime12(parseTime(time))}
                </span>
              </div>
              <div>
                <span className={styles.summaryLabel}>Length</span>
                <span className={styles.summaryValue}>
                  {formatDuration(service.durationMinutes)}
                </span>
              </div>
              <div>
                <span className={styles.summaryLabel}>Price</span>
                <span className={styles.summaryValue}>
                  {account?.reward ? (
                    <>
                      <s className={styles.wasPrice}>${service.price}</s> $
                      {service.price - account.reward}
                      <span className={styles.rewardNote}>
                        Loyalty reward: ${account.reward} off your 6th visit
                      </span>
                    </>
                  ) : (
                    "$" + service.price
                  )}
                </span>
              </div>
            </div>

            {state.status === "error" && state.message && (
              <div
                className={`notice notice-error ${styles.formNotice}`}
                role="alert"
              >
                {state.message}
              </div>
            )}

            <form action={formAction} className={styles.form}>
              <input type="hidden" name="service" value={service.slug} />
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="time" value={time} />

              <div className={styles.formRow}>
                <label className="field">
                  <span className="label">Full name</span>
                  <input
                    className="input"
                    name="name"
                    defaultValue={prefill?.name ?? ""}
                    required
                    maxLength={100}
                    autoComplete="name"
                  />
                  {state.fieldErrors?.name && (
                    <span className="error-text">{state.fieldErrors.name}</span>
                  )}
                </label>

                <label className="field">
                  <span className="label">Phone</span>
                  <input
                    className="input"
                    name="phone"
                    type="tel"
                    defaultValue={prefill?.phone ?? ""}
                    required
                    autoComplete="tel"
                  />
                  {state.fieldErrors?.phone && (
                    <span className="error-text">
                      {state.fieldErrors.phone}
                    </span>
                  )}
                </label>
              </div>

              <label className="field">
                <span className="label">Email</span>
                <input
                  className="input"
                  name="email"
                  type="email"
                  defaultValue={prefill?.email ?? ""}
                  required
                  autoComplete="email"
                />
                {state.fieldErrors?.email && (
                  <span className="error-text">{state.fieldErrors.email}</span>
                )}
              </label>

              <label className="field">
                <span className="label">
                  Anything I should know? (optional)
                </span>
                <textarea
                  className="textarea"
                  name="notes"
                  maxLength={1000}
                  placeholder="Allergies, skin sensitivities, the look you're after…"
                />
                {state.fieldErrors?.notes && (
                  <span className="error-text">{state.fieldErrors.notes}</span>
                )}
              </label>

              {/* Answered in step one, so it isn't asked twice. */}
              {returning === false && (
                <input type="hidden" name="firstTime" value="on" />
              )}

              {/* Only a returning client has a "since last time" to speak of.
                  A yes means the form gets filled in again. */}
              {returning === true && (
                <fieldset className={styles.changed}>
                  <legend className={styles.changedQ}>
                    Has anything changed about your health, medication or skin
                    since your last visit?
                  </legend>
                  <div className={styles.changedOptions}>
                    <label className={styles.check}>
                      <input
                        type="radio"
                        name="healthChanged"
                        value="no"
                        required
                      />
                      <span>No, nothing has changed</span>
                    </label>
                    <label className={styles.check}>
                      <input
                        type="radio"
                        name="healthChanged"
                        value="yes"
                        required
                      />
                      <span>
                        Yes, something has changed. I&apos;ll fill the form in
                        again
                      </span>
                    </label>
                  </div>
                </fieldset>
              )}

              <div className={styles.policyBox}>
                <p className={styles.policyHead}>Before you confirm</p>
                <ul className={styles.policyList}>
                  {(service ? (careGuideFor(service.slug)?.before ?? []) : [])
                    .slice(0, 3)
                    .map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  <li>
                    A non-refundable ${deposit.amount} deposit secures your
                    appointment.
                  </li>
                  <li>{policies[2].body}</li>
                </ul>
                <Link href="/info" className={styles.policyLink}>
                  Read the full policies →
                </Link>
              </div>

              <label className={styles.check}>
                <input type="checkbox" name="agree" required />
                <span>
                  I&apos;ve read the pre-appointment requirements and booking
                  policies.
                </span>
              </label>
              {state.fieldErrors?.agree && (
                <span className="error-text">{state.fieldErrors.agree}</span>
              )}

              <div className={styles.submitRow}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setStep(3)}
                  disabled={submitting}
                >
                  ← Change time
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? "Requesting…" : "Request Appointment"}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}

/* ── Confirmation screen ─────────────────────────────────── */

function Confirmation({
  reference,
  service,
  date,
  time,
  needsIntake,
  intakeReason,
  account,
}: {
  reference: string;
  service: Service | null;
  date: string | null;
  time: string | null;
  /** Nothing usable on file for this client and this service. */
  needsIntake: boolean;
  intakeReason?: "never" | "expired" | "changed";
  account: Account | null;
}) {
  return (
    <div className={styles.confirmation}>
      <LineIcon name="booked" size={72} className={styles.confirmIcon} />
      <p className="eyebrow">Request received</p>
      <FitHeading className={styles.confirmTitle}>
        Thank you. You’re on my list.
      </FitHeading>

      {needsIntake && service && (
        <div className={styles.intakeCallout}>
          <p className={styles.intakeTitle}>One thing left to do</p>
          <p className={styles.intakeBody}>
            {intakeReason === "changed"
              ? `Since something has changed, there's a fresh form to fill in for ${service.name} before your appointment. It only takes a couple of minutes.`
              : intakeReason === "expired"
                ? `It's been over a year since you last filled in the form for ${service.name}, so there's a new one to sign before your appointment.`
                : `${service.name} needs its own health and consent form signed before your appointment. Each service has a different one, so having signed for something else doesn't cover this.`}
          </p>
          <Link href={`/intake?service=${service.slug}`} className="btn btn-sm">
            Fill in the form
          </Link>
        </div>
      )}
      <p className={styles.confirmBody}>
        Your appointment is <strong>pending confirmation</strong>. I&apos;ll
        email you shortly to confirm the time. It isn&apos;t locked in until you
        hear back from me.
      </p>
      <p className={styles.confirmBody}>
        The ${deposit.amount} deposit goes by e-transfer to{" "}
        <strong>{deposit.etransferEmail}</strong>.
      </p>

      <div className={styles.confirmCard}>
        <div className={styles.refRow}>
          <span className={styles.summaryLabel}>Reference</span>
          <span className={styles.refValue}>{reference}</span>
        </div>
        {service && date && time && (
          <div className={styles.summary}>
            <div>
              <span className={styles.summaryLabel}>Service</span>
              <span className={styles.summaryValue}>{service.name}</span>
            </div>
            <div>
              <span className={styles.summaryLabel}>When</span>
              <span className={styles.summaryValue}>
                {formatDateLong(date)} at {formatTime12(parseTime(time))}
              </span>
            </div>
            <div>
              <span className={styles.summaryLabel}>Length</span>
              <span className={styles.summaryValue}>
                {formatDuration(service.durationMinutes)}
              </span>
            </div>
            <div>
              <span className={styles.summaryLabel}>Price</span>
              <span className={styles.summaryValue}>
                {account?.reward ? (
                  <>
                    <s className={styles.wasPrice}>${service.price}</s> $
                    {service.price - account.reward}
                  </>
                ) : (
                  "$" + service.price
                )}
              </span>
            </div>
          </div>
        )}
      </div>

      {service && date && time && (
        <div className={styles.calendarBlock}>
          <AddToCalendar
            service={service}
            date={date}
            time={time}
            reference={reference}
            discount={account?.reward ?? 0}
          />
          <p className={styles.calendarNote}>
            Saved as tentative with a reminder the day before. I&apos;ll email
            you once it&apos;s confirmed.
          </p>
        </div>
      )}

      <div className={styles.confirmActions}>
        <Link href="/info" className="btn btn-outline">
          Read Pre-appointment Info
        </Link>
        <Link href="/" className="btn btn-ghost">
          Back to home
        </Link>
      </div>
    </div>
  );
}
