"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { convertLead, saveLead, setLeadStatus } from "@/app/actions/crm";
import {
  CURRENCY,
  formatDate,
  LEAD_SOURCES,
  LEAD_STATUS_LABEL,
  LEAD_STATUSES,
  personName,
  type Lead,
  type LeadStatus,
  type Person,
} from "@/lib/crm";
import { ActionForm, Field } from "./action-form";
import { DeleteButton } from "./delete-button";
import { OwnerField } from "./owner-field";
import { Sheet } from "./sheet";

const STATUS_STYLE: Record<LeadStatus, string> = {
  new: "bg-ice-strong text-brand-dark",
  contacted: "bg-amber-100 text-amber-900",
  qualified: "bg-violet-100 text-violet-900",
  converted: "bg-emerald-100 text-emerald-900",
  lost: "bg-gray-200 text-gray-700",
};

/** `people` is passed in the admin panel only, where records can be reassigned. */
export function NewLeadButton({ people, viewerId }: { people?: Person[]; viewerId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden /> Add lead
      </button>
      {open && (
        <Sheet title="Add lead" onClose={() => setOpen(false)}>
          <LeadForm people={people} ownerId={viewerId} onDone={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

export function LeadsTable({ leads, people }: { leads: Lead[]; people?: Person[] }) {
  const [editingId, setEditingId] = useState<string>();
  const [error, setError] = useState<string>();
  const editing = leads.find((lead) => lead.id === editingId);
  const names = new Map(people?.map((person) => [person.id, personName(person)]));

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="border-b border-line">
            <tr>
              <th className="th">Lead</th>
              <th className="th">Contact</th>
              <th className="th">Source</th>
              <th className="th">Status</th>
              {people && <th className="th">Owner</th>}
              <th className="th">Added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {leads.map((lead) => (
              <tr key={lead.id} className="hover:bg-page">
                <td className="td max-w-56">
                  <button
                    className="block max-w-full truncate text-left font-medium text-navy hover:text-brand hover:underline"
                    onClick={() => setEditingId(lead.id)}
                    dir="auto"
                  >
                    {lead.name}
                  </button>
                  <span className="block truncate text-left text-muted" dir="auto">
                    {lead.company}
                  </span>
                </td>
                <td className="td max-w-56">
                  <span className="block truncate">{lead.email}</span>
                  <span className="block truncate text-muted">{lead.phone}</span>
                </td>
                <td className="td text-muted">{lead.source ?? "Not set"}</td>
                <td className="td">
                  <StatusSelect lead={lead} onError={setError} />
                </td>
                {people && (
                  <td className="td" dir="auto">
                    {(lead.owner_id && names.get(lead.owner_id)) || (
                      <span className="text-muted">Unassigned</span>
                    )}
                  </td>
                )}
                <td className="td whitespace-nowrap text-muted">{formatDate(lead.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <Sheet title="Edit lead" onClose={() => setEditingId(undefined)}>
          <EditLead lead={editing} people={people} onDone={() => setEditingId(undefined)} />
        </Sheet>
      )}
    </>
  );
}

function StatusSelect({ lead, onError }: { lead: Lead; onError: (error?: string) => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      aria-label={`Status of ${lead.name}`}
      value={lead.status}
      disabled={pending}
      className={`h-8 rounded-full px-3 text-xs font-medium disabled:opacity-60 ${STATUS_STYLE[lead.status]}`}
      onChange={(event) => {
        const status = event.target.value as LeadStatus;
        startTransition(async () => {
          const result = await setLeadStatus(lead.id, status);
          onError(result.error);
        });
      }}
    >
      {LEAD_STATUSES.map((status) => (
        <option key={status} value={status}>
          {LEAD_STATUS_LABEL[status]}
        </option>
      ))}
    </select>
  );
}

function EditLead({
  lead,
  people,
  onDone,
}: {
  lead: Lead;
  people?: Person[];
  onDone: () => void;
}) {
  const [converting, setConverting] = useState(false);

  if (converting) {
    return (
      <ActionForm
        action={convertLead.bind(null, lead.id)}
        onDone={onDone}
        submitLabel="Create deal"
        pendingLabel="Creating…"
        className="space-y-4"
        footer={
          <button type="button" className="btn btn-quiet" onClick={() => setConverting(false)}>
            Back
          </button>
        }
      >
        <p className="text-sm text-muted">
          The lead is marked as converted and the deal keeps the same owner.
        </p>
        <Field label="Deal title">
          <input
            name="title"
            className="field"
            required
            maxLength={160}
            defaultValue={lead.company || lead.name}
            dir="auto"
          />
        </Field>
        <Field label={`Value (${CURRENCY})`}>
          <input name="value" type="number" min={0} step="0.01" className="field" required />
        </Field>
      </ActionForm>
    );
  }

  return (
    <div className="space-y-6">
      <LeadForm lead={lead} people={people} ownerId={lead.owner_id} onDone={onDone} />
      <div className="space-y-3 border-t border-line pt-5">
        {lead.status !== "converted" && (
          <button type="button" className="btn btn-quiet" onClick={() => setConverting(true)}>
            Convert to deal
          </button>
        )}
        <DeleteButton table="leads" id={lead.id} onDone={onDone} />
      </div>
    </div>
  );
}

function LeadForm({
  lead,
  people,
  ownerId,
  onDone,
}: {
  lead?: Lead;
  people?: Person[];
  ownerId: string | null;
  onDone: () => void;
}) {
  const sources =
    lead?.source && !LEAD_SOURCES.includes(lead.source)
      ? [lead.source, ...LEAD_SOURCES]
      : LEAD_SOURCES;

  return (
    <ActionForm
      action={saveLead.bind(null, lead?.id ?? null)}
      onDone={onDone}
      submitLabel={lead ? "Save lead" : "Add lead"}
      pendingLabel="Saving…"
      className="space-y-4"
    >
      <Field label="Name">
        <input name="name" className="field" required maxLength={160} defaultValue={lead?.name} dir="auto" />
      </Field>
      <Field label="Company">
        <input name="company" className="field" maxLength={160} defaultValue={lead?.company ?? ""} dir="auto" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <input name="email" type="email" className="field" defaultValue={lead?.email ?? ""} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" className="field" maxLength={40} defaultValue={lead?.phone ?? ""} />
        </Field>
        <Field label="Source">
          <select name="source" className="field" defaultValue={lead?.source ?? ""}>
            <option value="">Not set</option>
            {sources.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" className="field" defaultValue={lead?.status ?? "new"}>
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {LEAD_STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {people && <OwnerField people={people} defaultValue={ownerId} />}
      <Field label="Notes">
        <textarea name="notes" rows={4} className="field" maxLength={4000} defaultValue={lead?.notes ?? ""} dir="auto" />
      </Field>
    </ActionForm>
  );
}
