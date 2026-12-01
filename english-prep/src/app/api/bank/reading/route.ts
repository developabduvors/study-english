import { generatedPassageSchema } from "@/lib/ai/schemas";
import { listDiskBank } from "@/lib/server/disk-bank";

const MAX_PASSAGES = 200;

/** Every reading passage saved in the local disk bank, newest first. */
export async function GET(): Promise<Response> {
  const items = await listDiskBank("reading");
  const passages = items.flatMap((item) => {
    const parsed = generatedPassageSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  return Response.json({ items: passages.slice(0, MAX_PASSAGES) });
}
