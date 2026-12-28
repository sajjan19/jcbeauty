"use server";

import { revalidatePath } from "next/cache";
import { saveHours, type WeeklyHours } from "@/lib/hours";
import {
  endAdminSession,
  isPasswordValid,
  requireAdmin,
  startAdminSession,
} from "@/lib/auth";
import {
  blockPeriod,
  blockPeriodRange,
  createBookingAsAdmin,
  createClient,
  deleteClient,
  getBookingById,
  getClient,
  MAX_PHOTO_BYTES,
  removeClientPhoto,
  setClientPhoto,
  moveBooking,
  updateClientNotes,
  setBookingStatus,
  visitOf,
  updateBooking,
  updateClient,
  replaceBlockedGroup,
  unblockPeriods,
  updateBlockedPeriod,
  type BookingStatus,
} from "@/lib/bookings";
import {
  clearSampleData,
  loadSampleData,
  sampleDataLoaded,
} from "@/lib/sample-data";
import { formatDateLong, formatTime12, parseTime, studioNow } from "@/lib/time";
import {
  changeMessage,
  clientWouldNotice,
  type ChangeMessage,
} from "@/lib/change-message";
import { sendBookingEmail } from "@/lib/booking-emails";
import {
  clearMisses,
  connectionKey,
  minutesToWait,
  recordMiss,
} from "@/lib/login-limit";
import { rotateFeedToken } from "@/lib/calendar-feed";
import { loyalty, setClientLoyalty, type ClientLoyalty } from "@/lib/loyalty";

export type LoginState = { error?: string };

const tooManyTries = (minutes: number) =>
  `Too many wrong passwords. Please try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");

  if (!password) return { error: "Please enter your password." };

  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SECRET) {
    return {
      error:
        "Admin isn't configured yet. Set ADMIN_PASSWORD and ADMIN_SECRET in .env.local.",
    };
  }

  // From here to recordMiss nothing waits on anything else, so several
  // guesses sent at once are still counted one by one.
  const connection = await connectionKey();
  const wait = minutesToWait(connection);
  if (wait > 0) return { error: tooManyTries(wait) };

  if (!isPasswordValid(password)) {
    recordMiss(connection);
    const nowWait = minutesToWait(connection);
    return {
      error: nowWait > 0 ? tooManyTries(nowWait) : "That password isn't right.",
    };
  }

  clearMisses(connection);
  await startAdminSession();
  revalidatePath("/admin");
  return {};
}

export async function logout(): Promise<void> {
  await endAdminSession();
  revalidatePath("/admin");
}

/*
 * Every mutation below re-checks the session. Server Functions can be POSTed
 * to directly, so the button being hidden is not protection on its own.
 */

export async function updateBookingStatus(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const reason = String(formData.get("cancelReason") ?? "").slice(0, 300);

  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid booking.");
  if (!["pending", "confirmed", "cancelled"].includes(status)) {
    throw new Error("Invalid status.");
  }

  const before = getBookingById(id);
  setBookingStatus(id, status as BookingStatus, reason);

  // Services booked together are confirmed together, so the client gets one
  // email for the visit rather than one per service.
  if (status === "confirmed" && before) {
    for (const sibling of visitOf(before)) {
      if (sibling.id !== id && sibling.status === "pending") {
        setBookingStatus(sibling.id, "confirmed");
      }
    }
  }

  // Tell the client, but only when the status actually changed.
  const after = getBookingById(id);
  if (before && after && before.status !== after.status) {
    if (after.status === "confirmed") await sendBookingEmail("confirmed", after);
    if (after.status === "cancelled") await sendBookingEmail("cancelled", after);
  }
  revalidatePath("/admin");
}

export type AddBookingState = { error?: string; added?: string };

/** Records an appointment she took by phone, DM or in person. */
export async function addBooking(
  _prev: AddBookingState,
  formData: FormData,
): Promise<AddBookingState> {
  await requireAdmin();

  const serviceSlug = String(formData.get("service") ?? "");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const status = String(formData.get("status") ?? "confirmed");

  if (!name) return { error: "Add a name." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick a date." };
  if (!/^\d{2}:\d{2}$/.test(time)) return { error: "Pick a start time." };
  if (!["pending", "confirmed"].includes(status)) {
    return { error: "Invalid status." };
  }

  const result = createBookingAsAdmin({
    serviceSlug,
    date,
    time,
    name,
    email,
    phone,
    notes,
    status: status as BookingStatus,
  });

  if (!result.ok) return { error: result.error };

  // A booking she makes as confirmed gets the confirmation straight away.
  if (result.booking.status === "confirmed") {
    await sendBookingEmail("confirmed", result.booking);
  }

  revalidatePath("/admin");
  return { added: `${name} booked in for ${date} at ${time}.` };
}

/**
 * Dragging an appointment to a new slot. Takes plain arguments rather than a
 * form, since there's no form involved — just a drop.
 */
export async function moveAppointment(
  id: number,
  date: string,
  time: string,
): Promise<{ ok: boolean; error?: string; tell?: ChangeMessage }> {
  await requireAdmin();

  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "Invalid appointment." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return { ok: false, error: "That isn't a valid slot." };
  }

  const before = getBookingById(id);
  const result = moveBooking(id, date, time);
  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/admin");
  const after = getBookingById(id);
  const changed = before && after && clientWouldNotice(before, after);
  return {
    ok: true,
    tell: (changed && changeMessage(after, studioNow())) || undefined,
  };
}

export type EditBookingState = {
  error?: string;
  saved?: string;
  /** A message for the client, when it's something they'd notice. */
  tell?: ChangeMessage;
};

/** Changes an appointment's date, start time, price and notes. */
export async function editAppointment(
  prev: EditBookingState,
  formData: FormData,
): Promise<EditBookingState> {
  await requireAdmin();

  const id = Number(formData.get("id"));
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const duration = Number(formData.get("duration"));
  const price = Number(formData.get("price"));
  const notes = String(formData.get("notes") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) return { error: "Invalid appointment." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick a date." };
  if (!/^\d{2}:\d{2}$/.test(time)) return { error: "Pick a start time." };
  if (!Number.isInteger(duration) || duration < 5) {
    return { error: "Length has to be at least 5 minutes." };
  }
  // A whole day is the most an appointment can sensibly run.
  if (duration > 480) return { error: "That length is over eight hours." };
  if (!Number.isInteger(price) || price < 0) {
    return { error: "Price has to be a whole number of dollars." };
  }
  // Guards a slipped decimal point, which would skew what she's owed.
  if (price > 10000) return { error: "That price looks too high." };
  if (notes.length > 1000) return { error: "That note is too long." };

  const before = getBookingById(id);
  const result = updateBooking(id, date, time, duration, price, notes || null);
  // Keeps the offer to tell them about an earlier save.
  if (!result.ok) return { error: result.error, tell: prev.tell };

  revalidatePath("/admin");
  const after = getBookingById(id);
  // Still offered after a second save, in case the first wasn't sent.
  const changed =
    before && after && (prev.tell || clientWouldNotice(before, after));
  return {
    tell: (changed && changeMessage(after, studioNow())) || undefined,
    saved: `Saved. ${formatDateLong(date)} at ${formatTime12(parseTime(time))}, ${duration} min, $${price}.`,
  };
}

export type AddClientState = { error?: string; added?: string };

export async function addClient(
  _prev: AddClientState,
  formData: FormData,
): Promise<AddClientState> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!name) return { error: "Add a name." };
  if (!email && !phone) {
    return { error: "Add an email or a phone number so you can reach them." };
  }

  const result = createClient(name, email, phone, notes || null);
  if (!result.ok) return { error: result.error };

  revalidatePath("/admin");
  return { added: `${name} saved to contacts.` };
}

export type SaveNotesState = { error?: string; saved?: string };

/** Notes on a contact, saved from their pop-up after an appointment. */
export async function saveClientNotes(
  _prev: SaveNotesState,
  formData: FormData,
): Promise<SaveNotesState> {
  await requireAdmin();

  const id = Number(formData.get("id"));
  const notes = String(formData.get("notes") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) return { error: "Invalid contact." };
  if (notes.length > 4000) {
    return { error: "These notes are too long to save." };
  }

  const result = updateClientNotes(id, notes || null);
  if (!result.ok) return { error: result.error };

  revalidatePath("/admin");
  return { saved: "Notes saved." };
}

export type SaveLoyaltyState = { error?: string; loyalty?: ClientLoyalty };

/** Her changes to a client's loyalty card: rewards waiting, and stamps. */
export async function saveClientLoyalty(
  prev: SaveLoyaltyState,
  formData: FormData,
): Promise<SaveLoyaltyState> {
  await requireAdmin();

  const [id, ready, stamps] = ["id", "ready", "stamps"].map((k) => Number(formData.get(k)));
  const whole = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
  if (!Number.isInteger(id) || !whole(ready, 9) || !whole(stamps, loyalty.stampsNeeded - 1)) {
    return { ...prev, error: "Those numbers can't be saved. Close this and try again." };
  }

  const saved = setClientLoyalty(id, ready, stamps);
  if (!saved) return { ...prev, error: "That contact no longer exists, or has no email." };

  revalidatePath("/admin");
  return { loyalty: saved };
}

export type SaveClientState = { error?: string; saved?: string };

/** Edits a contact's name, phone, email and notes. */
export async function saveClientDetails(
  _prev: SaveClientState,
  formData: FormData,
): Promise<SaveClientState> {
  await requireAdmin();

  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  // Notes have their own form now. When this one doesn't carry the field,
  // keep what's stored rather than blanking it.
  const rawNotes = formData.get("notes");

  if (!Number.isInteger(id) || id <= 0) return { error: "Invalid contact." };
  if (!name) return { error: "Add a name." };
  if (!email && !phone) {
    return { error: "Add an email or a phone number so you can reach them." };
  }

  const notes =
    rawNotes === null
      ? (getClient(id)?.notes ?? null)
      : String(rawNotes).trim() || null;

  const result = updateClient(id, name, email, phone, notes);
  if (!result.ok) return { error: result.error };

  revalidatePath("/admin");
  return { saved: "Details saved." };
}

/** Removes the contact. Their past bookings are kept. */
export async function removeClient(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid contact.");

  deleteClient(id);
  revalidatePath("/admin");
}

export type SampleDataState = { error?: string; done?: string };

/**
 * Fills the admin with sample contacts, appointments and signed forms, for
 * showing someone how it works. Only ever touches rows on the reserved
 * example.com domain, so real clients can't be caught by either of these.
 */
export async function addSampleData(
  _prev: SampleDataState,
  formData: FormData,
): Promise<SampleDataState> {
  await requireAdmin();

  if (formData.get("confirm") !== "add") {
    return { error: "Something went wrong. Please try again." };
  }

  if (sampleDataLoaded()) {
    return { error: "Sample data is already loaded. Remove it first." };
  }

  const added = loadSampleData();
  revalidatePath("/admin");
  return {
    done: `Added ${added.clients} contacts, ${added.bookings} appointments and ${added.forms} signed forms.`,
  };
}

export async function removeSampleData(
  _prev: SampleDataState,
  formData: FormData,
): Promise<SampleDataState> {
  await requireAdmin();

  // Deleting rows shouldn't happen on a stray POST to the action.
  if (formData.get("confirm") !== "remove") {
    return { error: "Please confirm before removing the sample data." };
  }

  const gone = clearSampleData();
  revalidatePath("/admin");

  if (gone.clients === 0 && gone.bookings === 0) {
    return { error: "There was no sample data to remove." };
  }

  return {
    done: `Removed ${gone.clients} contacts, ${gone.bookings} appointments and ${gone.forms} forms.`,
  };
}

export type BlockTimeState = { error?: string; done?: string };

/** The date, hours and reason shared by blocking time and editing it. */
function readBlockFields(formData: FormData):
  | { ok: true; date: string; start: number | null; end: number | null; reason: string | null; window: string }
  | { ok: false; error: string } {
  const date = String(formData.get("date") ?? "");
  const mode = String(formData.get("mode") ?? "day");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Pick a date." };

  if (mode !== "time") {
    return { ok: true, date, start: null, end: null, reason: reason || null, window: "the whole day" };
  }

  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) {
    return { ok: false, error: "Pick a start and end time." };
  }

  const start = parseTime(from);
  const end = parseTime(to);
  if (end <= start) return { ok: false, error: "The end time must be after the start." };

  return {
    ok: true,
    date,
    start,
    end,
    reason: reason || null,
    window: `${formatTime12(start)} to ${formatTime12(end)}`,
  };
}

/**
 * Blocks a whole day, a window within one, or a run of days. Lives in a
 * pop-up, so problems come back as a message rather than an error page.
 */
export async function blockTime(
  _prev: BlockTimeState,
  formData: FormData,
): Promise<BlockTimeState> {
  await requireAdmin();

  const fields = readBlockFields(formData);
  if (!fields.ok) return { error: fields.error };

  const { date, start, end, reason, window } = fields;
  const until = String(formData.get("until") ?? "");

  // An end date turns this into a run of days, for holidays. The hours, when
  // given, apply to every day in the range.
  if (until && /^\d{4}-\d{2}-\d{2}$/.test(until) && until !== date) {
    const range = blockPeriodRange(date, until, start, end, reason);
    if (!range.ok) return { error: range.error };
    revalidatePath("/admin");
    return {
      done: `Blocked ${window} across ${range.days} day${
        range.days === 1 ? "" : "s"
      }, from ${formatDateLong(date)}.`,
    };
  }

  blockPeriod(date, start, end, reason);
  revalidatePath("/admin");
  return { done: `Blocked ${window} on ${formatDateLong(date)}.` };
}

/** The ids behind one line on the time off page: a day, or a run of them. */
function readIds(formData: FormData): number[] {
  return String(formData.get("ids") ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
}

/** Corrects time off that was entered wrong, a single day or a whole run. */
export async function editBlockedTime(
  _prev: BlockTimeState,
  formData: FormData,
): Promise<BlockTimeState> {
  await requireAdmin();

  const ids = readIds(formData);
  if (ids.length === 0) return { error: "Invalid time off." };

  const fields = readBlockFields(formData);
  if (!fields.ok) return { error: fields.error };

  const { date, start, end, reason, window } = fields;
  const until = String(formData.get("until") ?? "");
  const spansDays = until && /^\d{4}-\d{2}-\d{2}$/.test(until) && until !== date;

  // One day staying one day is a straight update, which keeps its row. Any
  // other shape is rewritten, since the number of days may change.
  if (ids.length === 1 && !spansDays) {
    const result = updateBlockedPeriod(ids[0], date, start, end, reason);
    if (!result.ok) return { error: result.error };
    revalidatePath("/admin");
    return { done: `Now blocking ${window} on ${formatDateLong(date)}.` };
  }

  const result = replaceBlockedGroup(
    ids,
    date,
    spansDays ? until : date,
    start,
    end,
    reason,
  );
  if (!result.ok) return { error: result.error };

  revalidatePath("/admin");
  return {
    done: `Now blocking ${window} across ${result.days} day${
      result.days === 1 ? "" : "s"
    }, from ${formatDateLong(date)}.`,
  };
}

export async function removeBlockedTime(formData: FormData): Promise<void> {
  await requireAdmin();

  // One line on the page can stand for a run of days, so this frees them all.
  const ids = readIds(formData);
  if (ids.length === 0) throw new Error("Invalid entry.");

  unblockPeriods(ids);
  revalidatePath("/admin");
}

export type HoursState = { error?: string; done?: string };

/**
 * Her regular weekly hours. Each day is open (with a start and finish) or
 * closed. Saving changes what the booking calendar offers straight away;
 * appointments already booked are left as they are.
 */
export async function updateHours(
  _prev: HoursState,
  formData: FormData,
): Promise<HoursState> {
  await requireAdmin();

  const names = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  const hours: WeeklyHours = {};

  for (let day = 0; day < 7; day++) {
    if (formData.get(`open-${day}`) !== "on") {
      hours[day] = null;
      continue;
    }
    const open = String(formData.get(`from-${day}`) ?? "");
    const close = String(formData.get(`to-${day}`) ?? "");
    if (!time.test(open) || !time.test(close)) {
      return { error: `Add a start and finish time for ${names[day]}.` };
    }
    if (open >= close) {
      return { error: `${names[day]} finishes before it starts.` };
    }
    hours[day] = { open, close };
  }

  saveHours(hours);
  // The footer, Contact page and booking calendar all show the hours.
  revalidatePath("/", "layout");
  return { done: "Hours saved. The website and booking calendar now use them." };
}

/** Replaces the calendar subscription link; the old one stops working. */
export async function newCalendarLink(): Promise<void> {
  await requireAdmin();
  rotateFeedToken();
  revalidatePath("/admin");
}

/* ── Contact photos ───────────────────────────────────── */

/**
 * Saves a contact's photo. It arrives already shrunk to a small square
 * JPEG by her phone, as a data URL; anything else is refused.
 */
export async function saveContactPhoto(
  clientId: number,
  dataUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { ok: false, error: "That contact no longer exists." };
  }
  const prefix = "data:image/jpeg;base64,";
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(prefix)) {
    return { ok: false, error: "That photo couldn't be read. Try another." };
  }
  const jpeg = Buffer.from(dataUrl.slice(prefix.length), "base64");
  // A real JPEG starts FF D8 FF.
  if (jpeg.length < 100 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg[2] !== 0xff) {
    return { ok: false, error: "That photo couldn't be read. Try another." };
  }
  if (jpeg.length > MAX_PHOTO_BYTES) {
    return { ok: false, error: "That photo is too large." };
  }
  if (!getClient(clientId)) {
    return { ok: false, error: "That contact no longer exists." };
  }
  setClientPhoto(clientId, jpeg);
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteContactPhoto(clientId: number): Promise<void> {
  await requireAdmin();
  if (!Number.isInteger(clientId) || clientId <= 0) return;
  removeClientPhoto(clientId);
  revalidatePath("/admin");
}
