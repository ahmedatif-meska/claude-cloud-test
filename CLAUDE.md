@AGENTS.md

# Meska CRM

A basic CRM for the Meska team: leads and deals, with a user panel and an admin panel.
Next.js 16 (App Router, TypeScript), Tailwind CSS 4, and Supabase for sign-in and data.

Live at https://meska-crm.vercel.app.

## Commands

- `npm run dev`: run the app. It uses the **live** Supabase project from `.env` unless `.env.local` overrides it.
- `npx tsc --noEmit`, `npx eslint`, `npx next build`: checks to pass before every pull request.
- `npx supabase start`, then `npx supabase db reset` and `npx supabase test db`: the access tests, on a local database. Never test with made-up data on the live project.

## Rules of the product

- **Users** see and edit only leads and deals they own. **Admins** see everything, reassign records and manage users.
- The first account became the admin. Any later sign-up has no access (`is_active = false`) until an admin gives it.
- There is always at least one active admin. A database trigger enforces this.
- An admin's own "My CRM" panel shows only their own records. The admin panel (`/admin`) shows everyone's.
- Converting a lead creates a deal with the same owner and marks the lead as converted, in one database function (`convert_lead`).

## Where things are

- `src/app/(user)`: user panel. `src/app/admin`: admin panel. Both reuse the same components, which take `scope` as `"mine"` or `"all"`.
- `src/app/actions`: every write, as server actions. `src/lib/queries.ts`: every read.
- `src/lib/auth.ts`: `requireUser()` and `requireAdmin()`. Call one in every page and server action.
- `src/lib/crm.ts`: statuses, stages, labels, currency and date formatting.
- `src/proxy.ts`: refreshes the session and sends signed-out visitors to `/login`. It doesn't check roles.
- `supabase/migrations`: the schema. `supabase/tests`: the access tests.

## Database

- Row level security is the real access control. Checks in the app are for a good experience, not for safety.
- Change the schema only with a new file in `supabase/migrations`. Never edit one that has been applied.
- A new table needs row level security, policies, and explicit grants to `authenticated` only. Add tests for who can and can't reach it.
- After a schema change, run `npx supabase gen types typescript --local > src/lib/database.types.ts`.
- Merging does **not** apply migrations. Apply them to the live project first, in a way the running version still works with.

## Secrets

This repository is public. `.env` is committed on purpose and holds only the project URL and the publishable key. Never commit a secret or service role key, and never use one in the app. Work that needs it belongs in a Supabase Edge Function, where Supabase provides the key.

## Going live

Every change goes through a pull request. Vercel builds a preview for each one, and **merging to `main` deploys to the live site**. Previews use the live database. Server code runs in Dublin (`vercel.json`), next to the database.

## Design and wording

- Meska brand: Poppins, navy `#0B1E3A`, blue `#2563EB`. The colors are theme tokens in `src/app/globals.css`; use those instead of new hex values.
- The admin sidebar is navy and the user sidebar is white, so people can tell which panel they are in.
- Names and companies can be in Arabic. Put `dir="auto"` on anything that shows or edits them.
- Write short, plain interface text. Errors say what to do next.
- Forms use `ActionForm`, which keeps what was typed when the server rejects it.
