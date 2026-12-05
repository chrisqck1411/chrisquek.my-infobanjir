import type { StationStatus } from "./types.js";

/** A row of the `stations` table as served by PostgREST. */
export interface StationRow {
  key: string;
  source_id: string | null;
  name: string;
  district: string;
  main_basin: string;
  sub_basin: string;
  state_code: string;
  graph_id: string | null;
  threshold_normal: number | null;
  threshold_alert: number | null;
  threshold_warning: number | null;
  threshold_danger: number | null;
  last_level: number | null;
  last_source_ts: string | null;
  status: StationStatus;
}

/** A row of the `readings` table as served by PostgREST. */
export interface ReadingRow {
  station_key: string;
  ts: string;
  level: number | null;
  status: StationStatus;
}

const STATION_COLUMNS =
  "key,source_id,name,district,main_basin,sub_basin,state_code,graph_id," +
  "threshold_normal,threshold_alert,threshold_warning,threshold_danger," +
  "last_level,last_source_ts,status";

/** PostgREST path: all stations of one state, ordered by name. */
export function stationsQuery(stateCode: string): string {
  return `stations?state_code=eq.${stateCode}&select=${STATION_COLUMNS}&order=name`;
}

/** PostgREST path: one station by key. */
export function stationQuery(stationKey: string): string {
  return `stations?key=eq.${encodeURIComponent(stationKey)}&select=${STATION_COLUMNS}`;
}

/**
 * PostgREST path: newest readings for one station.
 * Results arrive newest-first; reverse for chronological charts.
 */
export function readingsQuery(stationKey: string, limit = 96): string {
  return (
    `readings?station_key=eq.${encodeURIComponent(stationKey)}` +
    `&select=ts,level,status&order=ts.desc&limit=${limit}`
  );
}
