import type { Metadata } from "next";
import { PageHeader } from "@/components/shell";
import { UsersTable } from "@/components/users-table";
import { requireAdmin } from "@/lib/auth";
import { getProfiles } from "@/lib/queries";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const viewer = await requireAdmin();
  const users = await getProfiles();
  return (
    <>
      <PageHeader title="Users" />
      <p className="mb-4 max-w-prose text-sm text-muted">
        People create their own account on the sign-up page. They can use the CRM once you give them
        access here.
      </p>
      <UsersTable users={users} viewerId={viewer.id} />
    </>
  );
}
