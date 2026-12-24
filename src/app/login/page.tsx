import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/app/actions/auth";
import { ActionForm, Field } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getViewer()) redirect("/");
  const { confirmed } = await searchParams;

  return (
    <AuthCard title="Sign in to Meska CRM">
      {confirmed && (
        <p className="mb-4 rounded-lg bg-ice p-3 text-sm">
          Sign in to continue. If it doesn&apos;t work, your confirmation link may have expired.
        </p>
      )}
      <ActionForm
        action={signIn}
        submitLabel="Sign in"
        pendingLabel="Signing in…"
        className="space-y-4"
      >
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required className="field" />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        </Field>
      </ActionForm>
      <p className="mt-5 text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="text-brand underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
