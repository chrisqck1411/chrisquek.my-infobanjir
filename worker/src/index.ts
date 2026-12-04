import type { Env } from "./env.js";
import { ingestState } from "./ingest.js";
import { formatTransitionMessage } from "./messages.js";
import {
  fetchPreviousStatuses,
  insertAlertEvents,
  insertNotificationLog,
  insertReadings,
  stationRow,
  telegramTargetsForStation,
  upsertStations,
  type DbConfig,
  type NotificationLogRow,
} from "./supabase.js";
import { sendTelegramMessage } from "./telegram.js";
import {
  computeTransitions,
  effectiveStatus,
  shouldNotifyTelegram,
  type Transition,
} from "./transitions.js";

export interface IngestResult {
  state: string;
  stations: number;
  transitions: number;
  notified: number;
  dryRun: boolean;
}

/**
 * One cron cycle for one state: fetch, parse, store, detect transitions,
 * notify. Dry-run (parse + log only) when Supabase is not configured.
 */
export async function runStateCycle(
  env: Env,
  stateCode: string,
  now: number,
): Promise<IngestResult> {
  const db: DbConfig | null =
    env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY
      ? { url: env.SUPABASE_URL, serviceKey: env.SUPABASE_SERVICE_KEY }
      : null;

  const stations = await ingestState(env, stateCode);
  const statuses = new Map(
    stations.map((s) => [s.key, effectiveStatus(s, now)]),
  );

  const previous = db
    ? await fetchPreviousStatuses(db, stateCode)
    : new Map();
  const transitions = computeTransitions(stations, previous, now);

  let notified = 0;
  if (db) {
    await upsertStations(
      db,
      stations.map((s) => stationRow(s, statuses.get(s.key)!, now)),
    );
    await insertReadings(db, stations, statuses, now);
    await insertAlertEvents(db, transitions);

    if (env.TELEGRAM_BOT_TOKEN) {
      const logs: NotificationLogRow[] = [];
      for (const t of transitions) {
        if (!shouldNotifyTelegram(t.from, t.to)) continue;
        const targets = await telegramTargetsForStation(db, t.station.key);
        if (targets.length === 0) continue;
        const text = formatTransitionMessage(t);
        for (const target of targets) {
          const sent = await sendTelegramMessage(
            env.TELEGRAM_BOT_TOKEN,
            target.chatId,
            text,
          );
          if (sent) {
            notified++;
            logs.push({
              user_id: target.userId,
              station_key: t.station.key,
              channel: "telegram",
              message: text,
            });
          }
        }
      }
      await insertNotificationLog(db, logs);
    }
  }

  return {
    state: stateCode,
    stations: stations.length,
    transitions: transitions.length,
    notified,
    dryRun: !db,
  };
}

/**
 * Cron entry point — every 15 minutes.
 */
export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        const states = env.STATES.split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const now = event.scheduledTime;
        let ok = true;
        for (const state of states) {
          try {
            const result = await runStateCycle(env, state, now);
            console.log(JSON.stringify(result));
          } catch (e) {
            ok = false;
            console.error(
              JSON.stringify({ state, error: String(e) }),
            );
          }
        }
        if (env.HEALTHCHECK_URL) {
          const path = ok ? "" : "/fail";
          await fetch(`${env.HEALTHCHECK_URL}${path}`).catch(() => {});
        }
      })(),
    );
  },

  /** Health probe for ops. */
  async fetch(): Promise<Response> {
    return new Response("infobanjir worker ok");
  },
};
