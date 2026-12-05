import type { StationStatus } from "$shared/types.js";

/** Severity order for sorting station lists. */
export const STATUS_ORDER: Record<StationStatus, number> = {
  danger: 0,
  warning: 1,
  alert: 2,
  no_data: 3,
  normal: 4,
};
