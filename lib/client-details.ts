import "server-only";

import { createClient, findClientByContact, updateClient } from "./bookings";
import { db } from "./db";

/** What a client keeps on file about themselves, from their Account page. */
export type ClientCare = { allergies: string; preferences: string };

export function getCare(email: string): ClientCare {
  const row = db
    .prepare(
      `SELECT allergies, preferences FROM clients WHERE LOWER(email) = LOWER(?) AND email <> ''`,
    )
    .get(email.trim()) as ClientCare | undefined;
  return row ?? { allergies: "", preferences: "" };
}

/** Everyone who has written something, by lower-case email, for the admin. */
export function allCare(): Record<string, ClientCare> {
  const rows = db
    .prepare(
      `SELECT LOWER(email) AS email, allergies, preferences FROM clients
       WHERE email <> '' AND (allergies <> '' OR preferences <> '')`,
    )
    .all() as (ClientCare & { email: string })[];
  return Object.fromEntries(
    rows.map((r) => [r.email, { allergies: r.allergies, preferences: r.preferences }]),
  );
}

export function saveCare(email: string, care: ClientCare): boolean {
  return (
    db
      .prepare(
        `UPDATE clients SET allergies = ?, preferences = ? WHERE LOWER(email) = LOWER(?) AND email <> ''`,
      )
      .run(care.allergies, care.preferences, email.trim()).changes === 1
  );
}

type Result = { ok: true } | { ok: false; error: string };

const notesOf = (id: number) =>
  (db.prepare(`SELECT notes FROM clients WHERE id = ?`).get(id) as { notes: string | null }).notes;

/** Changes the signed-in client's own name and phone number. */
export function saveOwnDetails(email: string, name: string, phone: string): Result {
  const client = findClientByContact(email);
  if (!client) return createClient(name, email, phone, null);
  // Japman's own notes on them are kept as they are.
  return updateClient(client.id, name, client.email, phone, notesOf(client.id));
}

/**
 * Moves a client to a new email they've proved is theirs: their file,
 * appointments, signed forms, notifications and signed-in devices.
 */
export function moveToEmail(from: string, to: string): Result {
  const taken = {
    ok: false as const,
    error: "That email already has an account. Message Japman and she'll join them together.",
  };
  return db.transaction((): Result => {
    if (findClientByContact(to)) return taken;
    // Someone else's bookings under it, even without a contact.
    if (db.prepare(`SELECT 1 FROM bookings WHERE LOWER(email) = LOWER(?)`).get(to)) return taken;
    const client = findClientByContact(from);
    if (client) {
      const moved = updateClient(client.id, client.name, to, client.phone, notesOf(client.id));
      if (!moved.ok) return taken;
    }
    for (const table of ["client_sessions", "push_subscriptions", "intake_forms"]) {
      db.prepare(`UPDATE ${table} SET email = ? WHERE LOWER(email) = LOWER(?)`).run(to, from);
    }
    return { ok: true };
  })();
}
