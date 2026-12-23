import { FitHeading } from "./fit-heading";
import styles from "./page-header.module.css";

export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
}: {
  /** Only when the title alone doesn't say what the page is. */
  eyebrow?: string;
  title: string;
  lede?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className={styles.header}>
      <div className="container">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <FitHeading as="h1" className={styles.title}>
          {title}
        </FitHeading>
        {lede && <p className={`lede ${styles.lede}`}>{lede}</p>}
        {children && (
          <div className={`${styles.actions} btn-pair`}>{children}</div>
        )}
      </div>
    </header>
  );
}
