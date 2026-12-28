import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import {
  getStats,
  groupBlockedPeriods,
  listBlockedPeriods,
  listBookings,
  listBookingsForClient,
  clientPhotoUrl,
  visitOf,
  listClients,
  type Booking,
} from "@/lib/bookings";
import { dayNames, deposit, type DayHours } from "@/lib/content";
import { openRequests } from "@/lib/change-requests";
import { clientLoyalty } from "@/lib/loyalty";
import { allCare, type ClientCare as Care } from "@/lib/client-details";
import { upcomingDeposits } from "@/lib/deposits";
import { allServices, getAbout, getProfile, managedGallery } from "@/lib/site-content";
import { getHours } from "@/lib/hours";
import { listIntakeFormsForClient } from "@/lib/intake-store";
import { sampleDataLoaded } from "@/lib/sample-data";
import { addDays, formatDateLong, formatDateShort, formatDuration, formatTime12, parseTime, studioNow, nowInSeconds } from "@/lib/time";
import { LoginForm } from "./login-form";
import { AdminCalendar } from "./admin-calendar";
import { AddClientButton } from "./add-client-form";
import { BlockTimeButton, EditBlockTimeButton } from "./block-time-form";
import { EditHoursButton } from "./hours-form";
import { BookingList } from "./booking-list";
import { CancelBookingButton } from "./cancel-button";
import { EditBookingButton } from "./edit-booking-form";
import { ContactsList } from "./contacts-list";
import { PaidButton } from "./paid";
import { SampleDataPanel } from "./sample-data-panel";
import { AdminNav, MoreMenu, type AdminTab } from "./admin-nav";
import { PhoneCalendar } from "./phone-calendar";
import { InsightsTab } from "./insights";
import { OffersTab } from "./offers";
import { ChangeRequests } from "./change-requests";
import { ClientCare } from "./client-care";
import { NextUp } from "./next-up";
import { groupVisits, mergeVisit } from "@/lib/visits";
import { DepositToggle } from "./deposit-toggle";
import { DepositsTab } from "./deposits";
import { GalleryManager } from "./gallery-manager";
import { MessagesTab } from "./messages-tab";
import { ProfileForm } from "./profile-form";
import { ServicesTab } from "./services-tab";
import { getFeedToken } from "@/lib/calendar-feed";
import { cookies, headers } from "next/headers";
import { SORT_COOKIE, isSortKey } from "./contact-sort";
import { logout, removeBlockedTime, updateBookingStatus } from "./actions";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// Bookings change constantly — never serve this from a cache.
export const dynamic = "force-dynamic";

type Tab = AdminTab;

const TAB_TITLES: Record<Tab, string> = {
  bookings: "Calendar",
  upcoming: "Upcoming appointments",
  pending: "Awaiting confirmation",
  cancelled: "Cancelled appointments",
  contacts: "Contacts",
  timeoff: "Time off",
  insights: "Insights",
  offers: "Offers",
  history: "History",
  sync: "Phone calendar",
  services: "Services & prices",
  deposits: "Deposits",
  messages: "Messages",
  profile: "Profile",
  gallery: "Gallery",
  more: "More",
};

/** On a phone these are opened from More, so they lead back to it. */
const UNDER_MORE: Tab[] = [
  "insights",
  "offers",
  "services",
  "deposits",
  "messages",
  "history",
  "timeoff",
  "cancelled",
  "sync",
  "profile",
  "gallery",
];

/** How many past appointments History shows at a time. */
const HISTORY_STEP = 30;


export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!(await isAdmin())) {
    return <LoginForm />;
  }

  const params = await searchParams;
  const raw = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab: Tab =
    raw && Object.hasOwn(TAB_TITLES, raw) ? (raw as Tab) : "bookings";

  const today = studioNow().date;
  const stats = getStats();
  // Cancelled ones have their own tab, so they don't belong in what's coming up.
  const upcoming = listBookings({ from: today }).filter(
    (b) => b.status !== "cancelled",
  );
  const pending = upcoming.filter((b) => b.status === "pending");
  const requests = openRequests();
  const care = allCare();

  const cancelled = listBookings({ status: "cancelled", order: "desc" });
  const cancelledToCome = cancelled
    .filter((b) => b.date >= today)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.start_minutes - b.start_minutes,
    );
  const cancelledPast = cancelled.filter((b) => b.date < today);
  // Cancelled ones are left to their own tab.
  const allPast =
    tab === "history"
      ? listBookings({ to: addDays(today, -1), order: "desc" }).filter(
          (b) => b.status !== "cancelled",
        )
      : [];
  const historyShown = Math.max(HISTORY_STEP, Number(first(params.show)) || 0);
  const past = allPast.slice(0, historyShown);
  // A holiday is stored a day at a time, but reads better as one line.
  const blockedGroups = groupBlockedPeriods(listBlockedPeriods(today));
  // The calendar can be paged back through past months, so it gets everything.
  const allBookings = listBookings({});
  const allBlocked = listBlockedPeriods();
  // Needed by the contacts tab and by both booking forms' type-ahead.
  const clients = listClients();
  const knownClients = clients.map((c) => ({
    name: c.name,
    email: c.email,
    phone: c.phone,
  }));

  // Their photos, so an appointment can show who's coming.
  const clientPhotos: Record<string, string> = {};
  for (const client of clients) {
    if (client.email && client.photo) {
      clientPhotos[client.email.toLowerCase()] = clientPhotoUrl(client.id, client.photo);
    }
  }

  // Her own notes, so an appointment can show them beside the client's.
  const clientNotes: Record<string, string> = {};
  for (const client of clients) {
    if (client.email && client.notes) {
      clientNotes[client.email.toLowerCase()] = client.notes;
    }
  }

  // Set when arriving from a contact's Book button.
  const clientParam = Array.isArray(params.client)
    ? params.client[0]
    : params.client;
  const prefill = clientParam
    ? (clients.find((c) => String(c.id) === clientParam) ?? null)
    : null;

  // The pop-up shows each contact's appointments, so they travel with the
  // list. Only built for the tab that needs them.
  const contactsWithHistory =
    tab === "contacts"
      ? clients.map((c) => ({
          ...c,
          photoUrl: c.photo ? clientPhotoUrl(c.id, c.photo) : null,
          history: listBookingsForClient(c.email),
          care: care[c.email.trim().toLowerCase()],
          loyalty: clientLoyalty(c.email, today),
          intake: listIntakeFormsForClient(c.email),
        }))
      : [];

  const counts = {
    upcoming: upcoming.length,
    // New bookings, and changes clients have asked for.
    pending: stats.pending + requests.length,
    cancelled: cancelled.length,
    timeoff: blockedGroups.length,
    deposits: upcomingDeposits(today).filter((d) => !d.paid).length,
  };

  return (
    <div className={styles.shell}>
      <AdminNav
        tab={tab}
        counts={counts}
        signOut={
          <form action={logout}>
            <button type="submit" className="btn btn-outline btn-sm">
              Sign out
            </button>
          </form>
        }
      />

      <div className={`container ${styles.wrap}`}>
        <header className={styles.header}>
          {UNDER_MORE.includes(tab) && (
            <Link href="/admin?tab=more" className={styles.backToMore}>
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 6-6 6 6 6" />
              </svg>
              More
            </Link>
          )}
          <h1 className={styles.title}>{TAB_TITLES[tab]}</h1>
          {tab === "bookings" && (
            <NextUp
              now={nowInSeconds()}
              visits={groupVisits(upcoming.filter((b) => b.status === "confirmed"))
                .map(mergeVisit)
                .slice(0, 20)
                .map((b) => ({
                  reference: b.reference,
                  name: b.client_name,
                  service: b.service_name,
                  date: b.date,
                  start: b.start_minutes,
                }))}
            />
          )}
        </header>

        {/* ── Upcoming ──────────────────────── */}
        {tab === "upcoming" && (
          <section className={styles.section}>
            <p className={styles.sectionHint}>
              Everything booked from today onwards.
              {cancelled.length > 0 && (
                <>
                  {" "}
                  <Link
                    href="/admin?tab=cancelled"
                    className={styles.inlineLink}
                  >
                    See cancelled ({cancelled.length})
                  </Link>
                </>
              )}
            </p>
            <BookingList
              signature={signatureOf(upcoming)}
              empty="No upcoming appointments yet."
            >
              {upcoming.map((booking) => (
                <BookingCard key={booking.id} booking={booking} care={care} />
              ))}
            </BookingList>
          </section>
        )}

        {/* ── Awaiting confirmation ─────────── */}
        {tab === "pending" && (
          <section className={styles.section}>
            <ChangeRequests requests={requests} />
            {requests.length > 0 && <h2 className={styles.sectionTitle}>New bookings</h2>}
            <p className={styles.sectionHint}>
              Requests from the website that you haven&apos;t confirmed yet.
            </p>
            <BookingList
              signature={signatureOf(pending)}
              empty="Nothing waiting. All caught up."
            >
              {pending.map((booking) => (
                <BookingCard key={booking.id} booking={booking} care={care} />
              ))}
            </BookingList>
          </section>
        )}

        {/* ── Cancelled ─────────────────────── */}
        {tab === "cancelled" && (
          <section className={styles.section}>
            <p className={styles.sectionHint}>
              The time these held is free again. Reinstating one puts it back
              as unconfirmed.
            </p>
            {cancelled.length === 0 ? (
              <p className="muted">Nothing cancelled.</p>
            ) : (
              <>
                {cancelledToCome.length > 0 && (
                  <>
                    <h2 className={styles.sectionTitle}>Still to come</h2>
                    <BookingList signature={signatureOf(cancelledToCome)}>
                      {cancelledToCome.map((booking) => (
                        <BookingCard key={booking.id} booking={booking} care={care} />
                      ))}
                    </BookingList>
                  </>
                )}
                {cancelledPast.length > 0 && (
                  <>
                    <h2 className={`${styles.sectionTitle} ${styles.sectionLater}`}>
                      Already passed
                    </h2>
                    <div className={styles.bookingList}>
                      {cancelledPast.map((booking) => (
                        <BookingCard key={booking.id} booking={booking} care={care} past />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        )}

        {/* ── Contacts ──────────────────────── */}
        {tab === "contacts" && (
          <section className={styles.section}>
            <p className={styles.sectionHint}>
              Anyone who books online is added here automatically. Removing a
              contact keeps their past appointments.
            </p>

            <div className={styles.contactsHeader}>
              <h2 className={styles.sectionTitle}>Saved contacts</h2>
              <AddClientButton />
            </div>
            <ContactsList
              contacts={contactsWithHistory}
              today={today}
              minutes={studioNow().minutes}
              initialSort={await savedContactSort()}
            />
            <SampleDataPanel loaded={sampleDataLoaded()} />
          </section>
        )}

        {/* ── Time off ──────────────────────── */}
        {tab === "timeoff" && (() => {
          const weeklyHoursRaw = getHours();
          return (
          <section className={styles.section}>
            <p className={styles.sectionHint}>
              Block a whole day or just part of one. Clients stop seeing that
              time straight away.
            </p>

            <div className={styles.contactsHeader}>
              <h2 className={styles.sectionTitle}>Your hours</h2>
              <EditHoursButton hours={weeklyHoursRaw} />
            </div>
            <ul className={styles.hoursList}>
              {weeklyHours(weeklyHoursRaw).map((row) => (
                <li key={row.days} className={styles.hoursItem}>
                  <span>{row.days}</span>
                  <span className={row.closed ? "muted" : undefined}>
                    {row.time}
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.hoursNote}>
              Clients can book any time in these hours unless it&apos;s blocked
              off below. They also show on the website&apos;s Contact page and
              footer.
            </p>

            <div className={styles.contactsHeader}>
              <h2 className={styles.sectionTitle}>Blocked off</h2>
              <BlockTimeButton today={today} />
            </div>

            {blockedGroups.length === 0 ? (
              <p className="muted" style={{ marginTop: "1.5rem" }}>
                Nothing blocked off yet.
              </p>
            ) : (
              <ul className={styles.blockedList}>
                {blockedGroups.map((group) => (
                  <li key={group.ids.join("-")} className={styles.blockedItem}>
                    <span>
                      <strong>
                        {group.from === group.to
                          ? formatDateLong(group.from)
                          : `${formatDateLong(group.from)} to ${formatDateLong(group.to)}`}
                      </strong>
                      <span className="muted">
                        {" · "}
                        {group.start_minutes === null ||
                        group.end_minutes === null
                          ? "whole day"
                          : `${formatTime12(group.start_minutes)} to ${formatTime12(group.end_minutes)}`}
                        {group.ids.length > 1 && ` · ${group.ids.length} days`}
                      </span>
                      {group.reason && (
                        <span className="muted"> ({group.reason})</span>
                      )}
                    </span>
                    <span className={styles.blockedActions}>
                      <EditBlockTimeButton group={group} />
                      <form action={removeBlockedTime}>
                        <input
                          type="hidden"
                          name="ids"
                          value={group.ids.join(",")}
                        />
                        <button type="submit" className="btn btn-ghost btn-sm">
                          Unblock
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          );
        })()}

        {tab === "offers" && <OffersTab />}
        {tab === "services" && <ServicesTab services={allServices()} />}
        {tab === "deposits" && <DepositsTab />}
        {tab === "messages" && <MessagesTab />}
        {tab === "profile" && <ProfileTab />}
        {tab === "gallery" && (
          <GalleryManager
            photos={managedGallery().map(({ key, item, uploaded, removed }) => ({
              key,
              src: item.src,
              caption: item.caption,
              compares: Boolean(item.pair),
              uploaded,
              removed,
            }))}
            services={allServices().map(({ slug, name }) => ({ slug, name }))}
          />
        )}

        {tab === "insights" && (
          <InsightsTab
            preset={first(params.range)}
            from={first(params.from)}
            to={first(params.to)}
          />
        )}

        {/* ── History ───────────────────────── */}
        {tab === "history" && (
          <section className={styles.section}>
            {past.length === 0 ? (
              <p className="muted">No past appointments yet.</p>
            ) : (
              byMonth(past).map((group) => (
                <div key={group.month} className={styles.historyMonth}>
                  <h2 className={styles.sectionTitle}>{group.month}</h2>
                  <div className={styles.bookingList}>
                    {group.bookings.map((booking) => (
                      <BookingCard key={booking.id} booking={booking} care={care} past />
                    ))}
                  </div>
                </div>
              ))
            )}
            {allPast.length > past.length && (
              <Link
                href={`/admin?tab=history&show=${historyShown + HISTORY_STEP}`}
                className="btn btn-outline"
                scroll={false}
              >
                Show older
              </Link>
            )}
          </section>
        )}

        {/* ── Phone calendar ────────────────── */}
        {tab === "sync" && <PhoneCalendar feedUrl={await calendarFeedUrl()} />}

        {/* ── More (phones) ─────────────────── */}
        {tab === "more" && (
          <MoreMenu
            counts={counts}
            signOut={
              <form action={logout}>
                <button type="submit" className="btn btn-outline btn-block">
                  Sign out
                </button>
              </form>
            }
          />
        )}

        {/* ── Calendar ──────────────────────── */}
        {tab === "bookings" && (
          <>
            <AdminCalendar
              // Remounts when a different contact is picked, so arriving from
              // their Book button reopens the form with their details.
              key={prefill ? `client-${prefill.id}` : "calendar"}
              bookings={allBookings}
              blocked={allBlocked}
              clientNotes={clientNotes}
              clientCare={care}
              clientPhotos={clientPhotos}
              today={today}
              nowMinutes={studioNow().minutes}
              hours={getHours()}
              clients={knownClients}
              services={allServices()}
              prefillClient={
                prefill
                  ? {
                      name: prefill.name,
                      email: prefill.email,
                      phone: prefill.phone,
                    }
                  : null
              }
            />
          </>
        )}
      </div>
    </div>
  );
}

function ProfileTab() {
  const { phone, email, payTo, instagram, bio, portrait } = getProfile();
  return (
    <ProfileForm
      details={{ phone: phone ?? "", email, payTo, instagram, bio: bio.join("\n\n") }}
      portrait={getAbout().portrait}
      customPortrait={portrait !== null}
    />
  );
}

/** The contact order she picked last time on this device. */
async function savedContactSort() {
  const saved = (await cookies()).get(SORT_COOKIE)?.value;
  return isSortKey(saved) ? saved : "first";
}

/** A search param that might have been given more than once. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Her private calendar subscription address, on whichever site she's using
 * (the feed lives under /api, which works on both addresses).
 */
async function calendarFeedUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "jcbeautylounge.ca";
  const local = host.startsWith("localhost") || host.includes(".localhost");
  const proto = h.get("x-forwarded-proto") ?? (local ? "http" : "https");
  return `${proto}://${host}/api/calendar/${getFeedToken()}.ics`;
}

/** Past appointments under the month they were in, newest first. */
function byMonth(bookings: Booking[]): { month: string; bookings: Booking[] }[] {
  const groups: { month: string; bookings: Booking[] }[] = [];
  for (const b of bookings) {
    const month = new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-CA", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    });
    const last = groups[groups.length - 1];
    if (last?.month === month) last.bookings.push(b);
    else groups.push({ month, bookings: [b] });
  }
  return groups;
}

/** "Today", "Tomorrow", or the date. */
function dayLabel(date: string): string {
  const today = studioNow().date;
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDateShort(date);
}

/** Which appointments a list holds and their status, to tell when it changes. */
const signatureOf = (bookings: Booking[]) =>
  bookings.map((b) => `${b.id}:${b.status}`).join(",");

function BookingCard({
  booking,
  care,
  past = false,
}: {
  booking: Booking;
  /** What clients wrote about themselves, by lower-case email. */
  care: Record<string, Care>;
  past?: boolean;
}) {
  return (
    <article
      data-booking={booking.id}
      data-status={booking.status}
      className={`${styles.booking} ${past ? styles.bookingPast : ""} ${
        booking.status === "cancelled" ? styles.bookingCancelled : ""
      }`}
    >
      <div className={styles.bookingWhen}>
        <span className={styles.bookingDate}>
          {dayLabel(booking.date)}
        </span>
        <span className={styles.bookingTime}>
          {formatTime12(booking.start_minutes)}
        </span>
        <span className={styles.bookingDuration}>
          {formatDuration(booking.duration_minutes)}
        </span>
      </div>

      <div className={styles.bookingBody}>
        <div className={styles.bookingTop}>
          <h3 className={styles.bookingName}>
            {booking.client_name}
            {booking.first_time === 1 && (
              <span className={styles.newFlag}>New client</span>
            )}
            {booking.client_confirmed_at !== null && (
              <span className={styles.comingFlag}>✓ Coming</span>
            )}
          </h3>
          <span data-badge className={`badge badge-${booking.status}`}>
            {booking.status}
          </span>
        </div>

        <p className={styles.bookingService}>
          {booking.service_name} ·{" "}
          {past && booking.status === "confirmed" ? (
            <PaidButton booking={booking} />
          ) : booking.discount > 0 ? (
            <>
              <s>${booking.price}</s> ${booking.price - booking.discount}{" "}
              <span className={styles.rewardFlag}>
                {booking.discount_note || "6th visit reward"}
              </span>
            </>
          ) : (
            <>${booking.price}</>
          )}{" "}
          · Ref{" "}
          <strong>{booking.reference}</strong>
        </p>

        <p className={styles.bookingContact}>
          <a href={`mailto:${booking.email}`}>{booking.email}</a>
          {" · "}
          <a href={`tel:${booking.phone}`}>{booking.phone}</a>
        </p>

        {booking.notes && (
          <p className={styles.bookingNotes}>“{booking.notes}”</p>
        )}

        <ClientCare care={care[booking.email.trim().toLowerCase()]} />

        {!past && booking.status !== "cancelled" && (
          <DepositToggle
            id={booking.id}
            amount={deposit.amount * visitOf(booking).length}
            paid={booking.deposit_paid_at !== null}
          />
        )}

        {booking.status === "cancelled" && booking.cancel_reason && (
          <p className={styles.cancelReason}>
            Cancelled: {booking.cancel_reason}
          </p>
        )}
      </div>

      {!past && (
        <div className={styles.bookingActions}>
          <EditBookingButton booking={booking} />
          {booking.status !== "confirmed" && (
            <form action={updateBookingStatus}>
              <input type="hidden" name="id" value={booking.id} />
              <input type="hidden" name="status" value="confirmed" />
              <button type="submit" className="btn btn-success btn-sm">
                Confirm
              </button>
            </form>
          )}
          {booking.status !== "cancelled" && (
            <CancelBookingButton
              id={booking.id}
              clientName={booking.client_name}
            />
          )}
          {booking.status === "cancelled" && (
            <form action={updateBookingStatus}>
              <input type="hidden" name="id" value={booking.id} />
              <input type="hidden" name="status" value="pending" />
              <button type="submit" className="btn btn-ghost btn-sm">
                Reinstate
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * The regular weekly hours, Monday first, with neighbouring days that share
 * the same hours joined: "Monday to Friday", or "Every day" if all match.
 */
function weeklyHours(
  hours: Record<number, DayHours>,
): { days: string; time: string; closed: boolean }[] {
  const label = (day: number) => {
    const h = hours[day];
    return h
      ? `${formatTime12(parseTime(h.open))} to ${formatTime12(parseTime(h.close))}`
      : "Closed";
  };

  const order = [1, 2, 3, 4, 5, 6, 0];
  const runs: { from: number; to: number; time: string }[] = [];
  for (const day of order) {
    const time = label(day);
    const last = runs[runs.length - 1];
    if (last && last.time === time) last.to = day;
    else runs.push({ from: day, to: day, time });
  }

  if (runs.length === 1) {
    return [{ days: "Every day", time: runs[0].time, closed: !hours[1] }];
  }
  return runs.map((r) => ({
    days:
      r.from === r.to
        ? dayNames[r.from]
        : `${dayNames[r.from]} to ${dayNames[r.to]}`,
    time: r.time,
    closed: r.time === "Closed",
  }));
}
