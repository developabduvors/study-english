import "server-only";
import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

const envSchema = z.object({
  // Empty values in .env files arrive as "", treat them as "not set".
  AI_PROVIDER: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["gemini", "groq"]).optional()),
  GEMINI_API_KEY: optionalText,
  GEMINI_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().min(1).default("gemini-flash-latest")),
  GEMINI_FAST_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().min(1).default("gemini-flash-lite-latest")),
  GROQ_API_KEY: optionalText,
  GROQ_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().min(1).default("openai/gpt-oss-120b")),
  OBSIDIAN_VAULT_PATH: optionalText,
  OBSIDIAN_FOLDER: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().min(1).default("English Prep")),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/** Validated server environment. Throws once at first use if misconfigured. */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
  }
  cached = parsed.data;
  return cached;
}

export type Provider = "gemini" | "groq";

export function activeProvider(env: Env = getEnv()): Provider | null {
  if (env.AI_PROVIDER === "gemini" && env.GEMINI_API_KEY) return "gemini";
  if (env.AI_PROVIDER === "groq" && env.GROQ_API_KEY) return "groq";
  if (env.GEMINI_API_KEY) return "gemini";
  if (env.GROQ_API_KEY) return "groq";
  return null;
}
