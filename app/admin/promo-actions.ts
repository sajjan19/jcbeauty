"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { allServices } from "@/lib/site-content";
import {
  claimAnnouncement,
  createPromotion,
  deletePromotion,
  changePromotionEnd,
  endPromotion,
  listPromotions,
  promoServices,
  promoValue,
  slugsOf,
} from "@/lib/promotions";
import { pushConfigured, sendPushToAll } from "@/lib/push";
import { MAX_REFERRAL, saveReferralAmount } from "@/lib/referrals";
import { addDays, formatDateShort, studioNow } from "@/lib/time";

export type OfferFormState = { error?: string; done?: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** What sending a friend is worth to each of them. 0 turns it off. */
export async function saveReferral(amount: number): Promise<string | null> {
  await requireAdmin();
  if (!Number.isInteger(amount) || amount < 0 || amount > MAX_REFERRAL) {
    return `Enter a whole number of dollars, up to $${MAX_REFERRAL}.`;
  }
  saveReferralAmount(amount);
  revalidatePath("/admin");
  return null;
}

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
  const known = new Set(allServices().map((s) => s.slug));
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

/** Gives an offer a new last day. Returns what's wrong, or null when saved. */
export async function extendOffer(id: number, ends: string): Promise<string | null> {
  await requireAdmin();
  if (!Number.isInteger(id) || typeof ends !== "string") return "That offer wasn't found.";
  const error = changePromotionEnd(id, ends, studioNow().date);
  if (error) return error;
  revalidatePath("/admin");
  revalidatePath("/services");
  revalidatePath("/book");
  return null;
}

/** Removes an offer from the list. Bookings that used it keep their price. */
export async function removeOffer(id: number): Promise<void> {
  await requireAdmin();
  if (!Number.isInteger(id)) return;
  deletePromotion(id);
  revalidatePath("/admin");
  revalidatePath("/services");
}

/** Notifies every client who has notifications on about an offer, once. */
export async function announceOffer(id: number): Promise<void> {
  await requireAdmin();
  const offer = listPromotions().find((p) => p.id === id);
  if (!offer || offer.ends < studioNow().date || !pushConfigured()) return;
  if (!claimAnnouncement(id)) return;

  const slugs = slugsOf(offer);
  await sendPushToAll({
    title: offer.title,
    body: `${promoValue(offer)} ${promoServices(offer)}, for appointments until ${formatDateShort(offer.ends)}. Tap to book.`,
    url: slugs.length === 1 ? `/book?service=${slugs[0]}` : "/book",
    tag: `offer-${id}`,
  });
  revalidatePath("/admin");
}
