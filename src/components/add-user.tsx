"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { createUser, type CreatedUser } from "@/app/actions/admin";
import { ActionForm, Field, type FormState } from "./action-form";
import { Sheet } from "./sheet";

export function AddUserButton() {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<CreatedUser>();

  function close() {
    setOpen(false);
    setCreated(undefined);
  }

  async function submit(state: FormState, form: FormData) {
    const result = await createUser(state, form);
    if (result.created) setCreated(result.created);
    return result;
  }

  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden /> Add user
      </button>
      {open && (
        <Sheet title={created ? "User added" : "Add user"} onClose={close}>
          {created ? (
            <SignInDetails user={created} onDone={close} />
          ) : (
            <ActionForm
              action={submit}
              submitLabel="Add user"
              pendingLabel="Adding…"
              className="space-y-4"
            >
              <Field label="Full name">
                <input name="full_name" className="field" required maxLength={120} dir="auto" />
              </Field>
              <Field label="Email">
                <input name="email" type="email" className="field" required autoComplete="off" />
              </Field>
              <Field label="Role">
                <select name="role" className="field" defaultValue="user">
                  <option value="user">User: sees only their own leads and deals</option>
                  <option value="admin">Admin: sees everything and manages users</option>
                </select>
              </Field>
            </ActionForm>
          )}
        </Sheet>
      )}
    </>
  );
}

function SignInDetails({ user, onDone }: { user: CreatedUser; onDone: () => void }) {
  const [copied, setCopied] = useState<boolean>();
  const link = `${window.location.origin}/login`;
  const details = `Meska CRM: ${link}\nEmail: ${user.email}\nPassword: ${user.password}`;

  return (
    <div className="space-y-5 text-sm">
      <p>
        <span dir="auto">{user.name}</span> can sign in now. Send them these details yourself,
        because the CRM doesn&apos;t email them.
      </p>
      <dl className="space-y-3 rounded-lg bg-ice p-4">
        <Detail label="Sign-in page" value={link} />
        <Detail label="Email" value={user.email} />
        <Detail label="Temporary password" value={user.password} />
      </dl>
      <p className="text-muted">
        The password is shown only once. Ask them to change it after they sign in.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            navigator.clipboard.writeText(details).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? "Copied" : "Copy details"}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onDone}>
          Done
        </button>
      </div>
      {copied === false && (
        <p role="alert" className="text-red-700">
          Copying didn&apos;t work. Select the details above and copy them.
        </p>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium break-all select-all">{value}</dd>
    </div>
  );
}
