import type { Metadata } from "next";
import { changePassword } from "@/app/actions/auth";
import { ActionForm, Field } from "@/components/action-form";
import { PageHeader } from "@/components/shell";

export const metadata: Metadata = { title: "Change password" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Change password" />
      <div className="panel max-w-md p-6">
        <ActionForm
          action={changePassword}
          submitLabel="Change password"
          pendingLabel="Changing…"
          className="space-y-4"
        >
          <Field label="Current password">
            <input
              name="current"
              type="password"
              autoComplete="current-password"
              required
              className="field"
            />
          </Field>
          <Field label="New password (8 characters or more)">
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="field"
            />
          </Field>
          <Field label="Repeat new password">
            <input
              name="repeat"
              type="password"
              autoComplete="new-password"
              required
              className="field"
            />
          </Field>
        </ActionForm>
      </div>
    </>
  );
}
