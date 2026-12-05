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

/* ---------- Authenticated (user JWT) operations ---------- */

async function restAuth(
  method: string,
  token: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  const { url, key } = assertConfig();
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function check(res: Response, what: string): Promise<void> {
  if (!res.ok) {
    throw new Error(`${what} HTTP ${res.status}: ${await res.text()}`);
  }
}

/** Is the signed-in user subscribed to this station on Telegram? */
export async function isSubscribed(
  token: string,
  userId: string,
  stationKey: string,
): Promise<boolean> {
  const res = await restAuth(
    "GET",
    token,
    `subscriptions?user_id=eq.${userId}&station_key=eq.${encodeURIComponent(stationKey)}&channel=eq.telegram&select=station_key`,
  );
  await check(res, "subscriptions GET");
  const rows = (await res.json()) as unknown[];
  return rows.length > 0;
}

export async function subscribe(
  token: string,
  userId: string,
  stationKey: string,
): Promise<void> {
  const res = await restAuth("POST", token, "subscriptions", [
    { user_id: userId, station_key: stationKey, channel: "telegram" },
  ]);
  await check(res, "subscribe");
}

export async function unsubscribe(
  token: string,
  userId: string,
  stationKey: string,
): Promise<void> {
  const res = await restAuth(
    "DELETE",
    token,
    `subscriptions?user_id=eq.${userId}&station_key=eq.${encodeURIComponent(stationKey)}&channel=eq.telegram`,
  );
  await check(res, "unsubscribe");
}

export interface SubscriptionView {
  station_key: string;
  stations: { name: string; district: string } | null;
}

/** The user's Telegram subscriptions with station names. */
export async function listSubscriptions(
  token: string,
): Promise<SubscriptionView[]> {
  const res = await restAuth(
    "GET",
    token,
    "subscriptions?channel=eq.telegram&select=station_key,stations(name,district)&order=station_key",
  );
  await check(res, "subscriptions GET");
  return res.json();
}

/** One-time token for linking Telegram (stored owner-scoped via RLS). */
export async function createTelegramLinkToken(
  token: string,
  userId: string,
): Promise<string> {
  const linkToken = crypto.randomUUID();
  const res = await restAuth("POST", token, "telegram_link_tokens", [
    { token: linkToken, user_id: userId },
  ]);
  await check(res, "telegram link token");
  return linkToken;
}

/** The linked Telegram chat, or null when not linked. */
export async function getTelegramLink(
  token: string,
  userId: string,
): Promise<{ chat_id: number } | null> {
  const res = await restAuth(
    "GET",
    token,
    `telegram_links?user_id=eq.${userId}&select=chat_id`,
  );
  await check(res, "telegram_links GET");
  const rows = (await res.json()) as { chat_id: number }[];
  return rows[0] ?? null;
}
