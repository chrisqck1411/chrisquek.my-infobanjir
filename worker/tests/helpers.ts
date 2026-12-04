import type { StationRecord, StationStatus } from "@infobanjir/shared";

/** Build a minimal StationRecord for tests. */
export function station(overrides: Partial<StationRecord> = {}): StationRecord {
  return {
    key: "KEL:test",
    sourceId: "0730891WL",
    name: "Sg. Ujian di Kampung Ujian (F1)",
    district: "Kota Bharu",
    mainBasin: "Sungai Kelantan",
    subBasin: "Sg. Ujian",
    stateCode: "KEL",
    graphId: "99999",
    lastUpdated: new Date("2026-12-05T01:15:00+08:00"),
    level: 2.5,
    thresholds: { normal: 1, alert: 2, warning: 3, danger: 4 },
    status: "normal",
    statusFromSource: null,
    ...overrides,
  };
}

export function statusMap(
  entries: [string, StationStatus][],
): Map<string, StationStatus> {
  return new Map(entries);
}
