import "server-only";
import { createHash, randomInt } from "node:crypto";
import { RESET_CODE_MAX_ATTEMPTS, RESET_CODE_TTL_SECONDS } from "@/lib/auth/shared";
import { getAdminClient } from "./supabase";

const RESEND_COOLDOWN_SECONDS = 30;
const CODE_SPACE = 1_000_000;
const MATCHED = -1;

// Codes live in Postgres, not memory: on serverless the bot and the reset form can run in
// different instances. Only a hash is stored; the 5-minute expiry is the main protection.
function hashCode(userId: string, code: string): string {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

export type IssueResult = { ok: true; code: string } | { ok: false; retryInSeconds: number };

/** New 6-digit code for a user; replaces any older one unless one was sent seconds ago. */
export async function issueResetCode(userId: string): Promise<IssueResult> {
  const code = randomInt(0, CODE_SPACE).toString().padStart(6, "0");
  const { data, error } = await getAdminClient().rpc("issue_reset_code", {
    p_user_id: userId,
    p_code_hash: hashCode(userId, code),
    p_ttl_seconds: RESET_CODE_TTL_SECONDS,
    p_cooldown_seconds: RESEND_COOLDOWN_SECONDS,
    p_attempts: RESET_CODE_MAX_ATTEMPTS,
  });
  if (error || typeof data !== "number") throw new Error(`issue_reset_code failed: ${error?.message ?? "bad reply"}`);
  return data === 0 ? { ok: true, code } : { ok: false, retryInSeconds: data };
}

export type VerifyResult = { ok: true } | { ok: false; reason: "missing" | "wrong"; attemptsLeft: number };

/** Checks and consumes a code. Three wrong tries or five minutes and the code is gone. */
export async function verifyResetCode(userId: string, code: string): Promise<VerifyResult> {
  const { data, error } = await getAdminClient().rpc("consume_reset_code", { p_user_id: userId, p_code_hash: hashCode(userId, code) });
  if (error || typeof data !== "number") throw new Error(`consume_reset_code failed: ${error?.message ?? "bad reply"}`);
  if (data === MATCHED) return { ok: true };
  return data > 0 ? { ok: false, reason: "wrong", attemptsLeft: data } : { ok: false, reason: "missing", attemptsLeft: 0 };
}
