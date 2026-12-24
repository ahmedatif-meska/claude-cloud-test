import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/app/actions/auth";
import { ActionForm, Field } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage() {
  if (await getViewer()) redirect("/");

  return (
    <AuthCard title="Create your account">
      <ActionForm
        action={signUp}
        submitLabel="Create account"
        pendingLabel="Creating…"
        className="space-y-4"
      >
        <Field label="Full name">
          <input
            name="full_name"
            autoComplete="name"
            required
            maxLength={120}
            className="field"
            dir="auto"
          />
        </Field>
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required className="field" />
        </Field>
        <Field label="Password (8 characters or more)">
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="field"
          />
        </Field>
      </ActionForm>
      <p className="mt-5 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-brand underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
