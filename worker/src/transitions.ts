import type { StationRecord, StationStatus } from "@infobanjir/shared";

/** A station is stale when its source reading is older than 60 minutes. */
export const STALE_AFTER_MS = 60 * 60 * 1000;

/**
 * Effective status: the parsed status, overridden to "no_data" when the
 * source reading is stale. Matches the source site's "Tiada Data Terkini".
 */
export function effectiveStatus(
  station: StationRecord,
  now: number,
): StationStatus {
  if (station.lastUpdated === null) return "no_data";
  if (now - station.lastUpdated.getTime() > STALE_AFTER_MS) {
    return "no_data";
  }
  return station.status;
}

export interface Transition {
  station: StationRecord;
  from: StationStatus;
  to: StationStatus;
}

/**
 * Diff freshly parsed stations against their previous stored statuses.
 * First sighting of a non-normal station is recorded as from "no_data".
 * First sighting of a normal station produces no event (baseline).
 */
export function computeTransitions(
  stations: StationRecord[],
  previous: Map<string, StationStatus>,
  now: number,
): Transition[] {
  const out: Transition[] = [];
  for (const station of stations) {
    const to = effectiveStatus(station, now);
    const from = previous.get(station.key);
    if (from === undefined) {
      if (to !== "normal") {
        out.push({ station, from: "no_data", to });
      }
      continue;
    }
    if (from !== to) {
      out.push({ station, from, to });
    }
  }
  return out;
}

/** Severity order for escalation checks. no_data sorts below normal. */
const SEVERITY: Record<StationStatus, number> = {
  no_data: -1,
  normal: 0,
  alert: 1,
  warning: 2,
  danger: 3,
};

/**
 * Telegram + push notification policy (approved requirements):
 * - entering Warning or Danger from below: alert
 * - escalation (Warning -> Danger): re-alert
 * - return to Normal from Warning/Danger: resolve notice
 * - everything else (Alert level, staleness, de-escalation still above
 *   Normal): silent, event logged only.
 */
export function shouldNotifyTelegram(
  from: StationStatus,
  to: StationStatus,
): boolean {
  if (to === "normal" && (from === "warning" || from === "danger")) {
    return true;
  }
  if (to === "warning" || to === "danger") {
    return SEVERITY[from] < SEVERITY[to];
  }
  return false;
}
