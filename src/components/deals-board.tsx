"use client";

import { Plus } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { moveDeal, saveDeal } from "@/app/actions/crm";
import {
  CURRENCY,
  DEAL_STAGE_LABEL,
  DEAL_STAGES,
  formatDate,
  formatMoney,
  personName,
  type Deal,
  type DealStage,
  type Person,
} from "@/lib/crm";
import type { StageColumn } from "@/lib/queries";
import { ActionForm, Field } from "./action-form";
import { DeleteButton } from "./delete-button";
import { OwnerField } from "./owner-field";
import { Sheet } from "./sheet";

/** `people` is passed in the admin panel only, where records can be reassigned. */
export function NewDealButton({ people, viewerId }: { people?: Person[]; viewerId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden /> Add deal
      </button>
      {open && (
        <Sheet title="Add deal" onClose={() => setOpen(false)}>
          <DealForm people={people} ownerId={viewerId} onDone={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

function moveCard(columns: StageColumn[], move: { deal: Deal; to: DealStage }): StageColumn[] {
  const { deal, to } = move;
  return columns.map((column) => {
    if (column.stage === deal.stage) {
      return {
        ...column,
        deals: column.deals.filter((d) => d.id !== deal.id),
        count: column.count - 1,
        value: column.value - deal.value,
      };
    }
    if (column.stage === to) {
      return {
        ...column,
        deals: [{ ...deal, stage: to }, ...column.deals],
        count: column.count + 1,
        value: column.value + deal.value,
      };
    }
    return column;
  });
}

export function DealsBoard({ columns, people }: { columns: StageColumn[]; people?: Person[] }) {
  const [board, applyMove] = useOptimistic(columns, moveCard);
  const [, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string>();
  const [dragged, setDragged] = useState<Deal>();
  const [over, setOver] = useState<DealStage>();
  const [error, setError] = useState<string>();

  const editing = board.flatMap((column) => column.deals).find((deal) => deal.id === editingId);
  const names = new Map(people?.map((person) => [person.id, personName(person)]));

  function move(deal: Deal, to: DealStage) {
    if (deal.stage === to) return;
    startTransition(async () => {
      applyMove({ deal, to });
      const result = await moveDeal(deal.id, to);
      setError(result.error);
    });
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {board.map((column) => (
          <section
            key={column.stage}
            aria-label={DEAL_STAGE_LABEL[column.stage]}
            data-stage={column.stage}
            className={`flex w-64 shrink-0 flex-col rounded-xl border p-3 xl:w-auto xl:min-w-0 xl:flex-1 ${
              over === column.stage ? "border-brand bg-ice" : "border-line bg-white"
            }`}
            onDragOver={(event) => {
              if (!dragged) return;
              event.preventDefault();
              setOver(column.stage);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(undefined);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dragged) move(dragged, column.stage);
              setDragged(undefined);
              setOver(undefined);
            }}
          >
            <header className="mb-3 px-1">
              <h2 className="flex justify-between text-sm font-semibold text-navy">
                {DEAL_STAGE_LABEL[column.stage]}
                <span className="font-normal text-muted">{column.count}</span>
              </h2>
              <p className="text-sm text-muted">{formatMoney(column.value)}</p>
            </header>
            <ul className="space-y-2">
              {column.deals.map((deal) => (
                <li
                  key={deal.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", deal.title);
                    event.dataTransfer.effectAllowed = "move";
                    setDragged(deal);
                  }}
                  onDragEnd={() => {
                    setDragged(undefined);
                    setOver(undefined);
                  }}
                  className="cursor-grab rounded-lg border border-line bg-page p-3 text-sm"
                >
                  <button
                    className="block w-full text-left font-medium break-words text-navy hover:text-brand hover:underline"
                    onClick={() => setEditingId(deal.id)}
                    dir="auto"
                  >
                    {deal.title}
                  </button>
                  {deal.company && deal.company !== deal.title && (
                    <p className="break-words text-muted" dir="auto">
                      {deal.company}
                    </p>
                  )}
                  <p className="mt-2 font-semibold">{formatMoney(deal.value)}</p>
                  {deal.expected_close && (
                    <p className="text-xs text-muted">Closes {formatDate(deal.expected_close)}</p>
                  )}
                  {people && (
                    <p className="text-xs text-muted" dir="auto">
                      {(deal.owner_id && names.get(deal.owner_id)) || "Unassigned"}
                    </p>
                  )}
                  <select
                    aria-label={`Stage of ${deal.title}`}
                    className="mt-2 h-8 w-full rounded-md border border-line bg-white px-2 text-xs"
                    value={deal.stage}
                    onChange={(event) => move(deal, event.target.value as DealStage)}
                  >
                    {DEAL_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {DEAL_STAGE_LABEL[stage]}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
            {column.deals.length === 0 && (
              <p className="px-1 py-6 text-center text-sm text-muted">No deals here</p>
            )}
            {column.count > column.deals.length && (
              <p className="px-1 pt-3 text-xs text-muted">
                Showing the latest {column.deals.length} of {column.count}. Search to find the rest.
              </p>
            )}
          </section>
        ))}
      </div>
      {editing && (
        <Sheet title="Edit deal" onClose={() => setEditingId(undefined)}>
          <div className="space-y-6">
            <DealForm
              deal={editing}
              people={people}
              ownerId={editing.owner_id}
              onDone={() => setEditingId(undefined)}
            />
            <div className="border-t border-line pt-5">
              <DeleteButton table="deals" id={editing.id} onDone={() => setEditingId(undefined)} />
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}

function DealForm({
  deal,
  people,
  ownerId,
  onDone,
}: {
  deal?: Deal;
  people?: Person[];
  ownerId: string | null;
  onDone: () => void;
}) {
  return (
    <ActionForm
      action={saveDeal.bind(null, deal?.id ?? null)}
      onDone={onDone}
      submitLabel={deal ? "Save deal" : "Add deal"}
      pendingLabel="Saving…"
      className="space-y-4"
    >
      <Field label="Title">
        <input name="title" className="field" required maxLength={160} defaultValue={deal?.title} dir="auto" />
      </Field>
      <Field label="Company">
        <input name="company" className="field" maxLength={160} defaultValue={deal?.company ?? ""} dir="auto" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Value (${CURRENCY})`}>
          <input name="value" type="number" min={0} step="0.01" className="field" required defaultValue={deal?.value} />
        </Field>
        <Field label="Stage">
          <select name="stage" className="field" defaultValue={deal?.stage ?? "new"}>
            {DEAL_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {DEAL_STAGE_LABEL[stage]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Expected close">
          <input name="expected_close" type="date" className="field" defaultValue={deal?.expected_close ?? ""} />
        </Field>
      </div>
      {people && <OwnerField people={people} defaultValue={ownerId} />}
      <Field label="Notes">
        <textarea name="notes" rows={4} className="field" maxLength={4000} defaultValue={deal?.notes ?? ""} dir="auto" />
      </Field>
    </ActionForm>
  );
}
