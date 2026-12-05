/** Send a plain-text Telegram message. Returns true on HTTP 200. */
export async function sendTelegramMessage(
  botToken: string,
  chatId: number,
  text: string,
): Promise<boolean> {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  return res.ok;
}

/** Extract the one-time link token from a /start command. */
export function parseStartToken(text: string): string | null {
  const m = text.match(/^\/start\s+(\S+)$/);
  return m ? m[1]! : null;
}

/** Telegram structure of an incoming update (only the fields we use). */
export interface TelegramUpdate {
  message?: {
    chat?: { id?: number };
    text?: string;
  };
}

export const MSG_LINKED =
  "✅ Telegram berjaya dipautkan dengan akaun Infobanjir anda.\n" +
  "Anda akan menerima amaran banjir untuk stesen yang anda langgan.";

export const MSG_LINK_FAILED =
  "❌ Kod pautan tidak sah atau telah luput (24 jam).\n" +
  "Buka portal Infobanjir → Akaun → Pautkan Telegram untuk kod baharu.";

export const MSG_HELP =
  "Bot amaran banjir Infobanjir (Kelantan).\n" +
  "Buka https://infobanjir.chrisquek.my untuk melihat aras air dan melanggan amaran stesen.";
