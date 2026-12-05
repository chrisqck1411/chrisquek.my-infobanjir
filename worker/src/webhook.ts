import type { Env } from "./env.js";
import type { DbConfig } from "./supabase.js";
import { consumeLinkToken } from "./supabase.js";
import {
  MSG_HELP,
  MSG_LINK_FAILED,
  MSG_LINKED,
  parseStartToken,
  sendTelegramMessage,
  type TelegramUpdate,
} from "./telegram.js";

/**
 * Handle one Telegram webhook update. Only /start <token> does anything
 * meaningful (account linking); everything else gets the help text.
 */
export async function handleTelegramWebhook(
  env: Env,
  update: TelegramUpdate,
): Promise<void> {
  const chatId = update.message?.chat?.id;
  const text = update.message?.text;
  if (chatId === undefined || !env.TELEGRAM_BOT_TOKEN) return;

  if (text !== undefined && text.startsWith("/start")) {
    const db: DbConfig | null =
      env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY
        ? { url: env.SUPABASE_URL, serviceKey: env.SUPABASE_SERVICE_KEY }
        : null;
    const token = parseStartToken(text);
    const userId =
      db && token
        ? await consumeLinkToken(db, token, chatId, Date.now()).catch(() => null)
        : null;
    await sendTelegramMessage(
      env.TELEGRAM_BOT_TOKEN,
      chatId,
      userId ? MSG_LINKED : MSG_LINK_FAILED,
    );
    return;
  }

  await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, chatId, MSG_HELP);
}
