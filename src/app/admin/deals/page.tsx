import type { Metadata } from "next";
import { DealsPage } from "@/components/deals-page";

export const metadata: Metadata = { title: "All deals" };

export default function Page({ searchParams }: PageProps<"/admin/deals">) {
  return <DealsPage scope="all" searchParams={searchParams} />;
}
