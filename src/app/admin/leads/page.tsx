import type { Metadata } from "next";
import { LeadsPage } from "@/components/leads-page";

export const metadata: Metadata = { title: "All leads" };

export default function Page({ searchParams }: PageProps<"/admin/leads">) {
  return <LeadsPage scope="all" searchParams={searchParams} />;
}
