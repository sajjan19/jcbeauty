import { studioNow } from "@/lib/time";
import { clientOffers } from "@/lib/promotions";
import type { Metadata } from "next";
import { getService } from "@/lib/content";
import {
  findClientByContact,
  firstBookableDate,
  lastBookableDate,
} from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { loyalty, loyaltyFor } from "@/lib/loyalty";
import { PageHeader } from "@/components/page-header";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description:
    "Choose your brow, lash or skin service, pick a time that works and request your appointment.",
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  // Deep links from the services page arrive as ?service=slug.
  const params = await searchParams;
  const raw = params.service;
  const requested = Array.isArray(raw) ? raw[0] : raw;
  const initialService = requested && getService(requested) ? requested : null;

  // Signed-in clients skip the "been before?" step and arrive filled in.
  const email = await getClientEmail();
  const client = email ? findClientByContact(email) : null;
  const account = email
    ? {
        name: client?.name ?? "",
        email,
        phone: client?.phone ?? "",
        reward: loyaltyFor(email).rewardReady ? loyalty.reward : 0,
      }
    : null;

  return (
    <>
      <PageHeader eyebrow="Booking" title="Book an appointment." />

      <section className="section-sm">
        <div className="container">
          <BookingFlow
            initialService={initialService}
            account={account}
            minDate={firstBookableDate()}
            maxDate={lastBookableDate()}
            offers={clientOffers(studioNow().date)}
          />
        </div>
      </section>
    </>
  );
}
