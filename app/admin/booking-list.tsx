"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import styles from "./booking-list.module.css";

type Card = { top: number; status: string; copy: HTMLElement };
type Before = { at: number; cards: Map<string, Card> };

const cardsIn = (list: HTMLElement) =>
  Array.from(list.querySelectorAll<HTMLElement>("[data-booking]"));

/**
 * A list of appointment cards. When she confirms or cancels one, the card
 * slides away and the rest close the gap, instead of the list jumping.
 *
 * Only an action taken in the list moves anything: opening the tab, or an
 * update arriving by itself, just shows the cards.
 */
export function BookingList({
  signature,
  empty,
  children,
}: {
  /** Changes whenever a card is added, removed or changes status. */
  signature: string;
  /** Shown when there are no cards. */
  empty?: string;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const leaving = useRef<HTMLDivElement>(null);
  const before = useRef<Before | null>(null);

  /** Where every card is as the button is pressed. */
  function remember() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const top = root.current!.getBoundingClientRect().top;
    before.current = {
      at: Date.now(),
      cards: new Map(
        cardsIn(list.current!).map((el) => {
          const copy = el.cloneNode(true) as HTMLElement;
          copy.querySelectorAll("dialog").forEach((d) => d.remove());
          return [
            el.dataset.booking!,
            { top: el.getBoundingClientRect().top - top, status: el.dataset.status ?? "", copy },
          ];
        }),
      ),
    };
  }

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    // Nothing pressed, or so long ago that this is some other change.
    if (!was || Date.now() - was.at > 8000) return;

    const cards = cardsIn(list.current!);
    const still = new Set(cards.map((el) => el.dataset.booking));

    // The ones that left: a copy slides off from where the card was.
    was.cards.forEach((card, id) => {
      if (still.has(id)) return;
      const { copy } = card;
      gsap.set(copy, { clearProps: "transform", position: "absolute", top: card.top, left: 0, right: 0 });
      leaving.current!.append(copy);
      gsap.to(copy, {
        x: 32,
        autoAlpha: 0,
        duration: 0.2,
        ease: "power2.out",
        onComplete: () => copy.remove(),
      });
    });

    // The ones that stayed: from where they were to where they are. Stops
    // any move still running, so confirming two quickly carries on smoothly.
    gsap.killTweensOf(cards);
    gsap.set(cards, { clearProps: "transform" });
    const top = root.current!.getBoundingClientRect().top;
    const moves = cards.map((el) => {
      const old = was.cards.get(el.dataset.booking!);
      return { el, old, by: old ? old.top - (el.getBoundingClientRect().top - top) : 0 };
    });
    moves.forEach(({ el, old, by }) => {
      if (Math.abs(by) > 1) {
        gsap.fromTo(
          el,
          { y: by },
          { y: 0, duration: 0.28, ease: "power3.out", clearProps: "transform" },
        );
      }
      if (old && old.status !== el.dataset.status) {
        gsap.fromTo(
          el.querySelector("[data-badge]"),
          { scale: 0.9, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.2, ease: "power3.out", clearProps: "transform,opacity" },
        );
      }
    });
  }, [signature]);

  return (
    <div ref={root} className={styles.root} onSubmitCapture={remember}>
      <div ref={list} className={styles.list}>
        {children}
      </div>
      {signature === "" && empty && <p className="muted">{empty}</p>}
      <div ref={leaving} className={styles.leaving} aria-hidden="true" inert />
    </div>
  );
}
