/**
 * Everything in the clients' app besides its tabs. A computer lists it in the
 * sidebar (client-nav.tsx), a phone under More (app/account/more/page.tsx).
 */

export type MenuItem = {
  href: string;
  label: string;
  /** Under the name, on the More page. */
  hint: string;
  icon: React.ReactNode;
};

export const icon = (children: React.ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const PERSON = icon(
  <>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
  </>,
);

export const MENU: { title: string; items: MenuItem[] }[] = [
  {
    title: "Your appointment",
    items: [
      {
        href: "/info",
        label: "Before and aftercare",
        hint: "Getting ready, and looking after it",
        icon: icon(
          <path d="M12 20.5S4 15.8 4 9.9A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8 2.5c0 5.9-8 10.6-8 10.6z" />,
        ),
      },
      {
        href: "/info#policies",
        label: "Policies",
        hint: "Deposits, changes and running late",
        icon: icon(
          <>
            <path d="M6 3.5h8.5L18.5 7.5v13H6z" />
            <path d="M14 3.5V8h4.5M9 12h6.5M9 16h6.5" />
          </>,
        ),
      },
      {
        href: "/faq",
        label: "Questions",
        hint: "What clients ask most",
        icon: icon(
          <>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1 .8-1 1.6M12 16.3h.01" />
          </>,
        ),
      },
    ],
  },
  {
    title: "JC Beauty",
    items: [
      {
        href: "/gallery",
        label: "Gallery",
        hint: "Brows, lashes and skin",
        icon: icon(
          <>
            <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />
          </>,
        ),
      },
      {
        href: "/about",
        label: "About Japman",
        hint: "Her training and certificates",
        icon: icon(
          <>
            <circle cx="12" cy="9" r="5.5" />
            <path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" />
          </>,
        ),
      },
      {
        href: "/contact",
        label: "Contact",
        hint: "Get in touch, and studio hours",
        icon: icon(
          <>
            <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
            <path d="m4 7.5 8 6 8-6" />
          </>,
        ),
      },
    ],
  },
];

/** Only for someone signed in. */
export const ACCOUNT_MENU: MenuItem[] = [
  {
    href: "/account/details",
    label: "Your details",
    hint: "Name, phone, email and notifications",
    icon: PERSON,
  },
  {
    href: "/account/details#care",
    label: "Allergies and preferences",
    hint: "Japman sees these at every visit",
    icon: icon(
      <path d="M12 3.5s6 6.4 6 10.7a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5zM9.2 14.6a2.8 2.8 0 0 0 2.4 2.6" />,
    ),
  },
];

/** Only while Japman has refer-a-friend on. On a phone it's a card in More. */
export const REFER: MenuItem = {
  href: "/account/refer",
  label: "Refer a friend",
  hint: "Money off for both of you",
  icon: icon(
    <>
      <path d="M4 11h16v9H4zM3.5 7.5h17V11h-17zM12 7.5V20" />
      <path d="M12 7.5S11 3.5 8.6 3.5a2 2 0 0 0 0 4zM12 7.5s1-4 3.4-4a2 2 0 0 1 0 4z" />
    </>,
  ),
};
