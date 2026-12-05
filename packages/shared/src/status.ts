import type { StationStatus, Thresholds } from "./types.js";

/**
 * Compute JPS-style status from the current level and thresholds.
 *
 * Site convention (verified against source-tagged rows): a level at or
 * above a threshold counts as that status.
 *   level >= danger  -> "danger"  (Bahaya)
 *   level >= warning -> "warning" (Amaran)
 *   level >= alert   -> "alert"   (Waspada)
 *   otherwise        -> "normal"  (Normal)
 *
 * "no_data" when the level is missing or the alert/warning/danger
 * thresholds are missing. The "Normal" threshold column is a reference
 * baseline, not a crossing level — it is not used here.
 */
export function computeStatus(
  level: number | null,
  thresholds: Thresholds,
): StationStatus {
  if (
    level === null ||
    thresholds.alert === null ||
    thresholds.warning === null ||
    thresholds.danger === null
  ) {
    return "no_data";
  }
  if (level >= thresholds.danger) return "danger";
  if (level >= thresholds.warning) return "warning";
  if (level >= thresholds.alert) return "alert";
  return "normal";
}

function fraction(level: number, from: number, to: number): number {
  return to > from ? (level - from) / (to - from) : 0;
}

/**
 * Position (2-100) of a station's level on its threshold gauge.
 *
 * The gauge has fixed zones: normal 0-70, Waspada 70-80, Amaran 80-90,
 * Bahaya 90-100. Each zone is scaled from the station's own thresholds,
 * so a marker sits in the zone that matches its status. Normal runs from
 * zero up to the Waspada threshold; Bahaya saturates one Amaran-to-Bahaya
 * span above the danger threshold. Returns null when no gauge can be drawn.
 */
export function gaugePercent(
  level: number | null,
  thresholds: Pick<Thresholds, "alert" | "warning" | "danger">,
): number | null {
  const { alert, warning, danger } = thresholds;
  if (level === null || alert === null || warning === null || danger === null) {
    return null;
  }
  if (level >= danger) {
    const span = danger - warning;
    const over = span > 0 ? (level - danger) / span : 1;
    return 90 + Math.min(1, over) * 10;
  }
  if (level >= warning) return 80 + fraction(level, warning, danger) * 10;
  if (level >= alert) return 70 + fraction(level, alert, warning) * 10;
  if (alert <= 0) return 2;
  return Math.max(2, (level / alert) * 70);
}
