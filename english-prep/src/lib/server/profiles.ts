import "server-only";
import { z } from "zod";
import { getAdminClient } from "./supabase";

const profileSchema = z.object({
  id: z.string(),
  username: z.string(),
  telegram_username: z.string(),
});

export type Profile = z.infer<typeof profileSchema>;

const UNIQUE_VIOLATION = "23505";

export async function findProfile(column: "username" | "telegram_username", value: string): Promise<Profile | null> {
  const { data, error } = await getAdminClient().from("profiles").select("id, username, telegram_username").eq(column, value).maybeSingle();
  if (error) throw new Error(`profiles lookup failed: ${error.message}`);
  if (!data) return null;
  return profileSchema.parse(data);
}

export type CreateProfileResult = { ok: true } | { ok: false; conflict: boolean };

export async function createProfile(profile: Profile): Promise<CreateProfileResult> {
  const { error } = await getAdminClient().from("profiles").insert(profile);
  if (!error) return { ok: true };
  return { ok: false, conflict: error.code === UNIQUE_VIOLATION };
}
