"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { services } from "@/lib/content";
import { createPromotion, deletePromotion, endPromotion } from "@/lib/promotions";
import { addDays, studioNow } from "@/lib/time";

export type OfferFormState = { error?: string; done?: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Saves a new offer from the Offers tab. */
export async function saveOffer(
  _prev: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();
  const kind = String(formData.get("kind") ?? "amount");
  const value = Number(formData.get("value"));
  const starts = String(formData.get("starts") ?? "");
  const ends = String(formData.get("ends") ?? "");
  const known = new Set(services.map((s) => s.slug));
  const chosen = formData
    .getAll("services")
    .map(String)
    .filter((slug) => known.has(slug));

  if (!title) return { error: "Give the offer a name clients will see." };
  if (title.length > 60) return { error: "Keep the name under 60 characters." };
  if (details.length > 200) return { error: "Keep the small print under 200 characters." };
  if (!Number.isInteger(value) || value <= 0) {
    return { error: "Enter how much off, as a whole number." };
  }
  if (kind === "percent" && value > 100) {
    return { error: "A percentage can't be more than 100." };
  }
  if (kind === "amount" && value > 500) {
    return { error: "That's more than any service costs." };
  }
  if (!DATE_RE.test(starts) || !DATE_RE.test(ends)) {
    return { error: "Pick the first and last day of the offer." };
  }
  if (ends < starts) return { error: "The last day is before the first day." };
  if (ends < studioNow().date) return { error: "That offer would already be over." };

  createPromotion({
    title,
    details,
    amount: kind === "amount" ? value : 0,
    percent: kind === "percent" ? value : 0,
    services: chosen,
    starts,
    ends,
  });
  revalidatePath("/admin");
  revalidatePath("/services");
  revalidatePath("/book");
  return { done: `“${title}” is saved.` };
}

/** Stops an offer today. Appointments already booked with it keep it. */
export async function stopOffer(id: number): Promise<void> {
  await requireAdmin();
  if (!Number.isInteger(id)) return;
  endPromotion(id, addDays(studioNow().date, -1));
  revalidatePath("/admin");
  revalidatePath("/services");
}

/** Removes an offer from the list. Bookings that used it keep their price. */
export async function removeOffer(id: number): Promise<void> {
  await requireAdmin();
  if (!Number.isInteger(id)) return;
  deletePromotion(id);
  revalidatePath("/admin");
  revalidatePath("/services");
}
