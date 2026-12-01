import { connection } from "next/server";
import { activeProvider, getEnv } from "@/lib/server/env";
import { memoryRoot } from "@/lib/server/obsidian";

/** Tells the client which features are available. Never returns keys. */
export async function GET(): Promise<Response> {
  await connection();
  const env = getEnv();
  const provider = activeProvider(env);
  return Response.json({
    provider,
    model: provider === "gemini" ? env.GEMINI_MODEL : provider === "groq" ? env.GROQ_MODEL : null,
    obsidian: memoryRoot() !== null,
  });
}
