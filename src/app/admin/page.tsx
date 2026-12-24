import type { Metadata } from "next";
import { Overview, TeamTable } from "@/components/overview";
import { PageHeader } from "@/components/shell";
import { requireAdmin } from "@/lib/auth";
import { getDealTotals, getLeadTotals, getPeople } from "@/lib/queries";

export const metadata: Metadata = { title: "Team overview" };

export default async function AdminPage() {
  const viewer = await requireAdmin();
  const [leads, deals, people] = await Promise.all([
    getLeadTotals(viewer, "all"),
    getDealTotals(viewer, "all"),
    getPeople(),
  ]);
  return (
    <>
      <PageHeader title="Team overview" />
      <Overview leads={leads} deals={deals} />
      <TeamTable people={people} leads={leads} deals={deals} />
    </>
  );
}
