"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { answerRequest } from "@/lib/change-requests";

/** Yes or no to a client's request. Returns what's wrong, or null. */
export async function answerChange(id: number, yes: boolean): Promise<string | null> {
  await requireAdmin();
  if (!Number.isInteger(id)) return "That request wasn't found.";
  const result = await answerRequest(id, yes === true);
  revalidatePath("/admin");
  return result.ok ? null : result.error;
}
