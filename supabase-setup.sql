-- Student Career Hub: complete Supabase setup. Paste ALL of this into Supabase > SQL Editor > Run.
-- Safe to run again. Everything is prefixed hub_ so it cannot clash with other apps in the same project.

create table if not exists hub_profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  name text not null default 'User',
  role text not null default 'student' check (role in ('student','employer','admin')),
  degree text, loc text,
  skills text[] not null default '{}',
  company text,
  website text check (website is null or website ~* '^https?://'),
  about text check (about is null or char_length(about) <= 600),
  resume_path text,
  verified text not null default 'pending' check (verified in ('pending','verified','rejected')),
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create table if not exists hub_opportunities (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references hub_profiles(id) on delete cascade,
  company text,
  title text not null check (char_length(title) between 1 and 100),
  type text not null check (type in ('Internship','Job')),
  skills text[] not null default '{}',
  qual text, loc text,
  mode text check (mode in ('Remote','Hybrid','On-site')),
  stipend text, duration text,
  deadline date not null, description text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create table if not exists hub_applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references hub_profiles(id) on delete cascade,
  opportunity_id uuid not null references hub_opportunities(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied','shortlisted','rejected','selected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id));

create table if not exists hub_saved (
  student_id uuid not null references hub_profiles(id) on delete cascade,
  opportunity_id uuid not null references hub_opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, opportunity_id));

create table if not exists hub_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references hub_profiles(id) on delete set null,
  opportunity_id uuid not null references hub_opportunities(id) on delete cascade,
  reason text not null check (char_length(reason) <= 300),
  done boolean not null default false,
  created_at timestamptz not null default now());

create index if not exists hub_opp_skills on hub_opportunities using gin (skills);
create index if not exists hub_opp_status on hub_opportunities (status, deadline);
create index if not exists hub_opp_employer on hub_opportunities (employer_id);
create index if not exists hub_app_opp on hub_applications (opportunity_id);
create index if not exists hub_saved_opp on hub_saved (opportunity_id);
create index if not exists hub_rep_opp on hub_reports (opportunity_id);

-- Current user's role (null when suspended or no profile). SECURITY DEFINER avoids policy recursion.
create or replace function hub_role() returns text language sql stable security definer set search_path = public as
$$ select role from hub_profiles where id = auth.uid() and not suspended $$;
create or replace function hub_is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(hub_role() = 'admin', false) $$;

create or replace function hub_touch() returns trigger language plpgsql as
$$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists hub_touch_profiles on hub_profiles;
create trigger hub_touch_profiles before update on hub_profiles for each row execute function hub_touch();
drop trigger if exists hub_touch_opps on hub_opportunities;
create trigger hub_touch_opps before update on hub_opportunities for each row execute function hub_touch();
drop trigger if exists hub_touch_apps on hub_applications;
create trigger hub_touch_apps before update on hub_applications for each row execute function hub_touch();

-- New auth user -> profile. Signup can only ever choose student or employer. Admin is granted only by SQL.
create or replace function hub_on_signup() returns trigger language plpgsql security definer set search_path = public as $$
declare r text := case when new.raw_user_meta_data->>'role' = 'employer' then 'employer' else 'student' end;
begin
  insert into hub_profiles (id, email, name, role, company)
  values (new.id, new.email, left(coalesce(nullif(new.raw_user_meta_data->>'name',''), new.email), 80), r,
          case when r = 'employer' then left(new.raw_user_meta_data->>'company', 100) end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists hub_on_signup on auth.users;
create trigger hub_on_signup after insert on auth.users for each row execute function hub_on_signup();
insert into hub_profiles (id, email, name)
  select id, email, left(coalesce(nullif(raw_user_meta_data->>'name',''), email), 80) from auth.users
  on conflict (id) do nothing;

-- Users cannot promote, verify or un-suspend themselves. (The SQL Editor has no auth.uid(), so your own admin SQL still works.)
create or replace function hub_guard_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not hub_is_admin() then
    new.role := old.role; new.verified := old.verified; new.suspended := old.suspended;
    new.email := old.email; new.company := old.company;
  end if;
  return new;
end $$;
drop trigger if exists hub_guard_profile on hub_profiles;
create trigger hub_guard_profile before update on hub_profiles for each row execute function hub_guard_profile();

-- Listings: owner and company are forced server-side; employer inserts are always 'pending'.
create or replace function hub_opp_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.employer_id := auth.uid(); end if;
    select company into new.company from hub_profiles where id = new.employer_id;
    if auth.uid() is not null and not hub_is_admin() then new.status := 'pending'; end if;
  elsif auth.uid() is not null and not hub_is_admin() then
    new.employer_id := old.employer_id; new.company := old.company;
  end if;
  return new;
end $$;
drop trigger if exists hub_opp_guard on hub_opportunities;
create trigger hub_opp_guard before insert or update on hub_opportunities for each row execute function hub_opp_guard();

-- Public employer list: company, verification, website, about. No emails.
drop view if exists hub_employers;
create view hub_employers as
  select id, company, verified, website, about from hub_profiles where role = 'employer' and not suspended;
grant select on hub_employers to anon, authenticated;

alter table hub_profiles enable row level security;
alter table hub_opportunities enable row level security;
alter table hub_applications enable row level security;
alter table hub_saved enable row level security;
alter table hub_reports enable row level security;

drop policy if exists p_sel on hub_profiles;
drop policy if exists p_upd on hub_profiles;
drop policy if exists p_adm on hub_profiles;
create policy p_sel on hub_profiles for select using (
  id = auth.uid() or hub_is_admin() or exists (
    select 1 from hub_applications a join hub_opportunities o on o.id = a.opportunity_id
    where a.student_id = hub_profiles.id and o.employer_id = auth.uid()));
create policy p_upd on hub_profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy p_adm on hub_profiles for update using (hub_is_admin()) with check (hub_is_admin());

drop policy if exists o_sel on hub_opportunities;
drop policy if exists o_ins on hub_opportunities;
drop policy if exists o_upd on hub_opportunities;
drop policy if exists o_del on hub_opportunities;
drop policy if exists o_adm on hub_opportunities;
create policy o_sel on hub_opportunities for select using (
  (status = 'approved' and deadline >= current_date) or employer_id = auth.uid() or hub_is_admin());
create policy o_ins on hub_opportunities for insert with check (employer_id = auth.uid() and hub_role() = 'employer');
create policy o_upd on hub_opportunities for update
  using (employer_id = auth.uid() and hub_role() = 'employer')
  with check (employer_id = auth.uid() and status in ('pending','closed'));
create policy o_del on hub_opportunities for delete using (employer_id = auth.uid() and hub_role() = 'employer');
create policy o_adm on hub_opportunities for all using (hub_is_admin()) with check (hub_is_admin());

drop policy if exists a_sel on hub_applications;
drop policy if exists a_ins on hub_applications;
drop policy if exists a_upd on hub_applications;
create policy a_sel on hub_applications for select using (
  student_id = auth.uid() or hub_is_admin()
  or exists (select 1 from hub_opportunities o where o.id = opportunity_id and o.employer_id = auth.uid()));
create policy a_ins on hub_applications for insert with check (
  student_id = auth.uid() and status = 'applied' and hub_role() = 'student'
  and exists (select 1 from hub_opportunities o where o.id = opportunity_id and o.status = 'approved' and o.deadline >= current_date));
create policy a_upd on hub_applications for update
  using (exists (select 1 from hub_opportunities o where o.id = opportunity_id and o.employer_id = auth.uid()))
  with check (status in ('shortlisted','rejected','selected'));
revoke update on hub_applications from anon, authenticated;
grant update (status) on hub_applications to authenticated;

drop policy if exists s_all on hub_saved;
create policy s_all on hub_saved for all using (student_id = auth.uid()) with check (student_id = auth.uid());
drop policy if exists r_ins on hub_reports;
drop policy if exists r_adm on hub_reports;
create policy r_ins on hub_reports for insert with check (student_id = auth.uid() and hub_role() = 'student');
create policy r_adm on hub_reports for all using (hub_is_admin()) with check (hub_is_admin());

-- Private resume storage: PDF only, 2 MB max, one folder per student (folder name = the student's user id).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hub-resumes', 'hub-resumes', false, 2097152, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['application/pdf'];

drop policy if exists hub_resume_ins on storage.objects;
drop policy if exists hub_resume_upd on storage.objects;
drop policy if exists hub_resume_del on storage.objects;
drop policy if exists hub_resume_sel on storage.objects;
create policy hub_resume_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'hub-resumes' and (storage.foldername(name))[1] = auth.uid()::text and hub_role() = 'student');
create policy hub_resume_upd on storage.objects for update to authenticated
  using (bucket_id = 'hub-resumes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'hub-resumes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy hub_resume_del on storage.objects for delete to authenticated
  using (bucket_id = 'hub-resumes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy hub_resume_sel on storage.objects for select to authenticated using (
  bucket_id = 'hub-resumes' and (
    (storage.foldername(name))[1] = auth.uid()::text or hub_is_admin()
    or exists (select 1 from hub_applications a join hub_opportunities o on o.id = a.opportunity_id
               where a.student_id::text = (storage.foldername(name))[1] and o.employer_id = auth.uid())));

-- Make the API see the new tables immediately (fixes "could not find the table ... in the schema cache").
notify pgrst, 'reload schema';

-- AFTER you register your own account on the website, run this ONE line with your email to become admin:
-- update hub_profiles set role = 'admin', verified = 'verified' where email = 'YOUR_EMAIL_HERE';
