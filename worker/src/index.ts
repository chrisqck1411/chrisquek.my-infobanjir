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
} from "./transitions.js";
import { handleTelegramWebhook } from "./webhook.js";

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

export default {
  /**
   * Cron entry point — every 15 minutes.
   */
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
            console.error(JSON.stringify({ state, error: String(e) }));
          }
        }
        if (env.HEALTHCHECK_URL) {
          const path = ok ? "" : "/fail";
          await fetch(`${env.HEALTHCHECK_URL}${path}`).catch(() => {});
        }
      })(),
    );
  },

  /** Telegram webhook + health probe for ops. */
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/telegram-webhook") {
      if (req.method !== "POST") {
        return new Response("method not allowed", { status: 405 });
      }
      const secret = req.headers.get("x-telegram-bot-api-secret-token");
      if (
        !env.TELEGRAM_WEBHOOK_SECRET ||
        secret !== env.TELEGRAM_WEBHOOK_SECRET
      ) {
        return new Response("forbidden", { status: 403 });
      }
      let update: unknown;
      try {
        update = await req.json();
      } catch {
        return new Response("bad request", { status: 400 });
      }
      ctx.waitUntil(
        handleTelegramWebhook(env, update as never).catch((e) =>
          console.error("webhook failed", String(e)),
        ),
      );
      return new Response("ok");
    }

    return new Response("infobanjir worker ok");
  },
};
