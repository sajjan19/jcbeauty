"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isValidVisitSignature } from "@/lib/visit-link";

/** "Yes, I'll be there": notes it on the booking for her admin. */
export async function confirmVisit(reference: string, signature: string) {
  if (!isValidVisitSignature(reference, signature)) return;
  db.prepare(
    `UPDATE bookings SET client_confirmed_at = ?
     WHERE (reference = ? OR visit_id = ?)
       AND status = 'confirmed' AND client_confirmed_at IS NULL`,
  ).run(Date.now(), reference, reference);
  revalidatePath("/admin");
  redirect(
    `/visit/${encodeURIComponent(reference)}?s=${encodeURIComponent(signature)}&done=1`,
  );
}
