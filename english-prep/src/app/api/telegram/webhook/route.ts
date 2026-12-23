import { AuthConfigError, getAuthEnv } from "@/lib/server/auth-env";
import { safeEqual } from "@/lib/server/safe-equal";
import { telegramUpdateSchema } from "@/lib/server/telegram";
import { handleBotMessage } from "@/lib/server/telegram-bot";

const SECRET_HEADER = "x-telegram-bot-api-secret-token";
const MAX_BODY_BYTES = 100_000;

/** Telegram webhook. Always answers 200 for valid calls so Telegram does not retry forever. */
export async function POST(request: Request): Promise<Response> {
  let secret: string;
  try {
    secret = getAuthEnv().TELEGRAM_WEBHOOK_SECRET;
  } catch (error) {
    if (error instanceof AuthConfigError) console.error(error.message);
    return new Response(null, { status: 503 });
  }
  if (!safeEqual(request.headers.get(SECRET_HEADER) ?? "", secret)) return new Response(null, { status: 401 });
  if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  const update = telegramUpdateSchema.safeParse(await request.json().catch(() => null));
  const message = update.success ? update.data.message : undefined;
  // Codes go only to private chats, never to groups.
  if (message && message.chat.type === "private") {
    try {
      await handleBotMessage(message);
    } catch (error) {
      console.error("Telegram webhook failed:", error instanceof Error ? error.message : "unknown error");
    }
  }
  return new Response(null, { status: 200 });
}
