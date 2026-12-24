import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/crm";

/** The signed-in person's profile, or null. Runs once per request. */
export const getViewer = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", auth.claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return data;
});

export async function requireUser(): Promise<Profile> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!viewer.is_active) redirect("/pending");
  return viewer;
}

export async function requireAdmin(): Promise<Profile> {
  const viewer = await requireUser();
  if (viewer.role !== "admin") redirect("/dashboard");
  return viewer;
}
