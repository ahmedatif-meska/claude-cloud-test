import type { Metadata } from "next";
import { AddUserButton } from "@/components/add-user";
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
      <PageHeader title="Users">
        <AddUserButton />
      </PageHeader>
      <p className="mb-4 max-w-prose text-sm text-muted">
        Add people here and send them their sign-in details. Anyone who signs up on their own has no
        access until you give it.
      </p>
      <UsersTable users={users} viewerId={viewer.id} />
    </>
  );
}
