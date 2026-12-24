// Creates a CRM account on behalf of an admin.
//
// Creating accounts needs Supabase's secret key. Supabase provides that key to
// this function, so the web app and the repository never hold it.
import { createClient } from "@supabase/supabase-js";

const env = (name: string) => Deno.env.get(name) ?? "";
const defaultKey = (name: string): string | undefined =>
  env(name) ? JSON.parse(env(name)).default : undefined;

const url = env("SUPABASE_URL");
const publicKey = defaultKey("SUPABASE_PUBLISHABLE_KEYS") ?? env("SUPABASE_ANON_KEY");
const secretKey = defaultKey("SUPABASE_SECRET_KEYS") ?? env("SUPABASE_SERVICE_ROLE_KEY");
const auth = { persistSession: false, autoRefreshToken: false };

const reply = (status: number, body: Record<string, string>) => Response.json(body, { status });

// No look-alike characters, because people may type this from a message.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function temporaryPassword(length = 16): string {
  let password = "";
  while (password.length < length) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    // Skip the uneven tail so that every character is equally likely.
    if (byte < 256 - (256 % ALPHABET.length)) password += ALPHABET[byte % ALPHABET.length];
  }
  return password;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply(405, { error: "method_not_allowed" });

  // Act as the caller, so row level security applies to everything but the account itself.
  const authorization = request.headers.get("Authorization") ?? "";
  const caller = createClient(url, publicKey, {
    auth,
    global: { headers: { Authorization: authorization } },
  });
  const { data: session } = await caller.auth.getUser(authorization.replace(/^Bearer\s+/i, ""));
  if (!session.user) return reply(401, { error: "not_signed_in" });

  const { data: profile } = await caller
    .from("profiles")
    .select("role, is_active")
    .eq("id", session.user.id)
    .maybeSingle();
  if (profile?.role !== "admin" || !profile.is_active) return reply(403, { error: "not_admin" });

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const fullName = typeof body?.full_name === "string" ? body.full_name.trim() : "";
  const role = body?.role;
  if (!email || !fullName || fullName.length > 120 || !["admin", "user"].includes(role)) {
    return reply(400, { error: "invalid_input" });
  }

  const service = createClient(url, secretKey, { auth });
  const password = temporaryPassword();
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // the admin vouches for the address, so no email is sent
    user_metadata: { full_name: fullName },
  });
  if (createError) {
    if (createError.code === "email_exists") return reply(409, { error: "email_exists" });
    if (createError.code === "validation_failed" || createError.code === "email_address_invalid") {
      return reply(400, { error: "invalid_input" });
    }
    console.error("createUser failed", createError.code, createError.message);
    return reply(500, { error: "failed" });
  }

  // The sign-up trigger made an inactive profile. Give it access and its role.
  const { data: activated, error: profileError } = await caller
    .from("profiles")
    .update({ role, is_active: true })
    .eq("id", created.user.id)
    .select("id");
  if (profileError || !activated?.length) {
    console.error("activating the profile failed", profileError?.message);
    await service.auth.admin.deleteUser(created.user.id);
    return reply(500, { error: "failed" });
  }

  return reply(200, { password });
});
