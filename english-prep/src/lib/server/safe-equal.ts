import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time string comparison; hashing first hides the length of the secret too. */
export function safeEqual(a: string, b: string): boolean {
  const digest = (value: string): Buffer => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
