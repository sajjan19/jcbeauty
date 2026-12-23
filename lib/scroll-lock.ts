/**
 * Keeps the page behind a pop-up still while it's open. Returns the undo.
 *
 * Hiding the overflow is enough on a computer, but an iPhone still lets a
 * finger drag the page: on the dimmed part, on a pop-up's heading, or by
 * carrying on past the end of its scrolling part. So those drags are
 * stopped here too, and only something that can still scroll that way moves.
 */
let open = 0;
let before = { html: "", body: "" };
let startY = 0;

export function lockScroll(): () => void {
  if (open++ === 0) {
    const html = document.documentElement;
    before = { html: html.style.overflow, body: document.body.style.overflow };
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--open > 0) return;
    document.documentElement.style.overflow = before.html;
    document.body.style.overflow = before.body;
    document.removeEventListener("touchstart", onStart);
    document.removeEventListener("touchmove", onMove);
  };
}

function onStart(e: TouchEvent) {
  startY = e.touches[0].clientY;
}

function onMove(e: TouchEvent) {
  // Two fingers is a pinch, and a slider needs its own drag.
  if (e.touches.length > 1 || !e.cancelable) return;
  const target = e.target instanceof Element ? e.target : null;
  if (target?.closest('input[type="range"]')) return;
  const down = e.touches[0].clientY > startY;
  if (!canScroll(target, down)) e.preventDefault();
}

/** Whether anything from here up to the page itself can move that way. */
function canScroll(from: Element | null, fingerDown: boolean): boolean {
  for (let el = from; el && el !== document.body; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    const scrolls = overflowY === "auto" || overflowY === "scroll" || el.tagName === "TEXTAREA";
    if (!scrolls || el.scrollHeight <= el.clientHeight) continue;
    if (fingerDown ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) {
      return true;
    }
  }
  return false;
}
