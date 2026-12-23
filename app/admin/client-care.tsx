import type { ClientCare as Care } from "@/lib/client-details";
import styles from "./site.module.css";

/** What a client wrote about themselves on their Account page, if anything. */
export function ClientCare({ care }: { care: Care | undefined }) {
  if (!care || (!care.allergies && !care.preferences)) return null;
  return (
    <>
      {care.allergies && (
        <p className={styles.care}>
          <strong>Allergies:</strong> {care.allergies}
        </p>
      )}
      {care.preferences && (
        <p className={styles.care}>
          <strong>Likes:</strong> {care.preferences}
        </p>
      )}
    </>
  );
}
