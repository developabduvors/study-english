import { z } from "zod";
import { jsonError } from "@/lib/server/http";
import { authFailure, createSessionClient } from "@/lib/server/supabase";

const claimsSchema = z.object({ app_metadata: z.object({ username: z.string() }) });

/** Who is signed in, read from the verified JWT claims (no database call). */
export async function GET(): Promise<Response> {
  try {
    const supabase = await createSessionClient();
    const { data } = await supabase.auth.getClaims();
    const claims = claimsSchema.safeParse(data?.claims);
    if (!claims.success) return jsonError(401, "Avval tizimga kiring");
    return Response.json({ username: claims.data.app_metadata.username });
  } catch (error) {
    return authFailure(error);
  }
}
