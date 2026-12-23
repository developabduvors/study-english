"use client";

export interface AuthResult {
  ok: boolean;
  error?: string;
  attemptsLeft?: number;
}

const FALLBACK_ERROR = "Xatolik. Qayta urinib koʻring.";

/** POSTs to an auth route and reads its `{ error, attemptsLeft }` reply without throwing. */
export async function postAuth(url: string, body: unknown): Promise<AuthResult> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: "Server bilan aloqa yoʻq. Internetni tekshiring." };
  }
  const data: unknown = await response.json().catch(() => null);
  const error = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : undefined;
  const attemptsLeft = typeof data === "object" && data !== null && "attemptsLeft" in data && typeof data.attemptsLeft === "number" ? data.attemptsLeft : undefined;
  if (response.ok) return { ok: true };
  return { ok: false, error: error ?? FALLBACK_ERROR, attemptsLeft };
}

/** First validation message from a zod result, for showing next to a form. */
export function firstIssue(result: { success: boolean; error?: { issues: { message: string }[] } }): string | null {
  if (result.success) return null;
  return result.error?.issues[0]?.message ?? FALLBACK_ERROR;
}
