-- Access rules. Run on a freshly reset local database: npx supabase db reset && npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.com', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', '{"role":"admin","is_active":true}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com', '{}');

select results_eq(
  $$select role::text, is_active from public.profiles order by id$$,
  $$values ('admin', true), ('user', false), ('user', false)$$,
  'only the first account is an active admin; metadata cannot grant a role');

create function pg_temp.act_as(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(text) to authenticated;

-- Pending user
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$insert into public.leads (name) values ('x')$$, '42501', null, 'pending user cannot add leads');
select is_empty($$update public.profiles set is_active = true returning id$$, 'pending user cannot activate anyone');
select results_eq($$select count(*)::int from public.profiles$$, $$values (1)$$, 'user sees only their own profile');

-- Admin approves both
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set is_active = true;
select results_eq($$select count(*)::int from public.profiles where is_active$$, $$values (3)$$, 'admin activates users');
select throws_ok($$update public.profiles set role = 'user' where id = '00000000-0000-0000-0000-00000000000a'$$,
  'P0001', null, 'the last admin cannot be demoted');
select throws_ok($$update public.profiles set is_active = false where id = '00000000-0000-0000-0000-00000000000a'$$,
  'P0001', null, 'the last admin cannot be deactivated');
select throws_ok($$update public.profiles set email = 'z@example.com'$$, '42501', null, 'email is not editable');

-- Active user B
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.leads (id, name, company) values ('10000000-0000-0000-0000-000000000001', 'Lead B', 'Acme');
select results_eq($$select owner_id::text from public.leads$$,
  $$values ('00000000-0000-0000-0000-00000000000b')$$, 'a new lead belongs to its creator');
select throws_ok($$insert into public.leads (name, owner_id) values ('x', '00000000-0000-0000-0000-00000000000c')$$,
  '42501', null, 'user cannot add a lead for someone else');
select throws_ok($$update public.leads set owner_id = '00000000-0000-0000-0000-00000000000c'$$,
  '42501', null, 'user cannot give a lead away');
select is_empty($$update public.profiles set role = 'admin' returning id$$, 'user cannot promote themselves');
select lives_ok($$select public.convert_lead('10000000-0000-0000-0000-000000000001', 'Deal B', 500)$$, 'user converts own lead');
select results_eq($$select title, company, value, owner_id::text from public.deals$$,
  $$values ('Deal B', 'Acme', 500.00, '00000000-0000-0000-0000-00000000000b')$$, 'conversion creates the deal');
select results_eq($$select status::text from public.leads$$, $$values ('converted')$$, 'conversion marks the lead');
select throws_ok($$select public.convert_lead('10000000-0000-0000-0000-000000000001', 'Again', 1)$$,
  'P0001', null, 'a lead converts once');

-- Active user C sees none of B's work
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is_empty($$select id from public.leads$$, 'other users cannot read the lead');
select is_empty($$select id from public.deals$$, 'other users cannot read the deal');
select is_empty($$select * from public.deal_totals$$, 'totals do not leak other owners');
select is_empty($$update public.deals set value = 0 returning id$$, 'other users cannot edit the deal');
select is_empty($$delete from public.leads returning id$$, 'other users cannot delete the lead');

-- Admin
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select isnt_empty($$update public.deals set owner_id = '00000000-0000-0000-0000-00000000000c' returning id$$, 'admin reassigns deals');
update public.profiles set is_active = false where id = '00000000-0000-0000-0000-00000000000c';

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is_empty($$select id from public.deals$$, 'removing access applies at once');

select set_config('role', 'anon', true);
select throws_ok($$select * from public.leads$$, '42501', null, 'signed-out visitors have no access');

select * from finish();
rollback;
