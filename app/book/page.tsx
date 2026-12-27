import { studioNow } from "@/lib/time";
import { clientOffers } from "@/lib/promotions";
import type { Metadata } from "next";
import { getBusiness, offeredServices } from "@/lib/site-content";
import {
  findClientByContact,
  firstBookableDate,
  lastBookableDate,
  MAX_SERVICES_PER_VISIT,
} from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { cookies } from "next/headers";
import { rewardsFor } from "@/lib/loyalty";
import { referralAmount, senderOf } from "@/lib/referrals";
import { PageHeader } from "@/components/page-header";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description:
    "Choose your brow, lash or skin service, pick a time that works and request your appointment.",
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  // Deep links from the services page arrive as ?service=slug, and "same as
  // last time" can name several.
  const params = await searchParams;
  const requested = [params.service ?? []].flat();
  const services = offeredServices();
  const initialServices = [...new Set(requested)]
    .filter((slug) => services.some((s) => s.slug === slug))
    .slice(0, MAX_SERVICES_PER_VISIT);

  // Signed-in clients skip the "been before?" step and arrive filled in.
  const email = await getClientEmail();
  const client = email ? findClientByContact(email) : null;
  const account = email
    ? {
        name: client?.name ?? "",
        email,
        phone: client?.phone ?? "",
        rewards: rewardsFor(email),
      }
    : null;

  const { phone, payTo } = getBusiness();

  // Came through a friend's link, now or in the last month (see proxy.ts).
  const code = [params.friend ?? []].flat()[0] ?? (await cookies()).get("jc_friend")?.value;
  const amount = referralAmount();
  const friend = !account && code && amount > 0 && senderOf(code) ? { code, amount } : null;

  return (
    <>
      <PageHeader title="Book an appointment." compact />

      <section className="section-sm">
        <div className="container">
          <BookingFlow
            services={services}
            contact={{ phone, payTo }}
            initialServices={initialServices}
            friend={friend}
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
