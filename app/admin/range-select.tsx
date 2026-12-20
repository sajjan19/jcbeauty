"use client";

import { useRouter } from "next/navigation";

/** The time period as a dropdown, for phones where the row of buttons wraps. */
export function RangeSelect({
  value,
  options,
  className,
}: {
  value: string;
  options: { preset: string; label: string }[];
  className?: string;
}) {
  const router = useRouter();
  return (
    <select
      className={className}
      value={value}
      aria-label="Time period"
      onChange={(e) => {
        if (e.target.value !== "custom") {
          router.push(`/admin?tab=insights&range=${e.target.value}`);
        }
      }}
    >
      {options.map((o) => (
        <option key={o.preset} value={o.preset}>
          {o.label}
        </option>
      ))}
      {/* Shown while custom dates are on screen; picked from the dates below. */}
      {value === "custom" && <option value="custom">Custom dates</option>}
    </select>
  );
}
