import type { Metadata } from "next";
import { LeadsPage } from "@/components/leads-page";

export const metadata: Metadata = { title: "My leads" };

export default function Page({ searchParams }: PageProps<"/leads">) {
  return <LeadsPage scope="mine" searchParams={searchParams} />;
}
