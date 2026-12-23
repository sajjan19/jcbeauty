"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import styles from "./visit-status.module.css";

gsap.registerPlugin(useGSAP);

/** Appointments last seen here still waiting for Japman. */
const WAITING = "jc_visits_waiting";

function readWaiting(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(WAITING) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "number") : [];
  } catch {
    return [];
  }
}

function saveWaiting(ids: number[]) {
  try {
    localStorage.setItem(WAITING, JSON.stringify(ids.slice(-20)));
  } catch {
    // Storage is off: the badge just doesn't move.
  }
}

/**
 * The status on a client's next appointment. The first time they open their
 * account after Japman confirms it, the badge gives a small bounce.
 */
export function VisitStatus({ id, status }: { id: number; status: "pending" | "confirmed" }) {
  const root = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const waiting = readWaiting();
      if (status === "pending") {
        if (!waiting.includes(id)) saveWaiting([...waiting, id]);
        return;
      }
      if (!waiting.includes(id)) return;

      const seen = () => saveWaiting(readWaiting().filter((v) => v !== id));
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        seen();
        return;
      }

      const tl = gsap
        .timeline({ paused: true, delay: 0.5, onStart: seen })
        .to("[data-badge]", { scale: 1.12, duration: 0.14, ease: "power2.out" })
        .to("[data-badge]", { scale: 1, duration: 0.45, ease: "back.out(2.5)" })
        .fromTo(
          "[data-ring]",
          { opacity: 0.8, scale: 1 },
          { opacity: 0, scaleX: 1.35, scaleY: 1.9, duration: 0.6, ease: "power2.out", immediateRender: false },
          0.1,
        );
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          tl.play();
          observer.disconnect();
        },
        { threshold: 1 },
      );
      observer.observe(el);
      return () => observer.disconnect();
    },
    { scope: root, dependencies: [id, status], revertOnUpdate: true },
  );

  return (
    <span ref={root} className={styles.status}>
      <span data-badge className={`badge badge-${status}`}>
        {status === "pending" ? "Waiting for Japman" : "Confirmed"}
      </span>
      <span data-ring className={styles.ring} aria-hidden="true" />
    </span>
  );
}
