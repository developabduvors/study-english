import "server-only";
import { RESET_CODE_MAX_ATTEMPTS, RESET_CODE_TTL_SECONDS } from "@/lib/auth/shared";
import { getAuthEnv } from "./auth-env";
import { findProfile } from "./profiles";
import { issueResetCode } from "./reset-codes";
import { sendTelegramMessage, type TelegramMessage, type UrlButton } from "./telegram";

const CODE_COMMANDS = ["/start", "/kod"];

const HELP_TEXT = "Parolni tiklash kodi kerak boʻlsa, /kod yuboring.";

const NO_USERNAME_TEXT = `Telegram akkauntingizda username yoʻq.
Telegram → Sozlamalar → Username qoʻying. Keyin saytda roʻyxatdan oʻtishda oʻsha username'ni yozing.`;

function notLinkedText(telegramUsername: string): string {
  return `@${telegramUsername} hech qaysi akkauntga bogʻlanmagan.
Saytda roʻyxatdan oʻtishda aynan shu Telegram username yozilgan boʻlishi kerak.`;
}

function codeText(code: string, username: string): string {
  return `🔑 Parolni tiklash kodi: <code>${code}</code>

Login: <b>${username}</b>
⏱ ${RESET_CODE_TTL_SECONDS / 60} daqiqa amal qiladi, ${RESET_CODE_MAX_ATTEMPTS} ta urinish bor.
Kodni hech kimga bermang.`;
}

function isCodeCommand(text: string): boolean {
  const command = text.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  // Commands may arrive as "/kod@botname" in some clients.
  return CODE_COMMANDS.some((name) => command === name || command.startsWith(`${name}@`));
}

/** Telegram rejects inline buttons that do not point to https, so local runs get no button. */
function siteButton(username: string): UrlButton | undefined {
  const { APP_URL } = getAuthEnv();
  if (!APP_URL.startsWith("https://")) return undefined;
  const url = new URL("/forgot", APP_URL);
  url.searchParams.set("u", username);
  return { text: "Saytga qaytish", url: url.toString() };
}

/**
 * Start or /kod: gives a reset code, but only to the Telegram account whose username
 * was saved at signup. Telegram vouches for `from.username`, so nobody can ask for
 * someone else's code.
 */
export async function handleBotMessage(message: TelegramMessage): Promise<void> {
  const chatId = message.chat.id;
  if (!message.text || !isCodeCommand(message.text)) {
    await sendTelegramMessage(chatId, HELP_TEXT);
    return;
  }

  const telegramUsername = message.from?.username?.toLowerCase();
  if (!telegramUsername) {
    await sendTelegramMessage(chatId, NO_USERNAME_TEXT);
    return;
  }

  const profile = await findProfile("telegram_username", telegramUsername);
  if (!profile) {
    await sendTelegramMessage(chatId, notLinkedText(telegramUsername));
    return;
  }

  const issued = issueResetCode(profile.id);
  if (!issued.ok) {
    await sendTelegramMessage(chatId, `Kod hozirgina yuborildi. ${issued.retryInSeconds} soniyadan keyin qayta soʻrang.`);
    return;
  }
  await sendTelegramMessage(chatId, codeText(issued.code, profile.username), siteButton(profile.username));
}
