import { authFailure, createSessionClient } from "@/lib/server/supabase";

export async function POST(): Promise<Response> {
  try {
    const supabase = await createSessionClient();
    // "local": sign out this browser only, other devices stay signed in.
    await supabase.auth.signOut({ scope: "local" });
    return Response.json({ ok: true });
  } catch (error) {
    return authFailure(error);
  }
}
