"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/action-form";

const changes = z.union([
  z.strictObject({ role: z.enum(["admin", "user"]) }),
  z.strictObject({ is_active: z.boolean() }),
]);

export async function updateUser(
  userId: string,
  change: z.infer<typeof changes>,
): Promise<FormState> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update(changes.parse(change))
    .eq("id", z.uuid().parse(userId))
    .select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: "This user no longer exists." };
  revalidatePath("/", "layout");
  return { ok: true, message: "User updated" };
}
