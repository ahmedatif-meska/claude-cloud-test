-- Meska CRM: profiles with roles, leads and deals.
-- Users work on their own records. Admins see everything and manage people.

create schema if not exists private;

create type public.user_role as enum ('admin', 'user');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'converted', 'lost');
create type public.deal_stage as enum ('new', 'proposal', 'negotiation', 'won', 'lost');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null default 'user',
  -- New accounts wait for an admin before they can use the CRM.
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  company text check (char_length(company) <= 160),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  source text check (char_length(source) <= 80),
  status public.lead_status not null default 'new',
  notes text check (char_length(notes) <= 4000),
  owner_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  company text check (char_length(company) <= 160),
  value numeric(14, 2) not null default 0 check (value >= 0),
  stage public.deal_stage not null default 'new',
  expected_close date,
  notes text check (char_length(notes) <= 4000),
  lead_id uuid references public.leads (id) on delete set null,
  owner_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index leads_owner_created_idx on public.leads (owner_id, created_at desc);
create index leads_created_idx on public.leads (created_at desc);
create index deals_owner_stage_idx on public.deals (owner_id, stage, updated_at desc);
create index deals_stage_idx on public.deals (stage, updated_at desc);
create index deals_lead_idx on public.deals (lead_id);

-- Role checks. Security definer so that policies on profiles don't recurse;
-- kept in a schema the Data API doesn't expose.
create function private.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_active
  );
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_active and role = 'admin'
  );
$$;

-- Every sign-up gets a profile. The very first account becomes the admin.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  is_first boolean;
begin
  -- Two simultaneous first sign-ups must not both become admin.
  perform pg_advisory_xact_lock(hashtext('crm_first_admin'));
  select not exists (select 1 from public.profiles) into is_first;

  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when is_first then 'admin' else 'user' end::public.user_role,
    is_first
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_user_email();

-- The CRM must never be left without an active admin.
create function private.keep_one_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'admin' and old.is_active
     and not (new.role = 'admin' and new.is_active) then
    perform pg_advisory_xact_lock(hashtext('crm_last_admin'));
    if not exists (
      select 1 from public.profiles
      where role = 'admin' and is_active and id <> old.id
    ) then
      raise exception 'At least one active admin is required' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_keep_one_admin
  before update of role, is_active on public.profiles
  for each row execute function private.keep_one_admin();

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger leads_touch before update on public.leads
  for each row execute function private.touch_updated_at();
create trigger deals_touch before update on public.deals
  for each row execute function private.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.deals enable row level security;

create policy "Read own profile, admins read all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "Admins manage profiles" on public.profiles
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Owners and admins read leads" on public.leads
  for select to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins add leads" on public.leads
  for insert to authenticated
  with check ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins edit leads" on public.leads
  for update to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())))
  with check ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins delete leads" on public.leads
  for delete to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));

create policy "Owners and admins read deals" on public.deals
  for select to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins add deals" on public.deals
  for insert to authenticated
  with check ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins edit deals" on public.deals
  for update to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())))
  with check ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));
create policy "Owners and admins delete deals" on public.deals
  for delete to authenticated
  using ((select private.is_admin())
    or (owner_id = (select auth.uid()) and (select private.is_active_user())));

-- Totals per owner. security_invoker keeps the caller's row access in force.
create view public.lead_totals with (security_invoker = true) as
  select owner_id, status, count(*)::int as count
  from public.leads group by owner_id, status;

create view public.deal_totals with (security_invoker = true) as
  select owner_id, stage, count(*)::int as count, sum(value) as value
  from public.deals group by owner_id, stage;

-- Turns a lead into a deal in one step, with the same owner.
create function public.convert_lead(p_lead_id uuid, p_title text, p_value numeric)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  l public.leads;
  new_id uuid;
begin
  select * into l from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead not found' using errcode = 'P0002';
  end if;
  if l.status = 'converted' then
    raise exception 'This lead is already converted' using errcode = 'P0001';
  end if;

  insert into public.deals (title, company, value, lead_id, owner_id)
  values (p_title, l.company, p_value, l.id, l.owner_id)
  returning id into new_id;

  update public.leads set status = 'converted' where id = l.id;
  return new_id;
end;
$$;

-- Explicit privileges: signed-in users only, and only the columns that may change.
revoke all on public.profiles, public.leads, public.deals,
  public.lead_totals, public.deal_totals from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, role, is_active) on public.profiles to authenticated;
grant select, insert, update, delete on public.leads, public.deals to authenticated;
grant select on public.lead_totals, public.deal_totals to authenticated;

revoke execute on function public.convert_lead(uuid, text, numeric) from public, anon;
grant execute on function public.convert_lead(uuid, text, numeric) to authenticated;

grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.is_active_user(), private.is_admin() to authenticated;
