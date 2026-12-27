import type { Service, ServiceCategory } from "@/lib/content";
import styles from "./compare.module.css";

/** The facts come from the service descriptions and the FAQ in lib/content. */
const facts: Record<
  ServiceCategory,
  { columns: string[]; rows: Record<string, string[]> }
> = {
  skin: {
    columns: ["Needles", "Serum", "Chosen for", "Downtime"],
    rows: {
      "microneedling-pdrn": ["Yes", "PDRN", "Smoother, more even skin", "Redness for a day or two"],
      "microneedling-exosomes": ["Yes", "Exosomes", "A brighter, fresher look", "Redness for a day or two"],
      "nano-infusion-pdrn": ["No", "PDRN", "Smoother, more even skin", "Little to none"],
      "nano-infusion-exosomes": ["No", "Exosomes", "A brighter, fresher look", "Little to none"],
    },
  },
  brows: {
    columns: ["Shaped", "Tinted", "Lifted", "Lasts"],
    rows: {
      "brow-sculpt": ["Yes", "No", "No", "A regular tidy-up"],
      "brow-sculpt-tint": ["Yes", "Yes", "No", "Tint, 2 to 4 weeks"],
      "brow-lamination": ["Yes", "No", "Yes", "6 to 8 weeks"],
      "brow-lamination-tint": ["Yes", "Yes", "Yes", "6 to 8 weeks"],
    },
  },
  lashes: {
    columns: ["Lifted", "Tinted", "Extensions", "Lasts"],
    rows: {
      "korean-lash-lift": ["Yes", "No", "No", "6 to 8 weeks"],
      "korean-lash-lift-tint": ["Yes", "Yes", "No", "6 to 8 weeks"],
    },
  },
};

/**
 * Every service side by side, one table per category. Names jump up to the
 * service's own card; only the Book buttons book. The roles are spelled out
 * because phones lay the rows out as blocks, which drops the table meaning.
 */
export function CompareServices({
  categories,
  services,
}: {
  categories: { id: ServiceCategory; label: string }[];
  services: Service[];
}) {
  return (
    <section className={styles.compare} aria-labelledby="compare">
      <h2 id="compare">Which service is for you?</h2>
      {categories.map(({ id, label }) => {
        const { columns, rows } = facts[id];
        const shown = services.filter((s) => rows[s.slug]);
        if (shown.length === 0) return null;
        return (
          <div key={id} className={styles.group}>
            <h3 id={`compare-${id}`}>{label}</h3>
            <table
              role="table"
              className={styles.table}
              aria-labelledby={`compare-${id}`}
            >
              <thead role="rowgroup">
                <tr role="row">
                  {["Service", ...columns].map((name) => (
                    <th key={name} role="columnheader" scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {shown.map((service) => (
                  <tr key={service.slug} role="row">
                    <th role="rowheader" scope="row">
                      <a href={`#${service.slug}`}>{service.name}</a>
                    </th>
                    {rows[service.slug].map((value, i) => (
                      <td
                        key={columns[i]}
                        role="cell"
                        data-label={columns[i]}
                        className={value === "No" ? styles.no : undefined}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </section>
  );
}
