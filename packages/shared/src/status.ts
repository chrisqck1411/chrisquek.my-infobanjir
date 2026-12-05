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

/**
 * Fill percentage (2-100) of a station's level meter, scaled against its
 * danger threshold. Returns null when no meter can be drawn.
 */
export function levelPercent(
  level: number | null,
  danger: number | null,
): number | null {
  if (level === null || danger === null || danger === 0) return null;
  const pct = (level / danger) * 100;
  return Math.min(100, Math.max(2, pct));
}
