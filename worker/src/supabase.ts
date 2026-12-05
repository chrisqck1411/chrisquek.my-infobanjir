import type { StationRecord, StationStatus } from "@infobanjir/shared";
import type { Transition } from "./transitions.js";

/**
 * Thin Supabase REST (PostgREST) client via plain fetch — no SDK, keeps
 * the Worker bundle small. All calls use the service role key, which
 * bypasses RLS.
 */
export interface DbConfig {
  url: string;
  serviceKey: string;
}

function apiHeaders(cfg: DbConfig, prefer: string): HeadersInit {
  return {
    apikey: cfg.serviceKey,
    Authorization: `Bearer ${cfg.serviceKey}`,
    "Content-Type": "application/json",
    Prefer: prefer,
  };
}

async function post(
  cfg: DbConfig,
  path: string,
  body: unknown,
  prefer: string,
): Promise<void> {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method: "POST",
    headers: apiHeaders(cfg, prefer),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`supabase ${path} HTTP ${res.status}: ${await res.text()}`);
  }
}

/** Previous stored statuses for one state, keyed by station key. */
export async function fetchPreviousStatuses(
  cfg: DbConfig,
  stateCode: string,
): Promise<Map<string, StationStatus>> {
  const res = await fetch(
    `${cfg.url}/rest/v1/stations?state_code=eq.${stateCode}&select=key,status`,
    { headers: apiHeaders(cfg, " ") },
  );
  if (!res.ok) {
    throw new Error(
      `supabase stations GET HTTP ${res.status}: ${await res.text()}`,
    );
  }
  const rows = (await res.json()) as { key: string; status: StationStatus }[];
  return new Map(rows.map((r) => [r.key, r.status]));
}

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
  updated_at: string;
}

export function stationRow(
  s: StationRecord,
  status: StationStatus,
  now: number,
): StationRow {
  return {
    key: s.key,
    source_id: s.sourceId,
    name: s.name,
    district: s.district,
    main_basin: s.mainBasin,
    sub_basin: s.subBasin,
    state_code: s.stateCode,
    graph_id: s.graphId,
    threshold_normal: s.thresholds.normal,
    threshold_alert: s.thresholds.alert,
    threshold_warning: s.thresholds.warning,
    threshold_danger: s.thresholds.danger,
    last_level: s.level,
    last_source_ts: s.lastUpdated?.toISOString() ?? null,
    status,
    updated_at: new Date(now).toISOString(),
  };
}

export async function upsertStations(
  cfg: DbConfig,
  rows: StationRow[],
): Promise<void> {
  await post(
    cfg,
    "stations?on_conflict=key",
    rows,
    "resolution=merge-duplicates,return=minimal",
  );
}

export async function insertReadings(
  cfg: DbConfig,
  stations: StationRecord[],
  statuses: Map<string, StationStatus>,
  now: number,
): Promise<void> {
  const rows = stations
    .filter((s) => s.lastUpdated !== null)
    .map((s) => ({
      station_key: s.key,
      ts: s.lastUpdated!.toISOString(),
      level: s.level,
      status: statuses.get(s.key) ?? s.status,
      fetched_at: new Date(now).toISOString(),
    }));
  if (rows.length === 0) return;
  await post(
    cfg,
    "readings?on_conflict=station_key,ts",
    rows,
    "resolution=ignore-duplicates,return=minimal",
  );
}

export async function insertAlertEvents(
  cfg: DbConfig,
  transitions: Transition[],
): Promise<void> {
  if (transitions.length === 0) return;
  const rows = transitions.map((t) => ({
    station_key: t.station.key,
    from_status: t.from,
    to_status: t.to,
    level: t.station.level,
  }));
  await post(cfg, "alert_events", rows, "return=minimal");
}

export interface TelegramTarget {
  userId: string;
  chatId: number;
}

/**
 * Telegram chat IDs subscribed to a station (channel 'telegram').
 *
 * Two queries: subscriptions and telegram_links both reference auth.users
 * with no FK between them, so PostgREST cannot embed one in the other.
 */
export async function telegramTargetsForStation(
  cfg: DbConfig,
  stationKey: string,
): Promise<TelegramTarget[]> {
  const subRes = await fetch(
    `${cfg.url}/rest/v1/subscriptions` +
      `?select=user_id` +
      `&station_key=eq.${encodeURIComponent(stationKey)}` +
      `&channel=eq.telegram`,
    { headers: apiHeaders(cfg, " ") },
  );
  if (!subRes.ok) {
    throw new Error(
      `supabase subscriptions GET HTTP ${subRes.status}: ${await subRes.text()}`,
    );
  }
  const subs = (await subRes.json()) as { user_id: string }[];
  if (subs.length === 0) return [];

  const ids = subs.map((s) => s.user_id).join(",");
  const linkRes = await fetch(
    `${cfg.url}/rest/v1/telegram_links?select=user_id,chat_id&user_id=in.(${ids})`,
    { headers: apiHeaders(cfg, " ") },
  );
  if (!linkRes.ok) {
    throw new Error(
      `supabase telegram_links GET HTTP ${linkRes.status}: ${await linkRes.text()}`,
    );
  }
  const links = (await linkRes.json()) as {
    user_id: string;
    chat_id: number;
  }[];
  return links.map((l) => ({ userId: l.user_id, chatId: l.chat_id }));
}

export interface NotificationLogRow {
  user_id: string | null;
  station_key: string;
  channel: string;
  message: string;
}

export async function insertNotificationLog(
  cfg: DbConfig,
  rows: NotificationLogRow[],
): Promise<void> {
  if (rows.length === 0) return;
  await post(cfg, "notification_log", rows, "return=minimal");
}

/** Link tokens expire 24 hours after creation. */
export const LINK_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

async function restDelete(cfg: DbConfig, path: string): Promise<void> {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method: "DELETE",
    headers: apiHeaders(cfg, "return=minimal"),
  });
  if (!res.ok) {
    throw new Error(
      `supabase ${path} DELETE HTTP ${res.status}: ${await res.text()}`,
    );
  }
}

/**
 * Consume a Telegram link token: look it up, check expiry, upsert the
 * chat link, delete the token. Returns the user_id, or null when the
 * token is unknown or expired.
 */
export async function consumeLinkToken(
  cfg: DbConfig,
  token: string,
  chatId: number,
  now: number,
): Promise<string | null> {
  const lookup = await fetch(
    `${cfg.url}/rest/v1/telegram_link_tokens` +
      `?token=eq.${encodeURIComponent(token)}&select=user_id,created_at`,
    { headers: apiHeaders(cfg, " ") },
  );
  if (!lookup.ok) {
    throw new Error(
      `supabase telegram_link_tokens GET HTTP ${lookup.status}: ${await lookup.text()}`,
    );
  }
  const rows = (await lookup.json()) as {
    user_id: string;
    created_at: string;
  }[];
  const row = rows[0];
  if (!row) return null;
  if (now - Date.parse(row.created_at) > LINK_TOKEN_TTL_MS) {
    await restDelete(
      cfg,
      `telegram_link_tokens?token=eq.${encodeURIComponent(token)}`,
    );
    return null;
  }

  await post(
    cfg,
    "telegram_links?on_conflict=user_id",
    [{ user_id: row.user_id, chat_id: chatId }],
    "resolution=merge-duplicates,return=minimal",
  );
  await restDelete(
    cfg,
    `telegram_link_tokens?token=eq.${encodeURIComponent(token)}`,
  );
  return row.user_id;
}
