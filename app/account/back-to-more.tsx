import Link from "next/link";
import styles from "./page.module.css";

/**
 * Back to the page this one is under: More in the app on a phone, the account
 * page on the website. The app's sidebar has everything, so nothing there.
 */
export function BackToMore() {
  return (
    <>
      <Link href="/account/more" className={`${styles.back} ${styles.phoneAppOnly}`}>
        <Arrow />
        More
      </Link>
      <Link href="/account" className={`${styles.back} ${styles.siteOnly}`}>
        <Arrow />
        Your account
      </Link>
    </>
  );
}

const Arrow = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m15 6-6 6 6 6" />
  </svg>
);
