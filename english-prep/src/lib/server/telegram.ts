import "server-only";
import { z } from "zod";
import { getAuthEnv } from "./auth-env";

const SEND_TIMEOUT_MS = 10_000;

/** The part of a Telegram update the bot uses; everything else is ignored. */
export const telegramUpdateSchema = z.object({
  message: z
    .object({
      text: z.string().optional(),
      chat: z.object({ id: z.number(), type: z.string() }),
      from: z.object({ id: z.number(), username: z.string().optional() }).optional(),
    })
    .optional(),
});

export type TelegramMessage = NonNullable<z.infer<typeof telegramUpdateSchema>["message"]>;

export interface UrlButton {
  text: string;
  url: string;
}

/** Sends an HTML-formatted message. Failures are logged without the bot token. */
export async function sendTelegramMessage(chatId: number, html: string, button?: UrlButton): Promise<void> {
  const { TELEGRAM_BOT_TOKEN } = getAuthEnv();
  const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: html,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      reply_markup: button ? { inline_keyboard: [[button]] } : undefined,
    }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) console.error(`Telegram sendMessage failed: HTTP ${response.status}`);
}
