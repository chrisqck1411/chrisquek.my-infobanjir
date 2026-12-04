export type StationStatus =
  | "normal"
  | "alert"
  | "warning"
  | "danger"
  | "no_data";

export interface Thresholds {
  normal: number | null;
  alert: number | null;
  warning: number | null;
  danger: number | null;
}

/**
 * One station row parsed from the JPS Public Infobanjir water-level page.
 *
 * Field quirks of the source (see parser.ts):
 * - `sourceId` may be null (empty cell, "No Data", or legacy/MADA codes).
 *   It is NOT unique: two different stations can share one sourceId.
 * - `graphId` (from the wl-graph link) is the only reliable per-row identity.
 * - Levels can be negative (station datum below zero).
 */
export interface StationRecord {
  /** Canonical key: `{stateCode}:{graphId or slug(name@district)}`. */
  key: string;
  /** Raw station ID cell; may be null. Not unique — do not use as key. */
  sourceId: string | null;
  name: string;
  district: string;
  mainBasin: string;
  subBasin: string;
  stateCode: string;
  /** JPS graph page ID, e.g. `_DGMG0002`, `25391`, `4824001_DGMG0021`. */
  graphId: string | null;
  /** Source reading time in Malaysia local time (UTC+8), as a Date. */
  lastUpdated: Date | null;
  level: number | null;
  thresholds: Thresholds;
  /** Status computed locally from level + thresholds. */
  status: StationStatus;
  /** Status the source page tagged on the row itself, when present. */
  statusFromSource: StationStatus | null;
}
