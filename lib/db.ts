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
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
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

  return db;
}

export const db = globalThis.__jcBeautyDb ?? connect();

if (process.env.NODE_ENV !== "production") {
  globalThis.__jcBeautyDb = db;
}
