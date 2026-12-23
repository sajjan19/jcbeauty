import { revalidatePath } from "next/cache";
import { isCron } from "@/lib/cron";

/** Refreshes every page. Called once when the server starts. */
export async function POST(request: Request) {
  if (!isCron(request)) return new Response("Forbidden", { status: 403 });
  revalidatePath("/", "layout");
  return new Response(null, { status: 204 });
}
