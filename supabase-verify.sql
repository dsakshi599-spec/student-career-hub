-- Run after supabase-setup.sql. Every row should say OK. The last row counts problems (0 = all good).
with checks as (
  select 'table' as kind, t as item, case when to_regclass('public.'||t) is not null then 'OK' else 'MISSING' end as status
    from unnest(array['hub_profiles','hub_opportunities','hub_applications','hub_saved','hub_reports']) t
  union all
  select 'view', 'hub_employers', case when to_regclass('public.hub_employers') is not null then 'OK' else 'MISSING' end
  union all
  select 'rls enabled', t, case when coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.'||t)), false) then 'OK' else 'MISSING' end
    from unnest(array['hub_profiles','hub_opportunities','hub_applications','hub_saved','hub_reports']) t
  union all
  select 'policy', p, case when exists (select 1 from pg_policies where schemaname='public' and policyname = p) then 'OK' else 'MISSING' end
    from unnest(array['p_sel','p_upd','p_adm','o_sel','o_ins','o_upd','o_del','o_adm','a_sel','a_ins','a_upd','s_all','r_ins','r_adm']) p
  union all
  select 'storage policy', p, case when exists (select 1 from pg_policies where schemaname='storage' and policyname = p) then 'OK' else 'MISSING' end
    from unnest(array['hub_resume_ins','hub_resume_upd','hub_resume_del','hub_resume_sel']) p
  union all
  select 'function', f, case when to_regprocedure('public.'||f||'()') is not null then 'OK' else 'MISSING' end
    from unnest(array['hub_role','hub_is_admin','hub_touch','hub_on_signup','hub_guard_profile','hub_opp_guard']) f
  union all
  select 'trigger', g, case when exists (select 1 from pg_trigger where tgname = g and not tgisinternal) then 'OK' else 'MISSING' end
    from unnest(array['hub_on_signup','hub_guard_profile','hub_opp_guard','hub_touch_profiles','hub_touch_opps','hub_touch_apps']) g
  union all
  select 'resume bucket (private)', 'hub-resumes', case when exists (select 1 from storage.buckets where id='hub-resumes' and not public) then 'OK' else 'MISSING' end
  union all
  select 'admin account', 'at least one admin', case when exists (select 1 from hub_profiles where role='admin') then 'OK' else 'NONE YET (run the admin UPDATE line)' end
)
select kind, item, status from checks
union all
select 'SUMMARY', 'problems found', count(*) filter (where status <> 'OK')::text from checks;
