import { parseStations } from "@infobanjir/shared";

export interface Env {
  SOURCE_BASE_URL: string;
  /** Comma-separated state codes, phase 1: "KEL". */
  STATES: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_KEY?: string;
  TELEGRAM_BOT_TOKEN?: string;
  HEALTHCHECK_URL?: string;
}

/**
 * Build the source station-table URL for a state.
 */
export function stationTableUrl(env: Env, stateCode: string): string {
  return `${env.SOURCE_BASE_URL}/index.php/aras-air/data-paras-air/aras-air-data/?state=${stateCode}&district=ALL&station=ALL&lang=en`;
}

export default {
  /**
   * Cron entry point — runs every 15 minutes.
   * Increment 2 fills this in: fetch, parse, upsert, alert, push.
   */
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        const states = env.STATES.split(",").map((s) => s.trim()).filter(Boolean);
        for (const state of states) {
          const response = await fetch(stationTableUrl(env, state));
          const html = await response.text();
          const stations = parseStations(html, state);
          console.log(
            JSON.stringify({
              state,
              scheduledTime: event.scheduledTime,
              stations: stations.length,
            }),
          );
        }
      })(),
    );
  },

  /** Health probe for ops. */
  async fetch(): Promise<Response> {
    return new Response("infobanjir worker ok");
  },
};
