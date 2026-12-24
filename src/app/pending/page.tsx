import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Waiting for access" };

export default async function PendingPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.is_active) redirect("/");

  return (
    <AuthCard title="Waiting for access">
      <p className="mb-5 text-sm">
        An admin needs to give {viewer.email} access to the CRM. Ask them to open Users in the admin
        panel, then reload this page.
      </p>
      <form action={signOut}>
        <button className="btn btn-quiet">Sign out</button>
      </form>
    </AuthCard>
  );
}
