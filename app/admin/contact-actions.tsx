import styles from "./site.module.css";

/** Message and Call: each opens that app on her phone or Mac. */
export function ContactActions({
  name,
  phone,
}: {
  name: string;
  phone: string;
}) {
  const number = phone.replace(/[^\d+]/g, "");
  if (!number) return null;
  return (
    <div className={styles.contactActions}>
      <a href={`sms:${number}`} className={styles.contactAction} aria-label={`Message ${name}`}>
        <Icon d="M20 11.5a7.5 7 0 0 1-11 6.2L4.5 19l1.3-3.8A6.8 6.8 0 0 1 4.5 11.5a7.75 7 0 0 1 15.5 0z" />
        Message
      </a>
      <a href={`tel:${number}`} className={styles.contactAction} aria-label={`Call ${name}`}>
        <Icon d="M6 3.5h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2 4.5 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5z" />
        Call
      </a>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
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
    <path d={d} />
  </svg>
);
