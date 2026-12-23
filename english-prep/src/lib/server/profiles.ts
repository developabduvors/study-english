import "server-only";
import { z } from "zod";
import { getAdminClient } from "./supabase";

const profileSchema = z.object({
  id: z.string(),
  username: z.string(),
  telegram_username: z.string(),
  telegram_user_id: z.number().nullable(),
});

export type Profile = z.infer<typeof profileSchema>;
export type NewProfile = Omit<Profile, "telegram_user_id">;

const PROFILE_COLUMNS = "id, username, telegram_username, telegram_user_id";
const UNIQUE_VIOLATION = "23505";

type LookupColumn = "username" | "telegram_username" | "telegram_user_id";

export async function findProfile(column: LookupColumn, value: string | number): Promise<Profile | null> {
  const { data, error } = await getAdminClient().from("profiles").select(PROFILE_COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error(`profiles lookup failed: ${error.message}`);
  if (!data) return null;
  return profileSchema.parse(data);
}

export type CreateProfileResult = { ok: true } | { ok: false; conflict: boolean };

export async function createProfile(profile: NewProfile): Promise<CreateProfileResult> {
  const { error } = await getAdminClient().from("profiles").insert(profile);
  if (!error) return { ok: true };
  return { ok: false, conflict: error.code === UNIQUE_VIOLATION };
}

/** Binds a Telegram user id to a profile that has none yet. False if it was taken meanwhile. */
export async function bindTelegramUser(profileId: string, telegramUserId: number): Promise<boolean> {
  const { data, error } = await getAdminClient()
    .from("profiles")
    .update({ telegram_user_id: telegramUserId })
    .eq("id", profileId)
    .is("telegram_user_id", null)
    .select("id");
  if (error) {
    if (error.code === UNIQUE_VIOLATION) return false;
    throw new Error(`profiles bind failed: ${error.message}`);
  }
  return data.length === 1;
}
