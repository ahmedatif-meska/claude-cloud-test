# Meska CRM

A basic CRM for Meska: leads and deals, with a user panel and an admin panel. Built with Next.js 16, Tailwind CSS and Supabase.

| | User panel | Admin panel (`/admin`) |
|---|---|---|
| Overview | Own totals | Team totals and a breakdown by person |
| Leads | Own leads: add, edit, search, convert to a deal | Everyone's leads, with reassignment |
| Deals | Own deals on a drag-and-drop board | Everyone's deals, with reassignment |
| Users | | Add users, give or remove access, change roles |

## Run it

Needs Node.js 20.9 or later.

```bash
npm install
npm run dev
```

The Supabase URL and publishable key are already in `.env`. To use another project, put your own values in `.env.local`, which overrides it and stays out of git.

Open http://localhost:3000 and create an account. **The first account becomes the admin.** After that, admins add people in Admin panel > Users. Anyone who signs up on their own waits there until an admin gives them access.

## Deploy on Vercel

Import the repository at https://vercel.com/new and deploy. No environment variables are needed. `vercel.json` runs the server code in Dublin, next to the database. Then set the live address in Supabase as described below.

## Supabase setup

The schema is in `supabase/migrations`. To apply it to a project:

```bash
npx supabase link --project-ref <ref>
npx supabase db push
npx supabase functions deploy create-user
```

In the Supabase dashboard, under Authentication:

- **URL Configuration**: once deployed, set the Site URL to the app's address and add `https://<your-domain>/auth/callback` to the redirect URLs.
- **Emails**: Supabase's built-in email service only delivers to members of your Supabase organization. Before other people sign up, connect your own SMTP server, or turn off email confirmation.

## Access rules

The database enforces who sees what with row level security, so the rules hold for direct API calls too. The app uses only the publishable key. The `create-user` Edge Function, which adds accounts for admins, uses the secret key that Supabase provides to it. The rules are tested in `supabase/tests`:

```bash
npx supabase start
npx supabase db reset
npx supabase test db
```

## Settings

`NEXT_PUBLIC_CURRENCY` sets the currency for deal values (default `EGP`).
