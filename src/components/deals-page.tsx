import { requireAdmin, requireUser } from "@/lib/auth";
import type { Scope } from "@/lib/crm";
import { getDealBoard, getPeople } from "@/lib/queries";
import { DealsBoard, NewDealButton } from "./deals-board";
import { param } from "./leads-page";
import { SearchBox } from "./search-box";
import { PageHeader } from "./shell";

export async function DealsPage({
  scope,
  searchParams,
}: {
  scope: Scope;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await (scope === "all" ? requireAdmin() : requireUser());
  const q = param((await searchParams).q);
  const [columns, people] = await Promise.all([
    getDealBoard(viewer, scope, q),
    scope === "all" ? getPeople() : undefined,
  ]);

  return (
    <>
      <PageHeader title={scope === "all" ? "All deals" : "My deals"}>
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox q={q} placeholder="Search deals" />
          <NewDealButton people={people} viewerId={viewer.id} />
        </div>
      </PageHeader>
      <DealsBoard columns={columns} people={people} />
    </>
  );
}
