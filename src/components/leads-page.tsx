import Link from "next/link";
import { requireAdmin, requireUser } from "@/lib/auth";
import { LEAD_STATUS_LABEL, LEAD_STATUSES, type Scope } from "@/lib/crm";
import { getLeads, getPeople, LEADS_PER_PAGE } from "@/lib/queries";
import { LeadsTable, NewLeadButton } from "./leads-table";
import { SearchBox } from "./search-box";
import { PageHeader } from "./shell";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const param = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

export async function LeadsPage({
  scope,
  searchParams,
}: {
  scope: Scope;
  searchParams: SearchParams;
}) {
  const viewer = await (scope === "all" ? requireAdmin() : requireUser());
  const params = await searchParams;
  const q = param(params.q);
  const status = LEAD_STATUSES.find((s) => s === param(params.status));
  const page = Math.min(Math.max(1, Number.parseInt(param(params.page), 10) || 1), 100_000);

  const [{ leads, total }, people] = await Promise.all([
    getLeads(viewer, scope, { q, status, page }),
    scope === "all" ? getPeople() : undefined,
  ]);

  const base = scope === "all" ? "/admin/leads" : "/leads";
  const href = (next: { status?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (next.status) query.set("status", next.status);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    return query.size ? `${base}?${query}` : base;
  };
  const pages = Math.ceil(total / LEADS_PER_PAGE);
  const filtered = Boolean(q || status || page > 1);

  return (
    <>
      <PageHeader title={scope === "all" ? "All leads" : "My leads"}>
        <NewLeadButton people={people} viewerId={viewer.id} />
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox q={q} placeholder="Search leads" hidden={{ status }} />
        <nav aria-label="Filter by status" className="flex flex-wrap gap-1 text-sm">
          {[undefined, ...LEAD_STATUSES].map((option) => (
            <Link
              key={option ?? "all"}
              href={href({ status: option })}
              aria-current={option === status ? "true" : undefined}
              className={`rounded-lg px-3 py-2 ${
                option === status ? "bg-navy text-white" : "text-muted hover:bg-ice-strong"
              }`}
            >
              {option ? LEAD_STATUS_LABEL[option] : "All"}
            </Link>
          ))}
        </nav>
      </div>
      {leads.length > 0 ? (
        <LeadsTable leads={leads} people={people} />
      ) : (
        <div className="panel px-6 py-14 text-center">
          <p className="font-medium text-navy">
            {filtered ? "No leads match this view" : "No leads yet"}
          </p>
          <p className="mt-1 text-sm text-muted">
            {filtered ? (
              <Link href={base} className="text-brand underline">
                Show all leads
              </Link>
            ) : (
              "Add your first lead to start tracking it here."
            )}
          </p>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">
            Page {page} of {pages}, {total} leads
          </span>
          <span className="flex gap-2">
            {page > 1 && (
              <Link className="btn btn-quiet" href={href({ status, page: page - 1 })}>
                Previous
              </Link>
            )}
            {page < pages && (
              <Link className="btn btn-quiet" href={href({ status, page: page + 1 })}>
                Next
              </Link>
            )}
          </span>
        </nav>
      )}
    </>
  );
}
