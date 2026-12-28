# To do

Things that are known and deliberately not done yet. Each one says what it
needs, so none of it has to be worked out again from scratch.

## Optional: app.jcbeautylounge.ca

Not needed. The clients' app works at https://jcbeautylounge.ca/account (Add
to Home Screen opens it full screen with its own tabs). Railway's Hobby plan
allows two custom domains, and the main site and www use both; a third needs
the Pro plan. The code already supports the address if that changes.

## Switch on: email (Resend)

Nothing emails anyone until this is done. Waiting on it:

- **Client sign-in codes.** Without email, client sign-in is switched off on
  the live site (Account page says the code couldn't be sent).
- **Booking emails:** request received, confirmed (with the address and a
  calendar invite) and cancelled. The booking page already tells clients
  they'll be confirmed by email.
- **Reminders and aftercare** (automatic, every 10 minutes the server checks
  what's due): a reminder from 10 AM the day before, with how to prepare, the
  intake form if they still need it, and a "Yes, I'll be there" button that
  shows as "✓ Coming" in her admin; aftercare two hours after, with when to
  come back and a button to rebook.

Steps:

1. Make a free account at resend.com (3,000 emails a month free).
2. Domains → add `jcbeautylounge.ca`. Add the DNS records it shows (DKIM,
   SPF, MX on a `send` subdomain) in Namecheap → Advanced DNS, then press
   Verify in Resend.
3. API Keys → create one with "Sending access".
4. Railway → the web service → Variables → add
   `RESEND_API_KEY` (the key) and
   `EMAIL_FROM` = `JC Beauty <hello@jcbeautylounge.ca>`.
   Railway redeploys by itself.
5. Test: sign in at https://jcbeautylounge.ca/account with your own email.

Replies to booking emails go to Japman's hotmail (Reply-To), so
hello@jcbeautylounge.ca doesn't need a mailbox for that.

## Decide: the refer-a-friend amount

Built, and off until Japman picks an amount (admin → Offers → Refer a
friend). The friend gets it off their first visit; the client who sent them
gets the same off their next one once the friend has been.

## Apple Wallet loyalty card

The loyalty card (every 6th visit $10 off) works on the Account page. A
Wallet pass needs an Apple Developer account (US$99/year, ideally in
Japman's name) and a Pass Type ID certificate from it. Not started.

## Check the email wording

- **"When to come back"** in the aftercare email (`rebook` in the care
  guides in `lib/content.ts`) is my estimate: brows every 4 to 6 weeks,
  lash lifts 6 to 8, skin treatments about 4 weeks apart. Japman to adjust.

## Text message reminders

Email reminders are built (see Resend above). Texts are not started. Needs
a **Twilio account**: a Canadian number is roughly $1–2/month plus about a
cent a message, and carriers require the number to be registered for
business messaging first, which takes a few days.

The scheduling is already in place (`instrumentation.ts` calls
`/api/cron/emails` every 10 minutes, and `booking_emails` stops anything
sending twice), so texts would be a second channel alongside the emails in
`lib/scheduled-emails.ts`.

In the meantime she can text or email clients herself from her phone. If that
gets tedious before the above is sorted, a one-tap version — tomorrow's
appointments with the message pre-written, opening her own Messages or Mail
app — needs no accounts and no monthly cost.


## Have the intake form read properly

`lib/intake.ts` is a first draft written by me. The health questions and
particularly the consent and release section should be read line by line, and
the release wording is worth a professional eye before she relies on it. It
is not legal advice.

## Skin treatments

Microneedling and nano infusion (each with PDRN or exosomes) are bookable,
with Japman's prices and lengths. Some of the wording is still mine rather than hers:

- **The lash and skin before and aftercare lists** on the info page. The
  brow lists came from her Instagram highlights; the lash and skin ones are
  mine, from standard practice.
- **The descriptions** on the services page. She should read them,
  particularly anything that sounds like a promise about results.
- **The skin questions on the intake form** (healing, scarring, recent
  Botox or peels, sun) were drawn from the example Jotform forms Japman
  shared, reworded. Worth her checking the waiting periods (ten days off
  retinol, two weeks after Botox or a peel) match how she works.

## Smaller things

- **Change the admin password.** The live one is guessable. Wrong guesses are
  limited (`lib/login-limit.ts`), but a long random one is still needed.
- **The business card designs still show the street address**, which is now
  deliberately private on the site. The cards live in a Claude artifact.
- **The hero photograph is AI generated.**
- **Google Search Console:** add the site and submit
  https://jcbeautylounge.ca/sitemap.xml. Needs a Google account.
- **Nothing is tested.** The scheduling rules — overlaps, buffers, blocked
  time, timezones — are pure functions and would be straightforward to cover.
