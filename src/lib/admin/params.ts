import { MAX_SERIAL_ID } from "@/lib/db/ids";

/** URL の id(正の整数)を数にする。数でなければ null(見つからない扱い)。 */
export function parseId(raw: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= MAX_SERIAL_ID ? n : null;
}
