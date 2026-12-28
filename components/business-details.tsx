import { getHours } from "@/lib/hours";
import { getBusiness, getGallery, offeredServices } from "@/lib/site-content";
import { SITE_URL } from "@/lib/site-url";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * The business in the form search engines read (schema.org), with the same
 * hours, prices and phone number the site shows. Nothing is drawn.
 *
 * The street address is private, so only the city is given. Pick fields one
 * at a time here; never spread the whole business object in.
 */
export function BusinessDetails() {
  const business = getBusiness();
  const hours = getHours();

  const details = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    "@id": `${SITE_URL}/#business`,
    name: business.name,
    description: business.description,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/site-512.png`,
    image: getGallery()
      .slice(0, 3)
      .map((item) => new URL(item.src, SITE_URL).href),
    ...(business.phone && {
      telephone: `+1${business.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`,
    }),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Vancouver",
      addressRegion: "BC",
      addressCountry: "CA",
    },
    areaServed: { "@type": "City", name: "Vancouver" },
    founder: {
      "@type": "Person",
      name: business.artist,
      jobTitle: "Esthetician",
    },
    sameAs: [business.instagramUrl],
    openingHoursSpecification: DAYS.flatMap((day, i) => {
      const open = hours[i];
      return open
        ? [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: day,
              opens: open.open,
              closes: open.close,
            },
          ]
        : [];
    }),
    makesOffer: offeredServices().map((service) => ({
      "@type": "Offer",
      price: service.price,
      priceCurrency: "CAD",
      itemOffered: {
        "@type": "Service",
        name: service.name,
        description: service.summary,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(details).replace(/</g, "\\u003c"),
      }}
    />
  );
}
