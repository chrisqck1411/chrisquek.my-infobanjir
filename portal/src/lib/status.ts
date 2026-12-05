import type { StationStatus } from "$shared/types.js";

/** CSS class per status, styled in +layout.svelte. */
export const statusBadgeClass: Record<StationStatus, string> = {
  normal: "badge badge-normal",
  alert: "badge badge-alert",
  warning: "badge badge-warning",
  danger: "badge badge-danger",
  no_data: "badge badge-nodata",
};

/** Severity order for sorting station lists. */
export const STATUS_ORDER: Record<StationStatus, number> = {
  danger: 0,
  warning: 1,
  alert: 2,
  no_data: 3,
  normal: 4,
};
