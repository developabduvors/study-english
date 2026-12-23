import "server-only";
import { randomInt } from "node:crypto";
import { RESET_CODE_MAX_ATTEMPTS, RESET_CODE_TTL_SECONDS } from "@/lib/auth/shared";
import { safeEqual } from "./safe-equal";

interface PendingCode {
  code: string;
  issuedAt: number;
  expiresAt: number;
  attemptsLeft: number;
}

const RESEND_COOLDOWN_MS = 30_000;
const CODE_SPACE = 1_000_000;

// Kept in server memory on purpose: a code lives 5 minutes, the app runs as one instance,
// and after a restart the user simply asks the bot again. globalThis keeps a single map
// even if Next bundles this module into more than one route chunk.
const holder = globalThis as typeof globalThis & { __passwordResetCodes?: Map<string, PendingCode> };
const codes: Map<string, PendingCode> = (holder.__passwordResetCodes ??= new Map());

function sweepExpired(now: number): void {
  for (const [userId, pending] of codes) {
    if (pending.expiresAt <= now) codes.delete(userId);
  }
}

export type IssueResult = { ok: true; code: string } | { ok: false; retryInSeconds: number };

/** New 6-digit code for a user; replaces any older one. */
export function issueResetCode(userId: string, now: number = Date.now()): IssueResult {
  sweepExpired(now);
  const existing = codes.get(userId);
  if (existing && now - existing.issuedAt < RESEND_COOLDOWN_MS) {
    return { ok: false, retryInSeconds: Math.ceil((RESEND_COOLDOWN_MS - (now - existing.issuedAt)) / 1000) };
  }
  const code = randomInt(0, CODE_SPACE).toString().padStart(6, "0");
  codes.set(userId, { code, issuedAt: now, expiresAt: now + RESET_CODE_TTL_SECONDS * 1000, attemptsLeft: RESET_CODE_MAX_ATTEMPTS });
  return { ok: true, code };
}

export type VerifyResult = { ok: true } | { ok: false; reason: "missing" | "wrong"; attemptsLeft: number };

/** Checks and consumes a code. Three wrong tries or five minutes and the code is gone. */
export function verifyResetCode(userId: string, code: string, now: number = Date.now()): VerifyResult {
  const pending = codes.get(userId);
  if (!pending || pending.expiresAt <= now) {
    codes.delete(userId);
    return { ok: false, reason: "missing", attemptsLeft: 0 };
  }
  if (safeEqual(code, pending.code)) {
    codes.delete(userId);
    return { ok: true };
  }
  pending.attemptsLeft -= 1;
  if (pending.attemptsLeft <= 0) codes.delete(userId);
  return { ok: false, reason: "wrong", attemptsLeft: Math.max(0, pending.attemptsLeft) };
}
