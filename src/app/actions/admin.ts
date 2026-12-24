"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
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

const newUserFields = z.object({
  full_name: z.string().trim().min(1, "Enter a name.").max(120, "That name is too long."),
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  role: z.enum(["admin", "user"]),
});

export type CreatedUser = { name: string; email: string; password: string };

const CREATE_ERRORS: Record<string, string> = {
  email_exists:
    "This email already has an account. If it shows No access in the list, press Give access.",
  invalid_input: "Supabase didn't accept that email address. Check it and try again.",
  not_admin: "Only an active admin can add users.",
};

/** Creates an account that can sign in right away. The password is only ever returned here. */
export async function createUser(
  _: FormState,
  form: FormData,
): Promise<FormState & { created?: CreatedUser }> {
  await requireAdmin();
  const parsed = newUserFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke<{ password: string }>("create-user", {
    body: parsed.data,
  });
  if (error || !data) {
    const reason =
      error instanceof FunctionsHttpError
        ? (await error.context.json().catch(() => null))?.error
        : undefined;
    return { error: CREATE_ERRORS[reason] ?? "The account wasn't created. Try again in a minute." };
  }
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    created: { name: parsed.data.full_name, email: parsed.data.email, password: data.password },
  };
}
