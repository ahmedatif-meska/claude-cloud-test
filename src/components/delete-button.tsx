"use client";

import { useState, useTransition } from "react";
import { deleteRecord } from "@/app/actions/crm";

export function DeleteButton({
  table,
  id,
  onDone,
}: {
  table: "leads" | "deals";
  id: string;
  onDone: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const noun = table === "leads" ? "lead" : "deal";

  if (!asking) {
    return (
      <button type="button" className="btn btn-danger" onClick={() => setAsking(true)}>
        Delete {noun}
      </button>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm">This deletes the {noun} for everyone and can&apos;t be undone.</p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          className="btn btn-danger"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteRecord(table, id);
              if (result.ok) onDone();
              else setError(result.error);
            })
          }
        >
          {pending ? "Deleting…" : `Yes, delete ${noun}`}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>
          Keep it
        </button>
      </div>
    </div>
  );
}
