"use client";

import { startTransition, useActionState, type ReactNode } from "react";

export type FormState = { ok?: boolean; error?: string; message?: string };
export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/** A form that keeps what was typed when the server rejects it. */
export function ActionForm({
  action,
  onDone,
  submitLabel,
  pendingLabel,
  className = "",
  footer,
  children,
}: {
  action: FormAction;
  onDone?: () => void;
  submitLabel: string;
  pendingLabel: string;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await action(previous, form);
    if (next?.ok) onDone?.();
    return next ?? {};
  }, {});

  return (
    <form
      className={className}
      // Submitting this way avoids React's automatic reset of the fields.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => submit(form));
      }}
    >
      {children}
      <p aria-live="polite" className="text-sm empty:hidden">
        {state.error && <span className="text-red-700">{state.error}</span>}
        {state.ok && <span className="text-emerald-700">{state.message}</span>}
      </p>
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
        {footer}
      </div>
    </form>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
