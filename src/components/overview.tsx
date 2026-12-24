import {
  DEAL_STAGE_LABEL,
  DEAL_STAGES,
  formatMoney,
  LEAD_STATUS_LABEL,
  LEAD_STATUSES,
  OPEN_STAGES,
  personName,
  type Person,
} from "@/lib/crm";
import type { DealTotal, LeadTotal } from "@/lib/queries";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function summarize(leads: LeadTotal[], deals: DealTotal[]) {
  const open = deals.filter((d) => OPEN_STAGES.includes(d.stage));
  const won = deals.filter((d) => d.stage === "won");
  const wonCount = sum(won.map((d) => d.count));
  const closedCount = wonCount + sum(deals.filter((d) => d.stage === "lost").map((d) => d.count));
  return {
    leads: sum(leads.map((l) => l.count)),
    openLeads: sum(
      leads.filter((l) => l.status !== "converted" && l.status !== "lost").map((l) => l.count),
    ),
    openCount: sum(open.map((d) => d.count)),
    openValue: sum(open.map((d) => d.value)),
    wonCount,
    wonValue: sum(won.map((d) => d.value)),
    winRate: closedCount ? `${Math.round((wonCount / closedCount) * 100)}%` : "No closed deals",
  };
}

export function Overview({ leads, deals }: { leads: LeadTotal[]; deals: DealTotal[] }) {
  const s = summarize(leads, deals);
  const tiles = [
    { label: "Open pipeline", value: formatMoney(s.openValue), note: plural(s.openCount, "deal") },
    { label: "Won", value: formatMoney(s.wonValue), note: plural(s.wonCount, "deal") },
    { label: "Win rate", value: s.winRate, note: "Won out of all closed deals" },
    { label: "Open leads", value: String(s.openLeads), note: `${s.leads} in total` },
  ];

  return (
    <div className="space-y-6">
      <dl className="panel grid divide-line max-lg:divide-y sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
        {tiles.map((tile) => (
          <div key={tile.label} className="p-5">
            <dt className="text-sm text-muted">{tile.label}</dt>
            <dd className="mt-1 text-xl font-semibold text-navy">{tile.value}</dd>
            <dd className="text-sm text-muted">{tile.note}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2">
        <BarTable
          title="Deal value by stage"
          rows={DEAL_STAGES.map((stage) => {
            const rows = deals.filter((d) => d.stage === stage);
            const value = sum(rows.map((d) => d.value));
            return {
              label: DEAL_STAGE_LABEL[stage],
              amount: value,
              text: formatMoney(value),
              note: plural(sum(rows.map((d) => d.count)), "deal"),
            };
          })}
        />
        <BarTable
          title="Leads by status"
          rows={LEAD_STATUSES.map((status) => {
            const count = sum(leads.filter((l) => l.status === status).map((l) => l.count));
            return { label: LEAD_STATUS_LABEL[status], amount: count, text: String(count) };
          })}
        />
      </div>
    </div>
  );
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** One measure, one color, and every bar carries its number as text. */
function BarTable({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; amount: number; text: string; note?: string }[];
}) {
  const max = Math.max(...rows.map((row) => row.amount), 1);
  return (
    <section className="panel p-5">
      <table className="w-full text-sm">
        <caption className="mb-3 text-left font-semibold text-navy">{title}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="w-24 py-2 text-left font-normal">
                {row.label}
              </th>
              <td className="py-2 pr-4">
                <div
                  aria-hidden
                  className="h-3 rounded-r bg-brand"
                  style={{ width: `${(row.amount / max) * 100}%` }}
                />
              </td>
              <td className="w-px py-2 text-right whitespace-nowrap">
                <span className="font-medium">{row.text}</span>
                {row.note && <span className="block text-xs text-muted">{row.note}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function TeamTable({
  people,
  leads,
  deals,
}: {
  people: Person[];
  leads: LeadTotal[];
  deals: DealTotal[];
}) {
  const rows = [
    ...people.map((person) => ({ id: person.id as string | null, name: personName(person) })),
    { id: null, name: "Unassigned" },
  ]
    .map((row) => ({
      ...row,
      ...summarize(
        leads.filter((l) => l.owner_id === row.id),
        deals.filter((d) => d.owner_id === row.id),
      ),
    }))
    .filter((row) => row.id !== null || row.leads + row.openCount + row.wonCount > 0)
    .sort((a, b) => b.wonValue - a.wonValue || b.openValue - a.openValue);

  return (
    <section className="panel mt-6 overflow-x-auto">
      <table className="w-full min-w-[36rem] text-sm">
        <caption className="px-4 pt-5 text-left font-semibold text-navy">Team</caption>
        <thead className="border-b border-line">
          <tr>
            <th className="th">Owner</th>
            <th className="th text-right">Open leads</th>
            <th className="th text-right">Open pipeline</th>
            <th className="th text-right">Won</th>
            <th className="th text-right">Win rate</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.id ?? "none"}>
              <td className="td font-medium" dir="auto">
                {row.name}
              </td>
              <td className="td text-right tabular-nums">{row.openLeads}</td>
              <td className="td text-right tabular-nums">{formatMoney(row.openValue)}</td>
              <td className="td text-right tabular-nums">{formatMoney(row.wonValue)}</td>
              <td className="td text-right tabular-nums">{row.winRate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
