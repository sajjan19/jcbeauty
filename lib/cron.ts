import "server-only";

import crypto from "node:crypto";

/** Whether `x-cron-key` matches ADMIN_SECRET, so nobody else can call it. */
export function isCron(request: Request): boolean {
  const secret = Buffer.from(process.env.ADMIN_SECRET ?? "");
  const given = Buffer.from(request.headers.get("x-cron-key") ?? "");
  return (
    secret.length > 0 &&
    given.length === secret.length &&
    crypto.timingSafeEqual(given, secret)
  );
}
