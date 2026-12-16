/**
 * ─────────────────────────────────────────────────────────────
 *  EDIT THIS FILE TO CHANGE THE SITE.
 *
 *  Everything a non-developer would want to change lives here:
 *  business details, services, prices, hours, and policy text.
 *  Nothing else needs to be touched.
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

  instagram: "jcbeauty.van",
  instagramUrl: "https://www.instagram.com/jcbeauty.van/",

  email: "japman_chera@hotmail.com",
  /** Display format. The tel: link is derived from the digits. */
  phone: "(604) 396-3072" as string | null,
};

/** A `tel:` href built from whatever digits are in `business.phone`. */
export function phoneHref(): string | null {
  if (!business.phone) return null;
  const digits = business.phone.replace(/\D/g, "");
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
      "Great as a standalone maintenance visit",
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
      "The lifted, brushed-up effect, for brows that sit fuller and softer.",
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
      "Lamination with a tint, for the lifted effect with a little more definition.",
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
      "A lift and set for your natural lashes, curling them upward so your eyes look more open. No extensions involved.",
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
      "A lash lift finished with a tint, so the lashes read darker and fuller without mascara.",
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
      "A gentler, needle-free alternative to microneedling, pressing a PDRN serum into the skin's surface.",
    details: [
      "No needles, so little to no downtime",
      "PDRN serum worked into the skin's surface",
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
      "A gentler, needle-free alternative to microneedling, pressing an exosome serum into the skin's surface.",
    details: [
      "No needles, so little to no downtime",
      "Exosome serum worked into the skin's surface",
      "Suits more sensitive skin",
    ],
  },
];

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
  /** IANA timezone the studio operates in. */
  timezone: "America/Vancouver",
};

/**
 * Before and aftercare, per kind of service. Shown on the info page, and the
 * list for whatever someone is booking shows at the last booking step.
 *
 * The brow lists are from her PRE-APPT and AFTERCARE Instagram highlights.
 * TODO: the lash and skin lists are my wording, from standard practice.
 * Japman should check them against how she works.
 */
export type CareGuide = {
  category: ServiceCategory;
  before: string[];
  after: string[];
};

export const careGuides: CareGuide[] = [
  {
    category: "brows",
    before: [
      "Do NOT tweeze or trim your brows 3 to 4 weeks prior to your appointment.",
      "Avoid retinol, AHAs and exfoliants for at least 2 weeks prior to your appointment.",
      "You must be off Accutane for 6+ months.",
      "Avoid spray tans for 48 hours before and after your appointment.",
      "You must not be pregnant or breastfeeding.",
    ],
    after: [
      "Keep your brows dry for 24 hours.",
      "Avoid steam, saunas and heavy workouts for 24 hours.",
      "Apply castor oil every night and brush your brows.",
      "Please be gentle with your brows!",
    ],
  },
  {
    category: "lashes",
    before: [
      "Come without mascara or eye makeup.",
      "Contact lenses need to come out, so bring your case or wear glasses.",
      "Avoid a lash lift or perm in the 6 weeks before your appointment.",
      "You must not be pregnant or breastfeeding.",
    ],
    after: [
      "Keep your lashes dry for 24 hours.",
      "No mascara for 24 hours.",
      "Avoid steam, saunas and heavy workouts for 24 hours.",
      "Try not to sleep face down for the first night.",
      "Brush your lashes upward each morning.",
    ],
  },
  {
    category: "skin",
    before: [
      "Avoid retinol, exfoliating acids and scrubs for 10 days prior to your appointment.",
      "No Botox, fillers, peels or laser in the 2 weeks before.",
      "Stay out of the sun and avoid tanning, including self tan, for 2 weeks before.",
      "If you have a cold sore or breakout on your face, message me to reschedule.",
      "You must be off Accutane for 6+ months.",
      "You must not be pregnant or breastfeeding.",
    ],
    after: [
      "No makeup for 24 hours.",
      "Avoid sweating, saunas and heavy workouts for 48 hours.",
      "Wear SPF every day and stay out of direct sun for at least a week.",
      "Skip retinol, acids and exfoliants for 5 to 7 days.",
      "Use a gentle cleanser and keep your skin hydrated.",
      "Let any flaking come away on its own, no picking.",
    ],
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

/** Shown on the info page and at the final booking step. */
export const policies = [
  {
    title: "Deposit",
    body: `A non-refundable $${deposit.amount} deposit is required to secure your appointment.`,
  },
  {
    title: "Late policy",
    body: "A 10-minute grace period will be given to clients running late. If you arrive more than 15 minutes late, your appointment will be cancelled and your deposit will be forfeited.",
  },
  {
    title: "Cancellation & rescheduling",
    body: "A minimum of 24 hours' notice is required to cancel or reschedule your appointment. If less than 24 hours' notice is given, your deposit will be forfeited.",
  },
  {
    title: "Payment",
    body: `Payments may be made by e-transfer to ${business.email}, or by cash. Payment must be completed before leaving your appointment.`,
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
    caption: "Brow Shaping",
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
 * Drop a photo into public/home/ and set `photo` to its path, e.g.
 * "/home/hero.jpg". Leave it null and the logo lockup shows instead.
 * Portrait orientation suits the arch best (4:5, at least 1200x1500).
 *
 * Use a real photograph. An AI-generated image here would misrepresent
 * Japman, her studio and her work to people deciding whether to book.
 */
export const home = {
  // NOTE: this hero image is AI-generated, not a photograph of Japman or
  // her studio. Swap in a real photo when one is available.
  photo: "/home/hero.jpg" as string | null,
  photoAlt: "Brow threading in progress at the JC Beauty studio",
};

export const about = {
  headline: "Hi, I'm Japman.",
  paragraphs: [
    "I'm an esthetician working from a private studio in Vancouver, specialising in brow lamination, sculpting, tinting, Korean lash lifts, microneedling and nano infusion.",
    "Every brow appointment starts with mapping your brows to your features, so the shape we land on suits your face rather than a template.",
    "I keep the studio small and book by appointment only, so you have my full attention from consultation to aftercare.",
    "Outside the studio, I love all things beauty, from makeup and hair to skin and I care just as much about health and fitness. I love cooking, being out in nature and travelling.",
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
 * Questions for the FAQ page, grouped by service plus booking. The
 * microneedling and nano infusion groups are capped at 4 questions each, at
 * Japman's request, and the first two microneedling questions are hers.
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

export const faqGroups: FaqGroup[] = [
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
        q: "How long does brow lamination last?",
        a: "Usually 6 to 8 weeks, depending on your hair type and how well you follow the aftercare. Most clients rebook around the 8 week mark.",
      },
      {
        q: "How long does a brow tint last?",
        a: "Typically 2 to 4 weeks. The shade is matched to your hair and skin tone.",
      },
      {
        q: "Should I grow my brows out first?",
        a: "Yes. Please don't tweeze or trim for 3 to 4 weeks before your appointment, so there's enough hair to shape.",
      },
      {
        q: "Does threading hurt?",
        a: "Some people feel a quick pinch, but it's over in minutes. Lamination and tinting are painless.",
      },
      {
        q: "How do I look after my brows afterwards?",
        a: "Keep them dry for 24 hours and avoid steam, saunas and heavy workouts for that first day. Brush them with a little castor oil each night.",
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
      {
        q: "Can I wear contact lenses?",
        a: "They need to come out for the appointment, so bring your case or wear glasses.",
      },
      {
        q: "Can I wear mascara afterwards?",
        a: "Wait 24 hours, and keep your lashes dry for that time too. After that, you're free to go back to your usual routine.",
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
        q: "Is a deposit required?",
        a: `Yes, a non-refundable $${deposit.amount} deposit secures your appointment, sent by e-transfer to ${deposit.etransferEmail}.`,
      },
      {
        q: "How do I pay?",
        a: `By e-transfer to ${business.email} or by cash, before you leave the appointment.`,
      },
      {
        q: "What if I need to cancel or reschedule?",
        a: "Please give at least 24 hours' notice. With less notice than that, the deposit is forfeited.",
      },
      {
        q: "What if I'm running late?",
        a: "There's a 10 minute grace period. If you arrive more than 15 minutes late, the appointment is cancelled and the deposit is forfeited.",
      },
      {
        q: "Where is the studio?",
        a: `A private studio in Vancouver, by appointment only. ${business.addressNote}`,
      },
      {
        q: "Do you see men?",
        a: "Absolutely. Men's brows, lash lifts and skin treatments are a regular part of what I do, with a focus on keeping things natural.",
      },
      {
        q: "What if I've never had a treatment like this before?",
        a: "That's very common. We'll talk through what you want at the start of the appointment and plan it together before anything begins.",
      },
    ],
  },
];
