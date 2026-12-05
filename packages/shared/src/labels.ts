import type { StationStatus } from "./types.js";

/** BM display labels. Phase 1 is BM-only; EN arrives in phase 2. */
export const statusLabelBm: Record<StationStatus, string> = {
  normal: "Normal",
  alert: "Waspada",
  warning: "Amaran",
  danger: "Bahaya",
  no_data: "Tiada Data",
};

/** Format an instant in Malaysia time (UTC+8) as dd/mm/yyyy HH:MM MYT. */
export function formatMyt(d: Date): string {
  const myt = new Date(d.getTime() + 8 * 3_600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${p(myt.getUTCDate())}/${p(myt.getUTCMonth() + 1)}/${myt.getUTCFullYear()} ` +
    `${p(myt.getUTCHours())}:${p(myt.getUTCMinutes())} MYT`
  );
}

const MONTHS_BM = [
  "Jan", "Feb", "Mac", "Apr", "Mei", "Jun",
  "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis",
];

/** Short Malaysia-time label: "17:15" for today, "4 Dis, 23:45" otherwise. */
export function formatMytShort(d: Date, now: Date = new Date()): string {
  const shift = (x: Date) => new Date(x.getTime() + 8 * 3_600_000);
  const a = shift(d);
  const b = shift(now);
  const p = (n: number) => String(n).padStart(2, "0");
  const time = `${p(a.getUTCHours())}:${p(a.getUTCMinutes())}`;
  const sameDay =
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate();
  return sameDay
    ? time
    : `${a.getUTCDate()} ${MONTHS_BM[a.getUTCMonth()]}, ${time}`;
}

/** One-line BM note for a station that needs attention, else null. */
export function attentionNote(
  status: StationStatus,
  level: number | null,
  danger: number | null,
): string | null {
  if (status === "danger") return "Telah melepasi paras Bahaya";
  if (status === "alert") return "Telah melepasi paras Waspada";
  if (status === "warning" && level !== null && danger !== null) {
    return `${Math.max(0, danger - level).toFixed(2)} m lagi ke paras Bahaya`;
  }
  return null;
}
