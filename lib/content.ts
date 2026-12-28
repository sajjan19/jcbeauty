/**
 * ─────────────────────────────────────────────────────────────
 *  EDIT THIS FILE TO CHANGE THE SITE.
 *
 *  Everything a non-developer would want to change lives here:
 *  business details, services, prices, hours, and policy text.
 *  Nothing else needs to be touched.
 *
 *  Japman changes prices, lengths, contact details, her bio and the
 *  gallery herself in the admin. What she has saved there wins over
 *  what's here (lib/site-content.ts).
 *
 *  Anything marked TODO is a placeholder — swap in the real value.
 * ─────────────────────────────────────────────────────────────
 */

export const business = {
  name: "JC Beauty",
  artist: "Japman Chera",
  tagline: "Vancouver Esthetician",
  /** Shown in the hero, under the headline. */
  intro:
    "Skin, brows and lashes, cared for one client at a time in a private Vancouver studio.",
  /**
   * The longer version, for search results and link previews only. Those
   * want a fuller sentence than the page itself does.
   */
  description:
    "Certified Vancouver esthetician offering brow lamination, threading, tinting, Korean lash lifts, microneedling and nano infusion. Fuller, softer, more defined brows, tailored to your face.",
  /** The one-liner beside the logo in the footer. */
  footerLine:
    "A certified esthetician for skin, brows and lashes, in a private Vancouver studio by appointment only.",
  city: "Vancouver, BC",

  /**
   * Set `showAddress` back to true to publish the street address again —
   * the contact page swaps the area note for the address and a map, and the
   * calendar invite carries the full address rather than the area.
   */
  showAddress: false,
  /** How far the public location goes: enough to place her, no doorstep. */
  area: "South Vancouver, BC",
  street: "8138 Prince Edward Street",
  address: "8138 Prince Edward Street, Vancouver, BC",
  addressNote: "The exact address is sent once your appointment is confirmed.",
  /**
   * How to find the studio on the day. Sent with the address (confirmation
   * email and calendar invite), never shown on the site.
   */
  arrival: "Please come to the laneway at the back of the house.",

  instagram: "jcbeauty.van",
  instagramUrl: "https://www.instagram.com/jcbeauty.van/",

  email: "japman_chera@hotmail.com",
  /** Display format. The tel: link is derived from the digits. */
  phone: "(604) 396-3072" as string | null,
};

/** A `tel:` href built from whatever digits are in a phone number. */
export function phoneHref(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  return `tel:+1${digits}`;
}

/** Opens the studio address in whichever maps app the device prefers. */
export function mapsUrl(): string {
  return `https://maps.google.com/?q=${encodeURIComponent(business.address)}`;
}

/**
 * Embeddable map of the studio. Uses Google's keyless embed, so there's no
 * API key to manage or bill. If it ever stops working, the official
 * replacement is the Maps Embed API, which does need a (free) key.
 */
export function mapEmbedUrl(): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(
    business.address,
  )}&output=embed`;
}

/**
 * Services offered.
 *
 * `durationMinutes` drives the booking calendar — a 60 minute service
 * only offers slots with 60 free minutes after them. Keep it accurate.
 *
 * `price` is in whole dollars.
 */
export type ServiceCategory = "brows" | "lashes" | "skin";

/** In the order they're listed on the site. */
export const serviceCategories: { id: ServiceCategory; label: string }[] = [
  { id: "skin", label: "Skin" },
  { id: "brows", label: "Brows" },
  { id: "lashes", label: "Lashes" },
];

export type Service = {
  slug: string;
  name: string;
  category: ServiceCategory;
  price: number;
  durationMinutes: number;
  summary: string;
  details: string[];
  popular?: boolean;
};

/*
 * Prices and appointment lengths are Japman's, from October 2026. Waxing is
 * no longer offered at all, lamination clean-ups included: every brow
 * service is threading only.
 */
export const services: Service[] = [
  {
    slug: "brow-sculpt",
    name: "Brow Sculpt",
    category: "brows",
    price: 20,
    durationMinutes: 30,
    summary:
      "Brow mapping and threading, for a clean shape without any wax.",
    details: [
      "Brows mapped to your facial proportions",
      "Threaded rather than waxed, which suits more sensitive skin",
      "Good on its own as a regular tidy-up",
    ],
  },
  {
    slug: "brow-sculpt-tint",
    name: "Brow Sculpt + Tint",
    category: "brows",
    price: 35,
    durationMinutes: 45,
    summary:
      "Brow mapping and threading, finished with a tint matched to your colouring.",
    details: [
      "Everything in the sculpt, plus a custom tint",
      "Tint shade matched to your hair and skin tone",
      "Tint typically lasts 2 to 4 weeks",
    ],
  },
  {
    slug: "brow-lamination",
    name: "Brow Lamination",
    category: "brows",
    price: 70,
    durationMinutes: 90,
    summary:
      "Brow hairs lifted and set in place, so your brows look fuller and softer.",
    details: [
      "Brows set in a lifted, brushed-up shape",
      "Strays tidied by threading, never wax",
      "Suits sparse or unruly brows particularly well",
      "Results typically last 6 to 8 weeks",
    ],
  },
  {
    slug: "brow-lamination-tint",
    name: "Brow Lamination + Tint",
    category: "brows",
    price: 80,
    durationMinutes: 105,
    summary:
      "A brow lamination plus a tint, for a little more definition.",
    details: [
      "The lift of a lamination, plus a custom tint",
      "Strays tidied by threading, never wax",
      "Most definition of any brow option",
      "Results typically last 6 to 8 weeks",
    ],
  },
  {
    slug: "korean-lash-lift",
    name: "Korean Lash Lift",
    category: "lashes",
    price: 70,
    durationMinutes: 90,
    summary:
      "Your natural lashes, curled upward and set so your eyes look more open. No extensions.",
    details: [
      "Works with your own lashes",
      "No extensions and no daily upkeep",
      "Results typically last 6 to 8 weeks",
      "Keep lashes dry for 24 hours afterwards",
    ],
  },
  {
    slug: "korean-lash-lift-tint",
    name: "Korean Lash Lift + Tint",
    category: "lashes",
    price: 80,
    durationMinutes: 105,
    summary:
      "A lash lift finished with a tint, so your lashes look darker and fuller without mascara.",
    details: [
      "Everything in the lash lift, plus a tint",
      "Darker lashes without daily mascara",
      "Results typically last 6 to 8 weeks",
    ],
  },
  /*
   * Skin. TODO: the summaries and details below are my wording, not
   * Japman's. Worth her reading them, particularly anything that sounds
   * like a promise about results.
   */
  {
    slug: "microneedling-pdrn",
    name: "Microneedling with PDRN",
    category: "skin",
    price: 225,
    durationMinutes: 90,
    summary:
      "Microneedling finished with a PDRN serum, for skin that looks smoother and more even.",
    details: [
      "Fine needles create tiny channels in the skin",
      "PDRN serum applied while those channels are open",
      "Expect some redness for a day or two afterwards",
    ],
  },
  {
    slug: "microneedling-exosomes",
    name: "Microneedling with Exosomes",
    category: "skin",
    price: 275,
    durationMinutes: 90,
    summary:
      "Microneedling finished with an exosome serum, for a brighter, more refreshed look.",
    details: [
      "Fine needles create tiny channels in the skin",
      "Exosome serum applied while those channels are open",
      "Expect some redness for a day or two afterwards",
    ],
  },
  {
    slug: "nano-infusion-pdrn",
    name: "Nano Infusion with PDRN",
    category: "skin",
    price: 150,
    durationMinutes: 90,
    summary:
      "A gentler option than microneedling. A PDRN serum is pressed into the surface of your skin, with no needles.",
    details: [
      "No needles, so little to no downtime",
      "Suits more sensitive skin",
    ],
  },
  {
    slug: "nano-infusion-exosomes",
    name: "Nano Infusion with Exosomes",
    category: "skin",
    price: 175,
    durationMinutes: 90,
    summary:
      "A gentler option than microneedling. An exosome serum is pressed into the surface of your skin, with no needles.",
    details: [
      "No needles, so little to no downtime",
      "Suits more sensitive skin",
    ],
  },
];

/**
 * The steps on /services/brow-lamination, one per picture: as it grows,
 * lifted, tidied, and the result. The pictures are drawn to match, so
 * changing the order or number means changing that page too.
 *
 * TODO: put together from the service descriptions above, not Japman's own
 * account of how she does it. Worth her reading.
 */
export type TreatmentStep = { title: string; text: string };

export const laminationSteps: TreatmentStep[] = [
  {
    title: "Your brows as they grow",
    text: "Natural brow hairs point in different directions, which can leave gaps and make brows look thinner than they are.",
  },
  {
    title: "Lifted and set",
    text: "I brush the hairs up into shape and set them there. It suits sparse or unruly brows particularly well.",
  },
  {
    title: "Tidied by thread",
    text: "I tidy the strays around the shape with thread, never wax.",
  },
  {
    title: "Fuller, softer brows",
    text: "A real client's brow after her lamination. Results typically last 6 to 8 weeks.",
  },
];

/**
 * The same for /services/korean-lash-lift: as they grow, lifted, tinted, and
 * the result. TODO: also from the service descriptions, for Japman to read.
 */
export const lashLiftSteps: TreatmentStep[] = [
  {
    title: "Your lashes as they grow",
    text: "Straight lashes often point down, so even long ones can be hard to see from the front.",
  },
  {
    title: "Lifted and set",
    text: "I curl your own lashes upward and set them in place, with no extensions.",
  },
  {
    title: "Tinted, if you'd like",
    text: "A tint makes your lashes look darker and fuller without mascara.",
  },
  {
    title: "Eyes that look more open",
    text: "A real client's lashes after a Korean lash lift. Results typically last 6 to 8 weeks.",
  },
];

/**
 * The same for /services/microneedling: numbing, the needles, the serum, and
 * the skin repairing. Kept to what the FAQ and service descriptions already
 * say. TODO: for Japman to read.
 */
export const microneedlingSteps: TreatmentStep[] = [
  {
    title: "Numbing cream first",
    text: "It goes on before anything else, to keep you comfortable.",
  },
  {
    title: "Tiny, controlled channels",
    text: "I use fine needles to make tiny channels in your skin. You may feel mild discomfort, warmth or prickling.",
  },
  {
    title: "Serum while they're open",
    text: "I apply your serum: PDRN for smoother, more even-looking skin, or exosomes for a brighter, fresher look.",
  },
  {
    title: "Your skin repairs itself",
    text: "That natural repair supports collagen production. Expect some redness, sensitivity and mild swelling for a day or two.",
  },
];

/** For /services/brow-sculpt. TODO: for Japman to read, like the others. */
export const browSculptSteps: TreatmentStep[] = [
  {
    title: "Mapped to your face",
    text: "I map your brows to your facial proportions first, so the shape suits you.",
  },
  {
    title: "Shaped by thread",
    text: "I thread away the hairs outside that shape. It's gentler on sensitive skin than wax.",
  },
  {
    title: "Tinted, if you'd like",
    text: "Adding a tint is optional. I match the shade to your hair and skin tone, and it typically lasts 2 to 4 weeks.",
  },
  {
    title: "A clean, defined shape",
    text: "A real client's brow after a Brow Sculpt + Tint.",
  },
];

/** For /services/nano-infusion. TODO: for Japman to read, like the others. */
export const nanoInfusionSteps: TreatmentStep[] = [
  {
    title: "Your serum",
    text: "PDRN is chosen for skin that looks smoother and more even, and exosomes for a brighter, more refreshed look.",
  },
  {
    title: "Pressed in, with no needles",
    text: "A tip covered in tiny nano-sized points gently presses the serum in. It's comfortable without numbing.",
  },
  {
    title: "Near the surface",
    text: "It works in the surface of your skin, without breaking it the way microneedling does. That suits more sensitive skin.",
  },
  {
    title: "What it may help with",
    text: "Hydration, glow, dull or tired-looking skin, texture and uneven tone. There's little to no downtime.",
  },
];

/** Services with a page showing how they work. */
export const howItWorks: Record<string, string> = {
  "brow-sculpt": "/services/brow-sculpt",
  "brow-sculpt-tint": "/services/brow-sculpt",
  "brow-lamination": "/services/brow-lamination",
  "brow-lamination-tint": "/services/brow-lamination",
  "korean-lash-lift": "/services/korean-lash-lift",
  "korean-lash-lift-tint": "/services/korean-lash-lift",
  "microneedling-pdrn": "/services/microneedling",
  "microneedling-exosomes": "/services/microneedling",
  "nano-infusion-pdrn": "/services/nano-infusion",
  "nano-infusion-exosomes": "/services/nano-infusion",
};

/**
 * Announced, but not bookable yet. Deliberately separate from `services`:
 * that array feeds the booking engine, so everything in it needs a real
 * price and length. Move an entry across once those are settled.
 */
export type UpcomingService = {
  name: string;
  summary: string;
};

export const comingSoon: UpcomingService[] = [];

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

/**
 * Weekly availability.
 *
 * Times are 24-hour "HH:MM" in the studio's local timezone.
 * Set a day to `null` to close it entirely.
 */
export type DayHours = { open: string; close: string } | null;

export const hours: Record<number, DayHours> = {
  0: { open: "10:00", close: "18:00" }, // Sunday
  1: { open: "10:00", close: "18:00" }, // Monday
  2: { open: "10:00", close: "18:00" }, // Tuesday
  3: { open: "10:00", close: "18:00" }, // Wednesday
  4: { open: "10:00", close: "18:00" }, // Thursday
  5: { open: "10:00", close: "18:00" }, // Friday
  6: { open: "10:00", close: "18:00" }, // Saturday
};

export const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const scheduling = {
  /** Booking slots start every N minutes (e.g. 10:00, 10:15, 10:30…). */
  slotIntervalMinutes: 15,
  /** Clients can't book anything sooner than this many hours from now. */
  minimumNoticeHours: 24,
  /** How far ahead the calendar opens. */
  maximumDaysAhead: 60,
  /** Buffer added after each appointment for cleanup. */
  bufferMinutes: 15,
  /** IANA timezone the studio operates in. Named in calendar invites, where
      the client's phone applies its own, current rules. */
  timezone: "America/Vancouver",
  /** The studio's offset from UTC, in minutes. B.C. has been on permanent
      UTC−7 since November 2026, with no more clock changes. Used for "now"
      on the server, whose built-in time-zone rules predate that change. */
  utcOffsetMinutes: -420,
};

/**
 * Before and aftercare, per kind of service. Shown on the info page, and the
 * list for whatever someone is booking shows at the last booking step.
 *
 * The brow lists are from her PRE-APPT and AFTERCARE Instagram highlights.
 * Wording supplied December 2026.
 */
export type CareGuide = {
  category: ServiceCategory;
  before: string[];
  after: string[];
  /**
   * When to come back, for the aftercare email.
   * TODO: my estimates from standard practice; Japman to check.
   */
  rebook: string;
  /**
   * Weeks after a visit to send the "time for a touch-up?" reminder and show
   * it on their account. TODO: my estimates from the rebook advice above;
   * Japman to check.
   */
  touchUpWeeks: number;
  /** The same advice as `rebook`, as weeks: the soonest and latest to return. */
  comeBackWeeks: [number, number];
  /** "brows", "lashes", "skin": for "Time for a brow touch-up". */
  touchUpName: string;
};

export const careGuides: CareGuide[] = [
  {
    category: "brows",
    before: [
      "Do not tweeze, wax or trim your brows for 3–4 weeks before your appointment.",
      "Avoid retinol, AHAs and exfoliating products for at least 2 weeks before.",
      "You must have been off Accutane for at least 6 months.",
      "Avoid spray tans for 48 hours before and after your appointment.",
      "Treatments are not available if you are pregnant or breastfeeding.",
    ],
    after: [
      "Keep your brows dry for 24 hours.",
      "Avoid steam, saunas and intense workouts for 24 hours.",
      "Apply castor oil every night and gently brush your brows.",
      "Avoid rubbing or touching your brows unnecessarily.",
    ],
    rebook: "Most brow clients come back every 4 to 6 weeks.",
    touchUpWeeks: 5,
    comeBackWeeks: [4, 6],
    touchUpName: "brow touch-up",
  },
  {
    category: "lashes",
    before: [
      "Arrive with clean lashes and no mascara or eye makeup.",
      "Remove contact lenses before your appointment. Bring your case or wear glasses.",
      "Avoid lash lifts or perms for 6 weeks before your appointment.",
      "Treatments are not available if you are pregnant or breastfeeding.",
    ],
    after: [
      "Keep your lashes dry for 24 hours.",
      "Avoid mascara for 24 hours.",
      "Avoid steam, saunas and intense workouts for 24 hours.",
      "Try not to sleep on your face the first night.",
      "Gently brush your lashes upward every morning.",
    ],
    rebook: "A lash lift lasts 6 to 8 weeks, so most clients rebook around then.",
    touchUpWeeks: 7,
    comeBackWeeks: [6, 8],
    touchUpName: "lash lift refresh",
  },
  {
    category: "skin",
    before: [
      "Avoid retinol, exfoliating acids and scrubs for 10 days before your appointment.",
      "Avoid Botox, fillers, chemical peels and laser treatments for 2 weeks before.",
      "Avoid direct sun exposure, tanning beds and self-tanner for 2 weeks before.",
      "If you have a cold sore or active breakout, please message me before your appointment to discuss rescheduling.",
      "You must have been off Accutane for at least 6 months.",
      "Treatments are not available if you are pregnant or breastfeeding.",
    ],
    after: [
      "Avoid makeup for 24 hours.",
      "Avoid sweating, saunas and intense workouts for 48 hours.",
      "Wear SPF daily and avoid direct sun exposure for at least 1 week.",
      "Avoid retinol, acids and exfoliating products for 5–7 days.",
      "Use a gentle cleanser and keep your skin moisturized.",
      "Let any peeling or flaking happen naturally. Do not pick or peel your skin.",
    ],
    rebook:
      "Skin treatments work best as a series, about 4 weeks apart.",
    touchUpWeeks: 4,
    comeBackWeeks: [4, 4],
    touchUpName: "next skin treatment",
  },
];

/** The care guide for whichever kind of service this is. */
export function careGuideFor(slug: string): CareGuide | undefined {
  const service = getService(slug);
  return service && careGuides.find((g) => g.category === service.category);
}

/**
 * The deposit amount, surfaced in the booking flow as well as the info page.
 * Set to null if she ever stops taking deposits.
 */
export const deposit = {
  /** The same on every service, including the $20 sculpt. */
  amount: 10,
  refundable: false,
  /** Where the deposit is sent. Follows her contact address unless changed. */
  etransferEmail: business.email,
};

/**
 * Shown on the info page and at the final booking step, with the address
 * e-transfers go to. `figure` is the one
 * thing to remember, shown large on the info page's cards.
 */
export const policiesFor = (payTo: string) => [
  {
    title: "Deposits",
    figure: `$${deposit.amount}`,
    body: `A non-refundable $${deposit.amount} deposit is required to confirm your appointment.`,
  },
  {
    title: "Late arrivals",
    figure: "15 min",
    body: "A 10-minute grace period is provided. Arrivals more than 15 minutes late will result in cancellation, and the deposit will be forfeited.",
  },
  {
    title: "Cancellations & rescheduling",
    figure: "24 hrs",
    body: "Please provide at least 24 hours' notice to cancel or reschedule. Changes made with less than 24 hours' notice will result in the deposit being forfeited.",
  },
  {
    title: "Payment",
    figure: "Cash or e-transfer",
    body: `Payment can be made by cash or e-transfer to ${payTo}. Please ensure payment is completed before leaving your appointment.`,
  },
];

/**
 * Gallery images.
 *
 * Drop files into /public/gallery/ and list them here.
 * TODO: replace these placeholders with her real before/after photos.
 */
export type GalleryImage = { src: string; alt: string };

export type GalleryItem = {
  /** The tile image. For a pair, this is the combined side-by-side shot. */
  src: string;
  alt: string;
  caption: string;
  /** Its tab on the gallery page. */
  category: ServiceCategory;
  /** The service "Book this" picks in the booking page. */
  service: Service["slug"];
  /**
   * Which part of the image the square tile keeps, as a CSS
   * object-position ("23% 50%"). Defaults to the centre, which on a wide
   * two-eye shot lands on the nose.
   */
  focus?: string;
  /**
   * When present, tapping the tile opens both shots full size with
   * before/after labels.
   */
  pair?: {
    before: GalleryImage;
    after: GalleryImage;
    /**
     * Width over height, when the pair isn't square. The comparison box is
     * one fixed shape for both shots, so a portrait pair needs telling or
     * it gets cropped top and bottom.
     */
    aspect?: number;
  };
};

export const gallery: GalleryItem[] = [
  // Real client work. Everything below marked "placeholder" is still artwork
  // waiting to be replaced the same way: drop the file into public/gallery/
  // and swap the src, alt and caption here.
  /*
   * Every real pair below has been aligned: the two shots were taken at
   * different distances and angles, so one is warped onto the other and
   * both are cropped to the brow, eye and nose bridge. Laid over each other
   * as they came, the face jumped as the slider moved. `aspect` is the
   * shape of that crop.
   */
  {
    // The tile always shows the finished result; the before is revealed on tap.
    src: "/gallery/brow-shaping-after.jpg",
    alt: "A client's brow after shaping, with a clean arch and a defined edge",
    caption: "Brow Sculpt",
    category: "brows",
    service: "brow-sculpt",
    pair: {
      aspect: 929 / 700,
      before: {
        src: "/gallery/brow-shaping-before.jpg",
        alt: "A client's natural brow before shaping, with stray hairs and a soft, undefined edge",
      },
      after: {
        src: "/gallery/brow-shaping-after.jpg",
        alt: "The same client's brow after shaping, with a clean arch and a defined edge",
      },
    },
  },  {
    src: "/gallery/korean-lash-lift-v4-after.jpg",
    alt: "A client's lashes after a Korean lash lift, curled upward and separated",
    caption: "Korean Lash Lift",
    category: "lashes",
    service: "korean-lash-lift",
    pair: {
      aspect: 560 / 440,
      before: {
        src: "/gallery/korean-lash-lift-v4-before.jpg",
        alt: "A client's natural lashes before a Korean lash lift, straight and pointing down",
      },
      after: {
        src: "/gallery/korean-lash-lift-v4-after.jpg",
        alt: "The same client's lashes after a Korean lash lift, curled upward and separated",
      },
    },
  },
  {
    src: "/gallery/brow-sculpt-tint-after.jpg",
    alt: "A client's brow after sculpting and tinting, darker and cleanly shaped",
    caption: "Brow Sculpt + Tint",
    category: "brows",
    service: "brow-sculpt-tint",
    pair: {
      aspect: 1058 / 750,
      before: {
        src: "/gallery/brow-sculpt-tint-before.jpg",
        alt: "A client's brow before sculpting and tinting, fuller and softer with stray hairs above and below the arch",
      },
      after: {
        src: "/gallery/brow-sculpt-tint-after.jpg",
        alt: "The same client's brow after sculpting and tinting, darker and cleanly shaped",
      },
    },
  },
  {
    src: "/gallery/brow-lamination-after.jpg",
    alt: "A client's brow after lamination, brushed up, glossy and set in a lifted shape",
    caption: "Brow Lamination",
    category: "brows",
    service: "brow-lamination",
    pair: {
      // The two shots were taken at different distances with her head
      // slightly turned, so the after is warped onto the before and both are
      // cropped to the brow, eye and nose bridge, which is what lines up.
      aspect: 10 / 7,
      before: {
        src: "/gallery/brow-lamination-before.jpg",
        alt: "A client's natural brow before lamination, softer and growing in different directions",
      },
      after: {
        src: "/gallery/brow-lamination-after.jpg",
        alt: "The same client's brow after lamination, brushed up, glossy and set in a lifted shape",
      },
    },
  },
  {
    src: "/gallery/mens-brow-sculpt-v2-after.jpg",
    alt: "A client's brow after a men's sculpt, cleaned up and defined while staying natural",
    caption: "Men's Brow Sculpt",
    category: "brows",
    service: "brow-sculpt",
    pair: {
      aspect: 870 / 600,
      before: {
        src: "/gallery/mens-brow-sculpt-v2-before.jpg",
        alt: "A client's brow before a men's sculpt, full with stray hairs between and around the brows",
      },
      after: {
        src: "/gallery/mens-brow-sculpt-v2-after.jpg",
        alt: "The same client's brow after a men's sculpt, cleaned up and defined while staying natural",
      },
    },
  },
  {
    src: "/gallery/brow-lamination-tint-close-after.jpg",
    alt: "A client's brows after lamination and tint, darker, fuller and brushed into a lifted shape",
    caption: "Brow Lamination + Tint",
    category: "brows",
    service: "brow-lamination-tint",
    pair: {
      aspect: 410 / 310,
      before: {
        src: "/gallery/brow-lamination-tint-close-before.jpg",
        alt: "A client's natural brows before lamination and tint, light and sparse",
      },
      after: {
        src: "/gallery/brow-lamination-tint-close-after.jpg",
        alt: "The same client's brows after lamination and tint, darker, fuller and brushed into a lifted shape",
      },
    },
  },

];

/** Short answers shown on the info page. */
/**
 * The About page.
 *
 * TODO: the bio below is written only from facts already confirmed (her
 * Instagram, services and studio). Replace it with Japman's own words.
 */
export type Certification = {
  name: string;
  /** The academy, brand or body that issued it. */
  issuer: string;
  year?: number;
  /** A photo of the certificate in public/about/certificates/. */
  image?: string;
  /** The service group it covers, so the services page can mention it. */
  category: ServiceCategory;
  /** How it reads mid-sentence, e.g. "Certified in Korean lash lifts". */
  short: string;
};

/**
 * The home page hero.
 *
 * The photo fills the whole hero, with the text over its left side. It
 * needs a landscape shot (16:9, ideally 2400px wide or more) with the
 * people on the right and open space on the left. Leave `photo` null and
 * the hero falls back to a plain background.
 *
 * Use a real photograph. An AI-generated image here would misrepresent
 * Japman, her studio and her work to people deciding whether to book.
 */
export const home = {
  // NOTE: supplied in December 2026. If this isn't a real photo of Japman
  // in her studio, swap one in when available (see above).
  photo: "/home/hero-studio.jpg" as string | null,
  photoAlt: "Japman shaping a client's brows in the JC Beauty studio",
};

/** Japman's own wording, December 2026. */
export const about = {
  title: "Meet Japman Chera",
  paragraphs: [
    "Hi, I'm Japman, a certified esthetician based in South Vancouver. I specialize in brow lamination, brow sculpting, brow tinting, Korean lash lifts, microneedling and nano infusion.",
    "My goal is to help every client feel confident and comfortable while achieving results that complement their natural features.",
    "Every appointment is personalized to your needs. From brow mapping and consultations to treatment and aftercare, I take the time to ensure every detail is considered.",
    "JC Beauty is a private, appointment-only studio where I focus on providing a comfortable experience, personalized care and quality results.",
    "Outside the studio, I enjoy exploring all things beauty, travelling, cooking, fitness and spending time in nature.",
  ],
  /**
   * Put a portrait in public/about/ and set the path, e.g. "/about/japman.jpg".
   * Leave null to show the logo instead.
   */
  portrait: "/about/japman.jpg" as string | null,
  /** From her certificates of completion. Emptying the list hides the section. */
  certifications: [
    {
      name: "All-In-One Brow Artistry",
      issuer: "MJP Beauty",
      year: 2026,
      image: "/about/certificates/brow-artistry.jpg",
      category: "brows",
      short: "brow artistry",
    },
    {
      name: "Korean Lash Lift",
      issuer: "Vancity Beauty Lounge",
      year: 2026,
      image: "/about/certificates/korean-lash-lift.jpg",
      category: "lashes",
      short: "Korean lash lifts",
    },
    {
      name: "Microneedling & Nano Infusion",
      issuer: "The Beauty Haus Collective",
      year: 2026,
      image: "/about/certificates/microneedling-nano-infusion.jpg",
      category: "skin",
      short: "microneedling & nano infusion",
    },
  ] as Certification[],
};

/**
 * Questions for the FAQ page, grouped by service plus booking. Every
 * group is capped at 4 questions, at Japman's request, and the first two
 * microneedling questions are hers.
 * TODO: the nano and lash answers are my wording from standard practice,
 * worth Japman reading, especially anything that sounds like a promise.
 */
export type FaqItem = {
  q: string;
  a: string;
  /** Optional bullet points shown under the answer. */
  list?: string[];
};

export type FaqGroup = {
  /** Anchor on the FAQ page, e.g. /faq#microneedling. */
  id: string;
  label: string;
  /** Which services and care-guide section the group links back to. */
  category?: ServiceCategory;
  items: FaqItem[];
};

export const faqGroupsFor = (payTo: string): FaqGroup[] => [
  {
    id: "microneedling",
    label: "Microneedling",
    category: "skin",
    items: [
      {
        q: "What is microneedling?",
        a: "Microneedling is a minimally invasive skin treatment that uses tiny, controlled needles to create microchannels in the skin. This stimulates the skin's natural repair process and supports collagen production.",
      },
      {
        q: "What are the benefits of microneedling?",
        a: "Microneedling may help improve:",
        list: [
          "Uneven skin texture",
          "The appearance of fine lines",
          "Acne scarring",
          "Enlarged-looking pores",
          "Uneven skin tone",
          "Overall skin appearance",
        ],
      },
      {
        q: "Does microneedling hurt?",
        a: "Sensitivity varies from person to person. You may feel mild discomfort, warmth or a prickling sensation, and numbing cream goes on first to keep you comfortable.",
      },
      {
        q: "Is there downtime?",
        a: "Expect some redness, sensitivity and mild swelling for a day or two, a bit like mild sunburn, and possibly light flaking after that. Skip makeup for 24 hours.",
      },
    ],
  },
  {
    id: "nano-infusion",
    label: "Nano Infusion",
    category: "skin",
    items: [
      {
        q: "What is nano infusion?",
        a: "Nano infusion is a needle-free skin treatment. A tip covered in tiny nano-sized points gently presses a serum into the surface of the skin, without breaking it the way microneedling does.",
      },
      {
        q: "What are the benefits of nano infusion?",
        a: "Nano infusion may help with:",
        list: [
          "Hydration and a healthy glow",
          "Dull or tired-looking skin",
          "Uneven skin tone",
          "Skin texture",
          "Sensitive skin that isn't ready for microneedling",
        ],
      },
      {
        q: "How is it different from microneedling?",
        a: "Nano infusion is gentler. There are no needles, it's comfortable without numbing and there's little to no downtime, so it's a good first treatment or a gentle top-up between microneedling sessions. Microneedling works deeper.",
      },
      {
        q: "Should I choose PDRN or exosomes?",
        a: "Both are serums applied during the treatment. PDRN is chosen for skin that looks smoother and more even, while exosomes are chosen for a brighter, more refreshed look. If you're not sure which suits your skin, we'll decide together at your appointment.",
      },
    ],
  },
  {
    id: "brows",
    label: "Brows",
    category: "brows",
    items: [
      {
        q: "Which brow service should I pick?",
        a: "Choose the Brow Sculpt if you just want a clean shape, and add a tint for more definition. For the lifted, brushed-up, fuller look, Brow Lamination is the one, and adding a tint to that gives the most definition of all.",
      },
      {
        q: "Do you wax?",
        a: "No. Every brow service is threading only, which is gentler on sensitive skin.",
      },
      {
        q: "How long do the results last?",
        a: "Lamination usually lasts 6 to 8 weeks, depending on your hair type and how well you follow the aftercare, and most clients rebook around the 8 week mark. A tint typically lasts 2 to 4 weeks.",
      },
      {
        q: "Should I grow my brows out first?",
        a: "Yes. Please don't tweeze or trim for 3 to 4 weeks before your appointment, so there's enough hair to shape.",
      },
    ],
  },
  {
    id: "lashes",
    label: "Lashes",
    category: "lashes",
    items: [
      {
        q: "What is a Korean lash lift?",
        a: "A lift and set for your own natural lashes, curling them upward so your eyes look more open. There are no extensions and no daily upkeep.",
      },
      {
        q: "How long does a lash lift last?",
        a: "Usually 6 to 8 weeks.",
      },
      {
        q: "Should I add a tint?",
        a: "A tint makes your lashes look darker and fuller, so you can skip mascara. It's a popular add-on if your lashes are light at the tips.",
      },
      {
        q: "Does a lash lift hurt?",
        a: "No. Your eyes stay closed the whole time and most people find it relaxing.",
      },
    ],
  },
  {
    id: "booking",
    label: "Booking & general",
    items: [
      {
        q: "Are you certified?",
        a: "Yes. I've completed certified training in all-in-one brow artistry with MJP Beauty, Korean lash lifts with Vancity Beauty Lounge and microneedling and nano infusion with The Beauty Haus Collective. You can see each certificate on the About page.",
      },
      {
        q: "Is a deposit required, and how do I pay?",
        a: `Yes, a non-refundable $${deposit.amount} deposit secures your appointment, sent by e-transfer to ${payTo}. The rest is paid by e-transfer or cash before you leave.`,
      },
      {
        q: "What if I need to cancel or I'm running late?",
        a: "Please give at least 24 hours' notice to cancel or reschedule, or the deposit is forfeited. There's a 10 minute grace period for running late, but past 15 minutes the appointment is cancelled and the deposit is forfeited.",
      },
      {
        q: "Where is the studio?",
        a: `A private studio in Vancouver, by appointment only. ${business.addressNote}`,
      },
    ],
  },
];
