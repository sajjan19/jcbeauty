/**
 * Runs once when the server starts. Sets up the automatic client emails
 * (reminders the day before, aftercare after): every 10 minutes the server
 * calls its own /api/cron/emails, which works out what's due.
 *
 * It also refreshes every page once, right after starting: they're built
 * without her saved prices, hours and photos, which only the live server has.
 *
 * Calling over HTTP rather than directly keeps the email code inside the
 * app, where it can use its database and settings as normal.
 *
 * Railway runs one always-on server, so one timer. Skipped without
 * ADMIN_SECRET, since the endpoint would refuse anyway.
 */
const EVERY_MS = 10 * 60_000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return;

  const flag = globalThis as typeof globalThis & { __jcEmailTimer?: boolean };
  if (flag.__jcEmailTimer) return;
  flag.__jcEmailTimer = true;

  const port = process.env.PORT ?? "3100";
  const run = () =>
    fetch(`http://127.0.0.1:${port}/api/cron/emails`, {
      method: "POST",
      headers: { "x-cron-key": secret },
    })
      .then(async (res) => {
        if (!res.ok) console.error("Scheduled emails:", res.status);
        else {
          const sent = (await res.json()) as { reminders: number; aftercare: number };
          if (sent.reminders || sent.aftercare) {
            console.log("Scheduled emails sent:", sent);
          }
        }
      })
      .catch((err) => console.error("Scheduled emails failed:", err));

  // Tried until the server is up, so visitors see the built copy only briefly.
  const refresh = (triesLeft: number) =>
    fetch(`http://127.0.0.1:${port}/api/cron/refresh`, {
      method: "POST",
      headers: { "x-cron-key": secret },
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
      })
      .catch((err) => {
        if (triesLeft > 0) setTimeout(() => refresh(triesLeft - 1), 1000);
        else console.error("Refreshing the pages failed:", err);
      });
  setTimeout(() => refresh(30), 500);

  // First run shortly after start, once the server is accepting requests.
  setTimeout(run, 60_000);
  setInterval(run, EVERY_MS);
}
