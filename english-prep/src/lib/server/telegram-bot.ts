import "server-only";
import { RESET_CODE_MAX_ATTEMPTS, RESET_CODE_TTL_SECONDS } from "@/lib/auth/shared";
import { getAuthEnv } from "./auth-env";
import { bindTelegramUser, findProfile, type Profile } from "./profiles";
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

const OTHER_ACCOUNT_TEXT = `Bu login boshqa Telegram akkauntga bogʻlangan, shuning uchun kod bu yerga yuborilmaydi.
Yordam kerak boʻlsa, sizni taklif qilgan odamga yozing.`;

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

type Recipient = { ok: true; profile: Profile } | { ok: false; reply: string };

/**
 * Finds whose code this chat may receive. The numeric Telegram id is the real identity:
 * a username can be dropped and claimed by someone else, the id cannot. The first request
 * from the username saved at signup binds that id; afterwards only that id gets codes.
 */
async function findRecipient(telegramUserId: number, telegramUsername: string | undefined): Promise<Recipient> {
  const bound = await findProfile("telegram_user_id", telegramUserId);
  if (bound) return { ok: true, profile: bound };
  if (!telegramUsername) return { ok: false, reply: NO_USERNAME_TEXT };

  const byName = await findProfile("telegram_username", telegramUsername);
  if (!byName) return { ok: false, reply: notLinkedText(telegramUsername) };
  if (byName.telegram_user_id !== null) return { ok: false, reply: OTHER_ACCOUNT_TEXT };
  if (!(await bindTelegramUser(byName.id, telegramUserId))) return { ok: false, reply: OTHER_ACCOUNT_TEXT };
  return { ok: true, profile: byName };
}

/** Start or /kod: sends a reset code to the Telegram account tied to the user's profile. */
export async function handleBotMessage(message: TelegramMessage): Promise<void> {
  const chatId = message.chat.id;
  if (!message.text || !isCodeCommand(message.text)) {
    await sendTelegramMessage(chatId, HELP_TEXT);
    return;
  }
  if (!message.from) return;

  const recipient = await findRecipient(message.from.id, message.from.username?.toLowerCase());
  if (!recipient.ok) {
    await sendTelegramMessage(chatId, recipient.reply);
    return;
  }

  const { profile } = recipient;
  const issued = await issueResetCode(profile.id);
  if (!issued.ok) {
    await sendTelegramMessage(chatId, `Kod hozirgina yuborildi. ${issued.retryInSeconds} soniyadan keyin qayta soʻrang.`);
    return;
  }
  await sendTelegramMessage(chatId, codeText(issued.code, profile.username), siteButton(profile.username));
}
