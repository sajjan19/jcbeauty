/**
 * Which addresses are the clients' app rather than the website:
 * app.jcbeautylounge.ca, or app.localhost. In development also this
 * computer's Wi-Fi address (like 192.168.1.20), to try it on a real phone.
 */
export const APP_HOST =
  process.env.NODE_ENV === "production" ? /^app\./ : /^(app\.|\d+(\.\d+){3}(:|$))/;

/** The pages under the app's More tab on a phone (components/client-menu.tsx). */
export const UNDER_MORE = [
  "/account/details",
  "/account/refer",
  "/info",
  "/faq",
  "/gallery",
  "/about",
  "/contact",
];
