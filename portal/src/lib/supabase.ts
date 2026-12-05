import {
  readingsQuery,
  stationQuery,
  stationsQuery,
  type ReadingRow,
  type StationRow,
} from "$shared/rest.js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function assertConfig(): { url: string; key: string } {
  if (!SUPABASE_URL || !ANON_KEY) {
    throw new Error(
      "portal/.env missing: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY",
    );
  }
  return { url: SUPABASE_URL, key: ANON_KEY };
}

async function restGet<T>(path: string): Promise<T> {
  const { url, key } = assertConfig();
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) {
    throw new Error(`supabase ${path} HTTP ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as T;
}

/** All stations of one state (default: Kelantan, phase 1). */
export async function fetchStations(stateCode = "KEL"): Promise<StationRow[]> {
  return restGet<StationRow[]>(stationsQuery(stateCode));
}

/** One station by key, or null when unknown. */
export async function fetchStation(stationKey: string): Promise<StationRow | null> {
  const rows = await restGet<StationRow[]>(stationQuery(stationKey));
  return rows[0] ?? null;
}

/** Newest-first readings for one station (default: last 96 = 24 hours). */
export async function fetchReadings(
  stationKey: string,
  limit = 96,
): Promise<ReadingRow[]> {
  return restGet<ReadingRow[]>(readingsQuery(stationKey, limit));
}
