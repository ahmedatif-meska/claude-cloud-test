import type { Metadata } from "next";
import { DealsPage } from "@/components/deals-page";

export const metadata: Metadata = { title: "My deals" };

export default function Page({ searchParams }: PageProps<"/deals">) {
  return <DealsPage scope="mine" searchParams={searchParams} />;
}
