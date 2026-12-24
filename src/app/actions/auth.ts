"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/action-form";

const credentials = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const signUpFields = z.object({
  full_name: z.string().trim().min(1, "Enter your name.").max(120, "That name is too long."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for the password."),
});

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.code === "invalid_credentials") {
    return { error: "That email and password don't match an account." };
  }
  if (error?.code === "email_not_confirmed") {
    return { error: "Confirm your email first. Look for the link we sent you." };
  }
  if (error) return { error: error.message };
  redirect("/");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password, full_name } = parsed.data;

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name },
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });
  if (error?.code === "user_already_exists") {
    return { error: "An account with this email already exists. Sign in instead." };
  }
  if (error) return { error: error.message };
  if (!data.session) {
    return { ok: true, message: `We sent a confirmation link to ${email}. Open it in this browser.` };
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

const passwordFields = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    password: z.string().min(8, "Use at least 8 characters for the new password."),
    repeat: z.string(),
  })
  .refine((fields) => fields.password === fields.repeat, "The new passwords don't match.");

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireUser();
  const parsed = passwordFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: viewer.email,
    password: parsed.data.current,
  });
  if (signInError?.code === "invalid_credentials") {
    return { error: "Your current password isn't right." };
  }
  if (signInError) return { error: signInError.message };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };
  return { ok: true, message: "Password changed" };
}
