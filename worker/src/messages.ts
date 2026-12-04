import type { StationStatus } from "@infobanjir/shared";
import type { Transition } from "./transitions.js";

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

/**
 * BM alert / resolve message for one station transition.
 * Plain text — no Markdown parse mode (source names contain characters
 * that would break it).
 */
export function formatTransitionMessage(t: Transition): string {
  const s = t.station;
  const lines: string[] = [];

  if (t.to === "danger") {
    lines.push("🚨 AMARAN BANJIR — BAHAYA");
  } else if (t.to === "warning") {
    lines.push("🚨 AMARAN BANJIR");
  } else if (t.to === "normal" && (t.from === "warning" || t.from === "danger")) {
    lines.push("✅ ARAS AIR PULIH (Normal)");
  } else {
    lines.push(`ℹ️ Status: ${statusLabelBm[t.to]}`);
  }

  lines.push(`Stesen: ${s.name}${s.district ? ` (${s.district})` : ""}`);
  if (s.level !== null) {
    lines.push(`Aras air: ${s.level.toFixed(2)} m`);
  }
  const { alert, warning, danger } = s.thresholds;
  if (alert !== null && warning !== null && danger !== null) {
    lines.push(
      `Ambang: Waspada ${alert} m · Amaran ${warning} m · Bahaya ${danger} m`,
    );
  }
  lines.push(`Status: ${statusLabelBm[t.to]} (sebelumnya ${statusLabelBm[t.from]})`);
  if (s.lastUpdated !== null) {
    lines.push(`Kemas kini sumber: ${formatMyt(s.lastUpdated)}`);
  }
  lines.push("Sumber: JPS Malaysia — Public Infobanjir");
  return lines.join("\n");
}
