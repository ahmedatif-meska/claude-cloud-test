import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Landing point for the link in the sign-up confirmation email.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let signedIn = false;
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    signedIn = !error;
  }
  // redirect() sends a relative URL, so the visitor stays on the host that holds the cookie.
  redirect(signedIn ? "/" : "/login?confirmed=1");
}
