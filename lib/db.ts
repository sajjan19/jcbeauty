import "server-only";

import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * A single SQLite file holds every booking. For a one-artist studio this is
 * plenty — it's fast, needs no separate service, and the whole database is one
 * file you can copy as a backup.
 *
 * Set DATABASE_PATH in the environment to move it (useful on hosts with a
 * mounted disk). Defaults to ./data/jcbeauty.db.
 */

const dbPath =
  process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "jcbeauty.db");

declare global {
  // Reused across hot reloads in development so we don't open a new handle
  // on every file change.
  var __jcBeautyDb: Database.Database | undefined;
}

function connect(): Database.Database {
  // `next build` loads this in several workers at once. On a fresh checkout
  // they'd all create the same file together and one would fail with
  // "database is locked", failing the build. A build needs no real bookings,
  // so each gets an empty database of its own; pages refresh once it's live.
  const building = process.env.NEXT_PHASE === "phase-production-build";
  if (!building) fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(building ? ":memory:" : dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      reference        TEXT    NOT NULL UNIQUE,
      service_slug     TEXT    NOT NULL,
      service_name     TEXT    NOT NULL,
      price            INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      date             TEXT    NOT NULL,
      start_minutes    INTEGER NOT NULL,
      end_minutes      INTEGER NOT NULL,
      client_name      TEXT    NOT NULL,
      email            TEXT    NOT NULL,
      phone            TEXT    NOT NULL,
      notes            TEXT,
      first_time       INTEGER NOT NULL DEFAULT 0,
      status           TEXT    NOT NULL DEFAULT 'pending',
      created_at       TEXT    NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_date
      ON bookings (date, status);

    -- A row with NULL start/end blocks the whole day. Otherwise it blocks
    -- just that window, so she can work part of a day.
    CREATE TABLE IF NOT EXISTS blocked_periods (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      date          TEXT NOT NULL,
      start_minutes INTEGER,
      end_minutes   INTEGER,
      reason        TEXT,
      created_at    TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_blocked_periods_date
      ON blocked_periods (date);

    -- Her address book. Kept separate from bookings so a client can be added
    -- before they've booked, and removed without erasing their history.
    CREATE TABLE IF NOT EXISTS clients (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      email      TEXT NOT NULL DEFAULT '',
      phone      TEXT NOT NULL DEFAULT '',
      notes      TEXT,
      created_at TEXT NOT NULL
    );

    -- Partial, so several contacts without an email don't collide.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_email
      ON clients (LOWER(email)) WHERE email <> '';

    -- Signed intake and consent forms. One per client per service: the
    -- questions differ between a tint and a lash lift, so a returning client
    -- booking something new signs again.
    --
    -- Rows are never updated or deleted in normal use. A signature is a
    -- record of what someone agreed to on a date, and editing it after the
    -- fact would make it worthless.
    CREATE TABLE IF NOT EXISTS intake_forms (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name   TEXT NOT NULL,
      email         TEXT NOT NULL,
      phone         TEXT NOT NULL DEFAULT '',
      service_slug  TEXT NOT NULL,
      service_name  TEXT NOT NULL,
      answers       TEXT NOT NULL,
      consents      TEXT NOT NULL,
      photo_consent INTEGER NOT NULL DEFAULT 0,
      signature     TEXT NOT NULL,
      signed_at     TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_intake_email
      ON intake_forms (LOWER(email));

    -- One-time sign-in codes emailed to clients. Only a hash is kept, and
    -- each code expires after a few minutes and a few wrong guesses.
    CREATE TABLE IF NOT EXISTS login_codes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      email      TEXT    NOT NULL,
      code_hash  TEXT    NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts   INTEGER NOT NULL DEFAULT 0,
      used       INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_login_codes_email
      ON login_codes (email, created_at);

    -- Wrong admin passwords in the last hour (lib/login-limit.ts).
    CREATE TABLE IF NOT EXISTS admin_login_misses (
      connection TEXT    NOT NULL,
      at         INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_admin_login_misses_at
      ON admin_login_misses (at);

    -- Signed-in clients. The cookie holds a random token and only its hash
    -- is stored, so a copy of the database can't be used to sign in.
    -- Sessions don't expire here: clients stay signed in until they sign
    -- out (the cookie itself is renewed on every visit).
    CREATE TABLE IF NOT EXISTS client_sessions (
      token_hash TEXT    PRIMARY KEY,
      email      TEXT    NOT NULL,
      created_at INTEGER NOT NULL,
      last_seen  INTEGER NOT NULL
    );

    -- Which automatic emails each booking has had (reminder, aftercare), so
    -- none is ever sent twice.
    CREATE TABLE IF NOT EXISTS booking_emails (
      booking_id INTEGER NOT NULL,
      kind       TEXT    NOT NULL,
      sent_at    INTEGER NOT NULL,
      PRIMARY KEY (booking_id, kind)
    );

    -- Settings she changes in the admin, one JSON value per key (her
    -- weekly hours).
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Added after the first release. SQLite has no "ADD COLUMN IF NOT EXISTS",
  // so check before adding rather than letting it throw.
  const bookingColumns = db
    .prepare(`PRAGMA table_info(bookings)`)
    .all() as { name: string }[];

  if (!bookingColumns.some((c) => c.name === "cancel_reason")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN cancel_reason TEXT`);
  }

  // Dollars off the price, e.g. the loyalty reward on every 6th visit.
  if (!bookingColumns.some((c) => c.name === "discount")) {
    db.exec(
      `ALTER TABLE bookings ADD COLUMN discount INTEGER NOT NULL DEFAULT 0`,
    );
  }

  // When the client tapped "Yes, I'll be there" in their reminder email.
  if (!bookingColumns.some((c) => c.name === "client_confirmed_at")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN client_confirmed_at INTEGER`);
  }

  // Services booked together, back to back: they share the first one's
  // reference here. Null for a single-service booking.
  if (!bookingColumns.some((c) => c.name === "visit_id")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN visit_id TEXT`);
  }

  // Which offer gave the discount (null: the loyalty reward, or none), and
  // the offer's name at the time. See lib/promotions.ts.
  if (!bookingColumns.some((c) => c.name === "promo_id")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN promo_id INTEGER`);
  }
  if (!bookingColumns.some((c) => c.name === "discount_note")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN discount_note TEXT`);
  }

  // When Japman ticked that the deposit had arrived (ms); null until then.
  if (!bookingColumns.some((c) => c.name === "deposit_paid_at")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN deposit_paid_at INTEGER`);
  }

  // What the client really paid, tip and all, when that isn't the price
  // (lib/paid.ts); null means as priced.
  if (!bookingColumns.some((c) => c.name === "paid_total")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN paid_total INTEGER`);
  }

  // The day Japman texted them to come back, kept on the visit it was about:
  // once they've been in again, that visit is a new one with no mark.
  if (!bookingColumns.some((c) => c.name === "rebook_texted_on")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN rebook_texted_on TEXT`);
  }

  // Refer a friend (lib/referrals.ts): the client who sent this person, on
  // their first booking, and what both were promised. discount_kind tells a
  // friend's or thank-you discount from the loyalty reward (null).
  if (!bookingColumns.some((c) => c.name === "referred_by")) {
    db.exec(`ALTER TABLE bookings ADD COLUMN referred_by INTEGER`);
    db.exec(`ALTER TABLE bookings ADD COLUMN referral_amount INTEGER`);
    db.exec(`ALTER TABLE bookings ADD COLUMN discount_kind TEXT`);
  }

  // What a client writes about themselves on their Account page, and the
  // code in their refer-a-friend link.
  const clientColumns = db.prepare(`PRAGMA table_info(clients)`).all() as { name: string }[];
  if (!clientColumns.some((c) => c.name === "allergies")) {
    db.exec(`ALTER TABLE clients ADD COLUMN allergies TEXT NOT NULL DEFAULT ''`);
    db.exec(`ALTER TABLE clients ADD COLUMN preferences TEXT NOT NULL DEFAULT ''`);
    db.exec(`ALTER TABLE clients ADD COLUMN referral_code TEXT`);
  }
  // Stamps Japman added to (or took off) a client's loyalty card by hand.
  if (!clientColumns.some((c) => c.name === "loyalty_extra")) {
    db.exec(`ALTER TABLE clients ADD COLUMN loyalty_extra INTEGER NOT NULL DEFAULT 0`);
  }

  // Clients asking to move or cancel an appointment. See
  // lib/change-requests.ts.
  db.exec(`
    CREATE TABLE IF NOT EXISTS change_requests (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id  INTEGER NOT NULL,
      kind        TEXT NOT NULL,
      from_date   TEXT NOT NULL,
      from_start  INTEGER NOT NULL,
      to_date     TEXT,
      to_start    INTEGER,
      reason      TEXT NOT NULL DEFAULT '',
      late        INTEGER NOT NULL DEFAULT 0,
      status      TEXT NOT NULL DEFAULT 'open',
      created_at  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS change_requests_open
      ON change_requests (status, booking_id);
  `);

  // Photos added in the admin for the website, as finished JPEGs, and the
  // gallery entries that use them. See lib/site-content.ts.
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_photos (
      id          TEXT PRIMARY KEY,
      data        BLOB NOT NULL,
      small       BLOB,
      created_at  INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gallery_items (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      caption       TEXT NOT NULL,
      service_slug  TEXT NOT NULL,
      after_id      TEXT NOT NULL,
      before_id     TEXT,
      created_at    INTEGER NOT NULL
    );
    -- Each email and notification to a client about an appointment.
    CREATE TABLE IF NOT EXISTS message_log (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id  INTEGER NOT NULL,
      channel     TEXT NOT NULL,
      kind        TEXT NOT NULL,
      error       TEXT,
      sent_at     INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS message_log_booking
      ON message_log (booking_id, channel, kind);
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS promotions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      details     TEXT NOT NULL DEFAULT '',
      amount      INTEGER NOT NULL DEFAULT 0,
      percent     INTEGER NOT NULL DEFAULT 0,
      services    TEXT NOT NULL DEFAULT '',
      starts      TEXT NOT NULL,
      ends        TEXT NOT NULL,
      created_at  INTEGER NOT NULL
    )
  `);

  // When Japman last sent a notification about an offer (null: never).
  const promoColumns = db.prepare(`PRAGMA table_info(promotions)`).all() as { name: string }[];
  if (!promoColumns.some((c) => c.name === "announced_at")) {
    db.exec(`ALTER TABLE promotions ADD COLUMN announced_at INTEGER`);
  }

  // Phones that said yes to notifications, one row per phone. See lib/push.ts.
  db.exec(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint    TEXT PRIMARY KEY,
      email       TEXT NOT NULL,
      p256dh      TEXT NOT NULL,
      auth        TEXT NOT NULL,
      created_at  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS push_subscriptions_email ON push_subscriptions (email);
  `);

  // First run after this table appeared: seed it from whoever has booked.
  const clientCount = db
    .prepare(`SELECT COUNT(*) AS n FROM clients`)
    .get() as { n: number };

  if (clientCount.n === 0) {
    db.exec(`
      INSERT INTO clients (name, email, phone, created_at)
        SELECT MAX(client_name), MAX(email), MAX(phone), MIN(created_at)
        FROM bookings
        WHERE email <> ''
        GROUP BY LOWER(email);
    `);
  }

  // Carry over any whole-day blocks from the original table, then retire it.
  const legacy = db
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'blocked_dates'`,
    )
    .get();

  if (legacy) {
    db.exec(`
      INSERT INTO blocked_periods (date, start_minutes, end_minutes, reason, created_at)
        SELECT date, NULL, NULL, reason, created_at FROM blocked_dates;
      DROP TABLE blocked_dates;
    `);
  }

  // A contact's photo, kept apart so listing contacts stays light. Goes
  // when the contact does.
  db.exec(`
    CREATE TABLE IF NOT EXISTS client_photos (
      client_id  INTEGER PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
      data       BLOB    NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  backfillContacts(db);

  return db;
}

/**
 * Once: puts everyone who has ever booked into the contact book, by email,
 * or by phone number when they gave no email. New bookings add themselves
 * from then on. Only once, so a contact she deletes stays deleted.
 */
function backfillContacts(db: Database.Database): void {
  const done = db
    .prepare(`SELECT 1 FROM settings WHERE key = 'contacts_backfilled'`)
    .get();
  if (done) return;

  const digits = (p: string) =>
    (p ?? "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "").slice(-10);

  const contacts = db
    .prepare(`SELECT email, phone FROM clients`)
    .all() as { email: string; phone: string }[];
  const emails = new Set(contacts.map((c) => c.email.trim().toLowerCase()));
  const phones = new Set(contacts.map((c) => digits(c.phone)));

  // Newest first, so each person goes in with their latest name and number.
  const bookings = db
    .prepare(
      `SELECT client_name, email, phone, created_at FROM bookings
       ORDER BY created_at DESC`,
    )
    .all() as {
    client_name: string;
    email: string;
    phone: string;
    created_at: string;
  }[];

  const insert = db.prepare(
    `INSERT INTO clients (name, email, phone, created_at) VALUES (?, ?, ?, ?)`,
  );

  db.transaction(() => {
    for (const b of bookings) {
      const email = b.email.trim();
      const phone = digits(b.phone);
      if (email && emails.has(email.toLowerCase())) continue;
      if (phone.length === 10 && phones.has(phone)) continue;
      if (!email && phone.length < 10) continue;
      insert.run(b.client_name.trim(), email, b.phone.trim(), b.created_at);
      if (email) emails.add(email.toLowerCase());
      if (phone) phones.add(phone);
    }
    db.prepare(
      `INSERT INTO settings (key, value) VALUES ('contacts_backfilled', ?)`,
    ).run(new Date().toISOString());
  })();
}

export const db = globalThis.__jcBeautyDb ?? connect();

if (process.env.NODE_ENV !== "production") {
  globalThis.__jcBeautyDb = db;
}
