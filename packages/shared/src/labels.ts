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
