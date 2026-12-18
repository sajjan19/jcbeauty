/** Set in localStorage once a visitor has seen the home page count-up. */
export const SEEN_KEY = "jc-seen-intro";

/*
 * Runs before the page paints (see the root layout): marks a first visit on
 * <html> so the count-up numbers start hidden instead of flashing their
 * final value.
 */
export const firstVisitScript = `try{if(!localStorage.getItem("${SEEN_KEY}"))document.documentElement.setAttribute("data-first-visit","")}catch(e){}`;
