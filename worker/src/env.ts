export interface Env {
  SOURCE_BASE_URL: string;
  /** Comma-separated state codes, phase 1: "KEL". */
  STATES: string;
  /** Supabase project URL, e.g. https://xyz.supabase.co. */
  SUPABASE_URL?: string;
  /** Supabase service role key — secret, never in wrangler.jsonc. */
  SUPABASE_SERVICE_KEY?: string;
  /** Telegram bot token from @BotFather — secret. */
  TELEGRAM_BOT_TOKEN?: string;
  /** Shared secret set on the Telegram webhook; validates updates. */
  TELEGRAM_WEBHOOK_SECRET?: string;
  /** healthchecks.io ping URL — ping on success, /fail on failure. */
  HEALTHCHECK_URL?: string;
}
