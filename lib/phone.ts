/** A phone number reduced to its last ten digits, so "+1 (604) 396-3072",
    "604.396.3072" and "6043963072" all compare equal. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1")
    ? digits.slice(1)
    : digits;
}
