import type { Metadata } from "next";
import { Overview } from "@/components/overview";
import { PageHeader } from "@/components/shell";
import { requireUser } from "@/lib/auth";
import { getDealTotals, getLeadTotals } from "@/lib/queries";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const viewer = await requireUser();
  const [leads, deals] = await Promise.all([
    getLeadTotals(viewer, "mine"),
    getDealTotals(viewer, "mine"),
  ]);
  return (
    <>
      <PageHeader title="My overview" />
      <Overview leads={leads} deals={deals} />
    </>
  );
}
