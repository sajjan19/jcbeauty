"use client";

import { offerValue, priceVisit, type ClientOffer } from "@/lib/offer-math";
import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { FitHeading } from "@/components/fit-heading";
import Link from "next/link";
import {
  deposit,
  policiesFor,
  careGuideFor,
  serviceCategories,
  type Service,
} from "@/lib/content";
import {
  formatDateLong,
  formatDateShort,
  formatDuration,
  formatTime12,
  parseTime,
} from "@/lib/time";
import { Calendar } from "@/components/calendar";
import { CategoryIcon, LineIcon } from "@/components/motifs";
import { AddToCalendar } from "@/components/add-to-calendar";
import type { Contact } from "@/lib/appointment-notes";
import {
  fetchMonthAvailability,
  fetchSlots,
  forgetReturningClient,
  sendReturningCode,
  submitBooking,
  verifyReturningCode,
  type BookingFormState,
  type VerifiedClient,
} from "./actions";
import styles from "./booking-flow.module.css";

const STEPS = ["You", "Services", "Date", "Time", "Details"] as const;

/** The most services one visit can hold (matches the server). */
const MAX_SERVICES = 4;

/** Several services as one, for the summary and the calendar invite. */
function combine(chosen: Service[]): Service {
  if (chosen.length === 1) return chosen[0];
  return {
    ...chosen[0],
    name: chosen.map((s) => s.name).join(" + "),
    price: chosen.reduce((sum, s) => sum + s.price, 0),
    durationMinutes: chosen.reduce((sum, s) => sum + s.durationMinutes, 0),
  };
}

/** A signed-in client: their details, and their loyalty reward. */
type Account = VerifiedClient;

export function BookingFlow({
  services,
  contact,
  initialServices,
  friend,
  account,
  minDate,
  maxDate,
  offers = [],
}: {
  /** The ones on offer, at her current prices. */
  services: Service[];
  contact: Contact;
  /** Picked already: from a service link, or the same as last time. */
  initialServices: string[];
  /** Set when they came through a friend's link. */
  friend: { code: string; amount: number } | null;
  account: Account | null;
  minDate: string;
  maxDate: string;
  /** Offers on now or starting later (see lib/promotions.ts). */
  offers?: ClientOffer[];
}) {
  // Opens on the new-or-returning question, even when a service link picked
  // the service already. Signed-in clients have answered it already.
  const [step, setStep] = useState(
    account ? (initialServices.length ? 2 : 1) : 0,
  );
  // The services picked, in the order they'll be done.
  const [chosen, setChosen] = useState<Service[]>(() =>
    initialServices.flatMap((slug) => services.find((s) => s.slug === slug) ?? []),
  );
  // All of them as one appointment: names, length and price added up.
  const service: Service | null = chosen.length ? combine(chosen) : null;
  const slugKey = chosen.map((s) => s.slug).join(",");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  // null until they answer; false = new here, true = has booked before.
  const [returning, setReturning] = useState<boolean | null>(
    account ? true : null,
  );
  // Whoever has proved their email with a code (or was signed in already).
  // Only then is anything from their file on the page.
  const [verified, setVerified] = useState<Account | null>(account);
  // Show the editable fields rather than the "Booking as" card.
  const [editing, setEditing] = useState(false);

  // The code sign-in for "I've booked before".
  const [codeStep, setCodeStep] = useState<"email" | "code">("email");
  const [codeVia, setCodeVia] = useState<"email" | "text">("email");
  const [signInEmail, setSignInEmail] = useState("");
  const [code, setCode] = useState("");
  const [signInError, setSignInError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();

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

  // Refresh the month grid whenever the services or visible month change.
  useEffect(() => {
    if (!slugKey) return;
    startMonthLoad(async () => {
      const result = await fetchMonthAvailability(
        slugKey.split(","),
        cursor.year,
        cursor.month,
      );
      setAvailability(result);
    });
  }, [slugKey, cursor.year, cursor.month]);

  // Reload the times whenever the chosen day changes. Clearing stale slots is
  // handled by whoever changes the date, so this effect only ever fetches.
  useEffect(() => {
    if (!slugKey || !date) return;
    startSlotLoad(async () => {
      setSlots(await fetchSlots(slugKey.split(","), date));
    });
  }, [slugKey, date]);

  // Each step starts at its top. The steps are very different lengths, so
  // staying put could leave someone in the footer. Focus moves too: the
  // button that was pressed has gone.
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  useLayoutEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    panel.current?.focus({ preventScroll: true });
    wrap.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  /* ── Confirmation ─────────────────────── */
  if (state.status === "success") {
    return (
      <Confirmation
        reference={state.reference!}
        chosen={chosen}
        contact={contact}
        date={date}
        time={time}
        intakes={state.intakes ?? []}
        off={state.off ?? 0}
        offNotes={state.offNotes ?? []}
        friendAmount={state.friendAmount ?? 0}
      />
    );
  }

  // A service link lands them on the date step once the intro is answered.
  const afterIntro = () => setStep(service ? 2 : 1);

  function startAsNew() {
    setReturning(false);
    afterIntro();
  }

  function sendCode() {
    setSignInError(null);
    startCheck(async () => {
      const result = await sendReturningCode(signInEmail);
      if (result.ok) {
        setCode("");
        setCodeVia(result.via);
        setCodeStep("code");
      } else {
        setSignInError(result.error);
      }
    });
  }

  function checkCode() {
    setSignInError(null);
    startCheck(async () => {
      const result = await verifyReturningCode(signInEmail, code);
      if (result.ok) {
        setVerified(result.client);
        setEditing(false);
        afterIntro();
      } else {
        setSignInError(result.error);
      }
    });
  }

  /** Carries on without the code: they type their details at the end. */
  function skipSignIn() {
    setReturning(true);
    afterIntro();
  }

  /** "Not you?": sign this browser out and empty the details. */
  function notMe() {
    setVerified(null);
    setEditing(false);
    void forgetReturningClient();
  }

  // The "Booking as" card, unless they asked to edit, something's missing
  // from their file, or the server couldn't use it.
  const showCard = Boolean(
    verified &&
      verified.name &&
      verified.phone &&
      !editing &&
      !state.needsDetails,
  );

  /** Adds a service to the visit, or takes it out again. */
  function toggleService(next: Service) {
    setChosen((current) =>
      current.some((s) => s.slug === next.slug)
        ? current.filter((s) => s.slug !== next.slug)
        : current.length >= MAX_SERVICES
          ? current
          : [...current, next],
    );
    // A different length changes which slots fit, so start the time over.
    setDate(null);
    setTime(null);
    setSlots([]);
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

  // Once we know who they are, there's no "been before?" to go back to.
  const firstStep = verified ? 1 : 0;

  const canReachStep = (i: number) => {
    if (i === 0) return true;
    if (i === 1) return returning !== null;
    if (i === 2) return Boolean(returning !== null && service);
    if (i === 3) return Boolean(service && date);
    return Boolean(service && date && time);
  };

  return (
    <div ref={wrap} className={styles.wrap}>
      {/* ── Step rail ───────────────────── */}
      <ol className={styles.rail}>
        {STEPS.map((label, i) => {
          if (i < firstStep) return null;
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
                <span className={styles.railNum}>{i + 1 - firstStep}</span>
                <span className={styles.railLabel}>{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div ref={panel} tabIndex={-1} className={styles.panel}>
        {friend && !verified && (step === 0 || step === 4) && (
          <div className={`notice notice-success ${styles.friendNotice}`}>
            A friend sent you ${friend.amount} off your first visit. It comes off
            when Japman gets your request.
          </div>
        )}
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
                {codeStep === "email" ? (
                  <>
                    <div className={styles.lookupRow}>
                      <label className="field">
                        <span className="label">Email or mobile number</span>
                        <input
                          className="input"
                          type="text"
                          inputMode="email"
                          value={signInEmail}
                          onChange={(e) => setSignInEmail(e.target.value)}
                          placeholder="Email or 604 555 0123"
                          autoComplete="username"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              sendCode();
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn"
                        onClick={sendCode}
                        disabled={checking}
                      >
                        {checking ? "Sending…" : "Send Code"}
                      </button>
                    </div>
                    <p className={styles.stepHint}>
                      I&apos;ll send you a 6-digit code by email or text, so only
                      you can see your details.
                    </p>
                  </>
                ) : (
                  <>
                    <div className={styles.lookupRow}>
                      <label className="field">
                        <span className="label">
                          {codeVia === "text"
                            ? `Code texted to ${signInEmail}`
                            : `Code sent to ${signInEmail}`}
                        </span>
                        <input
                          className="input"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="6 digits"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              checkCode();
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn"
                        onClick={checkCode}
                        disabled={checking}
                      >
                        {checking ? "Checking…" : "Continue"}
                      </button>
                    </div>
                    <p className={styles.stepHint}>
                      {codeVia === "text"
                        ? "Not there? Check the number is the one I have for you, or "
                        : "Not there? Check your junk folder, or "}
                      <button
                        type="button"
                        className={styles.textButton}
                        onClick={sendCode}
                        disabled={checking}
                      >
                        send a new code
                      </button>{" "}
                      ·{" "}
                      <button
                        type="button"
                        className={styles.textButton}
                        onClick={() => {
                          setCodeStep("email");
                          setSignInError(null);
                        }}
                      >
                        use a different email or number
                      </button>
                    </p>
                  </>
                )}

                {signInError && (
                  <div className="notice notice-error" role="alert">
                    {signInError}
                  </div>
                )}

                <p className={styles.stepHint}>
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={skipSignIn}
                  >
                    Enter my details instead
                  </button>
                </p>
              </div>
            )}
          </section>
        )}

        {/* ── Step 2 — service ──────────── */}
        {step === 1 && (
          <section>
            <FitHeading className={styles.stepTitle}>
              Which services?
            </FitHeading>
            <p className={styles.stepHint}>
              Pick one, or a few to have done back to back in one visit (up to{" "}
              {MAX_SERVICES}).
            </p>
            {/* Grouped and ordered as on the services page. */}
            {serviceCategories
              .filter((c) => services.some((s) => s.category === c.id))
              .map((category) => (
              <div
                key={category.id}
                className={styles.serviceGroup}
                role="group"
                aria-labelledby={`pick-${category.id}`}
              >
                <h3 id={`pick-${category.id}`} className={styles.serviceGroupTitle}>
                  <CategoryIcon category={category.id} size={26} />
                  {category.label}
                </h3>
                <div className={styles.serviceList}>
                    {services.filter((s) => s.category === category.id).map((s) => {
                      const picked = chosen.findIndex((c) => c.slug === s.slug);
                      const full = picked < 0 && chosen.length >= MAX_SERVICES;
                      return (
                      <button
                        key={s.slug}
                        type="button"
                        className={`${styles.serviceOption} ${
                          picked >= 0 ? styles.serviceSelected : ""
                        }`}
                        onClick={() => toggleService(s)}
                        aria-pressed={picked >= 0}
                        disabled={full}
                      >
                        <span className={styles.serviceTick} aria-hidden="true">
                          {picked >= 0 ? (
                            chosen.length > 1 ? (
                              picked + 1
                            ) : (
                              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m5 12 5 5 9-10" />
                              </svg>
                            )
                          ) : null}
                        </span>
                        <span className={styles.serviceMain}>
                          <span className={styles.serviceNameRow}>
                            <span className={styles.serviceName}>{s.name}</span>
                            <OfferTag slug={s.slug} offers={offers} today={minDate} />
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
                      );
                    })}
                </div>
              </div>
            ))}

            {service && (
              <div className={styles.pickedBar}>
                <span className={styles.pickedText}>
                  <strong>
                    {chosen.length === 1
                      ? chosen[0].name
                      : `${chosen.length} services`}
                  </strong>
                  <span>
                    {formatDuration(service.durationMinutes)} · ${service.price}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setStep(2)}
                >
                  Continue
                </button>
              </div>
            )}
          </section>
        )}

        {/* ── Step 2 — date ─────────────── */}
        {step === 2 && service && (
          <section>
            <FitHeading className={styles.stepTitle}>Pick a date</FitHeading>
            <p className={styles.stepHint}>
              Showing days with room for {service.name}, taking{" "}
              {formatDuration(service.durationMinutes)}.{" "}
              {chosen.length < MAX_SERVICES && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => setStep(1)}
                >
                  Add another service
                </button>
              )}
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
                ← Change services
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
                <span className={styles.summaryLabel}>
                  {chosen.length > 1 ? "Services" : "Service"}
                </span>
                <VisitServices chosen={chosen} time={time} />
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
                  <PriceWithOffers
                    priced={priceVisit(chosen, date, verified?.rewards ?? [], offers)}
                  />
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
              {chosen.map((s) => (
                <input key={s.slug} type="hidden" name="service" value={s.slug} />
              ))}
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="time" value={time} />
              {friend && !verified && (
                <input type="hidden" name="friend" value={friend.code} />
              )}

              {showCard && verified ? (
                <div className={styles.bookingAs}>
                  <input type="hidden" name="useAccount" value="on" />
                  <div className={styles.bookingAsMain}>
                    <span className={styles.summaryLabel}>Booking as</span>
                    <span className={styles.bookingAsName}>{verified.name}</span>
                    <span className={styles.bookingAsLine}>
                      {verified.email} · {verified.phone}
                    </span>
                  </div>
                  <div className={styles.bookingAsActions}>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={() => setEditing(true)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={notMe}
                    >
                      Not you?
                    </button>
                  </div>
                </div>
              ) : (
                <>
                <div className={styles.formRow}>
                  <label className="field">
                    <span className="label">Full name</span>
                    <input
                      className="input"
                      name="name"
                      defaultValue={verified?.name ?? ""}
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
                      defaultValue={verified?.phone ?? ""}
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
                    defaultValue={verified?.email ?? ""}
                    required
                    autoComplete="email"
                  />
                  {state.fieldErrors?.email && (
                    <span className="error-text">{state.fieldErrors.email}</span>
                  )}
                </label>
                </>
              )}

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
                  {[
                    ...new Set(
                      chosen.flatMap(
                        (s) => careGuideFor(s.slug)?.before.slice(0, 2) ?? [],
                      ),
                    ),
                  ]
                    .slice(0, 4)
                    .map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  <li>
                    {chosen.length > 1
                      ? `A non-refundable $${deposit.amount * chosen.length} deposit ($${deposit.amount} per service) secures your appointment.`
                      : `A non-refundable $${deposit.amount} deposit secures your appointment.`}
                  </li>
                  <li>{policiesFor(contact.payTo)[2].body}</li>
                </ul>
                {/* A new tab, so what they've typed here isn't lost. */}
                <Link
                  href="/info#policies"
                  target="_blank"
                  className={styles.policyLink}
                >
                  Read the full policies (opens in a new tab)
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
  chosen,
  contact,
  date,
  time,
  intakes,
  off,
  offNotes,
  friendAmount,
}: {
  reference: string;
  chosen: Service[];
  contact: Contact;
  date: string | null;
  time: string | null;
  /** Services in this visit with no usable form on file, and why. */
  intakes: { slug: string; reason: "never" | "expired" | "changed" }[];
  /** What came off, as booked. */
  off: number;
  offNotes: string[];
  friendAmount: number;
}) {
  const service = chosen.length ? combine(chosen) : null;
  const needing = intakes
    .map((i) => ({ ...i, service: chosen.find((s) => s.slug === i.slug) }))
    .filter((i) => i.service);
  const changed = needing.some((i) => i.reason === "changed");

  // The form it replaces was long, so the top may be off screen. Focus
  // moves too, so a screen reader starts from here.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.scrollIntoView({ block: "start", behavior: "instant" });
    root.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={root} tabIndex={-1} className={styles.confirmation}>
      <LineIcon name="booked" size={72} className={styles.confirmIcon} />
      <p className="eyebrow">Request received</p>
      <FitHeading className={styles.confirmTitle}>
        Thank you. You’re on my list.
      </FitHeading>

      {needing.length > 0 && (
        <div className={styles.intakeCallout}>
          <p className={styles.intakeTitle}>
            {needing.length === 1 ? "One thing left to do" : "Forms left to do"}
          </p>
          <p className={styles.intakeBody}>
            {needing.length > 1
              ? changed
                ? "Since something has changed, there's a fresh form to fill in for each service before your appointment. Each takes a couple of minutes."
                : "Each service has its own health and consent form, to sign before your appointment. Each takes a couple of minutes."
              : needing[0].reason === "changed"
                ? `Since something has changed, there's a fresh form to fill in for ${needing[0].service!.name} before your appointment. It only takes a couple of minutes.`
                : needing[0].reason === "expired"
                  ? `It's been over a year since you last filled in the form for ${needing[0].service!.name}, so there's a new one to sign before your appointment.`
                  : `${needing[0].service!.name} needs its own health and consent form signed before your appointment. Each service has a different one, so having signed for something else doesn't cover this.`}
          </p>
          <div className={styles.intakeButtons}>
            {needing.map((i) => (
              <Link
                key={i.slug}
                href={`/intake?service=${i.slug}`}
                className="btn btn-sm"
              >
                {needing.length > 1
                  ? `${i.service!.name} form`
                  : "Fill in the form"}
              </Link>
            ))}
          </div>
        </div>
      )}
      <p className={styles.confirmBody}>
        Your appointment is <strong>pending confirmation</strong>. I&apos;ll
        email you shortly to confirm the time. It isn&apos;t locked in until you
        hear back from me.
      </p>
      <p className={styles.confirmBody}>
        The ${deposit.amount * Math.max(1, chosen.length)} deposit
        {chosen.length > 1 ? ` ($${deposit.amount} per service)` : ""} goes by
        e-transfer to{" "}
        <strong>{contact.payTo}</strong>.
      </p>

      {friendAmount > 0 && (
        <p className={styles.confirmBody}>
          Your friend&apos;s ${friendAmount} off (or any offer that&apos;s worth
          more) comes off if this is your first visit. The email I&apos;ve sent
          you has your final price.
        </p>
      )}

      <div className={styles.confirmCard}>
        <div className={styles.refRow}>
          <span className={styles.summaryLabel}>Reference</span>
          <span className={styles.refValue}>{reference}</span>
        </div>
        {service && date && time && (
          <div className={styles.summary}>
            <div>
              <span className={styles.summaryLabel}>
                {chosen.length > 1 ? "Services" : "Service"}
              </span>
              <VisitServices chosen={chosen} time={time} />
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
                <PriceWithOffers
                  priced={{ full: service.price, off, notes: offNotes }}
                />
              </span>
            </div>
          </div>
        )}
      </div>

      {service && date && time && (
        <div className={styles.calendarBlock}>
          <AddToCalendar
            contact={contact}
            service={service}
            date={date}
            time={time}
            reference={reference}
            discount={off}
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

/**
 * The services in the visit. Several are listed one per line with the time
 * each starts, since they run back to back.
 */
function VisitServices({ chosen, time }: { chosen: Service[]; time: string }) {
  if (chosen.length === 1) {
    return <span className={styles.summaryValue}>{chosen[0].name}</span>;
  }
  const first = parseTime(time);
  const startsAt = chosen.map(
    (_, i) =>
      first + chosen.slice(0, i).reduce((sum, s) => sum + s.durationMinutes, 0),
  );
  return (
    <span className={`${styles.summaryValue} ${styles.visitList}`}>
      {chosen.map((s, i) => {
        const starts = startsAt[i];
        return (
          <span key={s.slug} className={styles.visitItem}>
            <span>{s.name}</span>
            <span className={styles.visitTime}>{formatTime12(starts)}</span>
          </span>
        );
      })}
    </span>
  );
}

/** A price with what's off it, and why, under it. */
function PriceWithOffers({
  priced,
}: {
  priced: { full: number; off: number; notes: string[] };
}) {
  if (!priced.off) return <>${priced.full}</>;
  return (
    <>
      <s className={styles.wasPrice}>${priced.full}</s> ${priced.full - priced.off}
      {priced.notes.map((note) => (
        <span key={note} className={styles.rewardNote}>
          {note}
        </span>
      ))}
    </>
  );
}

/** "$5 off until Jan 31" on a service that has an offer on or coming up. */
function OfferTag({
  slug,
  offers,
  today,
}: {
  slug: string;
  offers: ClientOffer[];
  today: string;
}) {
  const offer = offers.find(
    (o) => o.ends >= today && (o.slugs.length === 0 || o.slugs.includes(slug)),
  );
  if (!offer) return null;
  const when =
    offer.starts > today
      ? `from ${formatDateShort(offer.starts).replace(/^\w+, /, "")}`
      : `until ${formatDateShort(offer.ends).replace(/^\w+, /, "")}`;
  return (
    <span className={styles.offerTag} title={offer.details || offer.title}>
      {offerValue(offer)} {when}
    </span>
  );
}
