create table if not exists public.user_active_workspace (
  user_id uuid primary key, workspace_id uuid not null, updated_at timestamptz not null default now());
grant select on public.user_active_workspace to authenticated;
grant all on public.user_active_workspace to service_role;
alter table public.user_active_workspace enable row level security;
create policy "own active workspace" on public.user_active_workspace for select to authenticated using (user_id = auth.uid());

create or replace function public.active_workspace() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select a.workspace_id from public.user_active_workspace a
      where a.user_id = auth.uid() and public.is_workspace_member(a.workspace_id, auth.uid())),
    (select m.workspace_id from public.workspace_members m where m.user_id = auth.uid() order by m.created_at limit 1))
$$;

create or replace function public.set_active_workspace(_ws uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_workspace_member(_ws, auth.uid()) then raise exception 'not a member'; end if;
  insert into public.user_active_workspace(user_id, workspace_id) values (auth.uid(), _ws)
    on conflict (user_id) do update set workspace_id = excluded.workspace_id, updated_at = now();
end $$;

alter table public.agent_activity add column if not exists workspace_id uuid;
alter table public.telemetry_deploys add column if not exists workspace_id uuid;
alter table public.telemetry_incidents add column if not exists workspace_id uuid;
create index if not exists agent_activity_ws_at on public.agent_activity(workspace_id, at desc);

do $$
declare t text; p record;
begin
  foreach t in array array['telemetry_metrics','telemetry_logs','telemetry_traces','telemetry_deploys','telemetry_incidents','telemetry_health','agent_activity'] loop
    execute format('alter table public.%I alter column workspace_id set default public.active_workspace()', t);
    for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "active workspace reads" on public.%I for select to authenticated using (workspace_id = public.active_workspace())', t);
    execute format('create policy "members insert" on public.%I for insert to authenticated with check (public.is_workspace_member(workspace_id, auth.uid()))', t);
    execute format('create policy "members update" on public.%I for update to authenticated using (public.is_workspace_member(workspace_id, auth.uid())) with check (public.is_workspace_member(workspace_id, auth.uid()))', t);
    execute format('create policy "members delete" on public.%I for delete to authenticated using (public.is_workspace_member(workspace_id, auth.uid()))', t);
    begin execute format('alter table public.%I replica identity full', t); exception when others then null; end;
  end loop;
end $$;

-- Sample data seeded per workspace so dashboards are never shared across teams.
create or replace function public.seed_workspace_sample(_ws uuid) returns void
language plpgsql security definer set search_path = public as $$
declare svcs text[] := array['edge-gateway','api-core','auth-service','event-bus','metrics-ingest','postgres-primary','redis-cluster','anomaly-detector'];
  s text; i int;
begin
  foreach s in array svcs loop
    for i in 0..29 loop
      insert into telemetry_metrics(workspace_id, service, at, rps, latency, p95, cpu, mem, net, error_rate)
      values (_ws, s, now() - make_interval(mins => i*2), 200 + (random()*400)::int, 40 + (random()*80)::int,
        120 + (random()*200)::int, 20 + (random()*60)::int, 30 + (random()*50)::int, 10 + (random()*80)::int, round((random()*2)::numeric, 2));
    end loop;
    insert into telemetry_health(workspace_id, service, at, up, status_code, latency_ms)
      select _ws, s, now() - make_interval(mins => g), s <> 'anomaly-detector', case when s='anomaly-detector' then 503 else 200 end, 30 + (random()*90)::int
      from generate_series(0, 55, 5) g;
    insert into telemetry_logs(workspace_id, service, level, message, at) values
      (_ws, s, 'info', s || ' request handled in ' || (40+(random()*60)::int) || 'ms', now() - interval '3 minutes'),
      (_ws, s, case when s in ('event-bus','anomaly-detector') then 'error' else 'warn' end,
        case when s='event-bus' then 'consumer lag exceeded 5000 messages on topic metrics.raw'
             when s='anomaly-detector' then 'health check failed: upstream metrics-ingest timed out after 3000ms'
             else 'slow query detected (842ms) on ' || s end, now() - interval '9 minutes');
    insert into telemetry_traces(workspace_id, service, at, trace_id, duration_ms, error, spans) values
      (_ws, s, now() - interval '6 minutes', substr(md5(random()::text), 1, 16), 120 + (random()*900)::int, s='anomaly-detector',
        jsonb_build_array(jsonb_build_object('name','http.request','ms',60), jsonb_build_object('name','db.query','ms',140)));
  end loop;
  insert into telemetry_deploys(workspace_id, service, sha, author, status, env, duration, at) values
    (_ws, 'api-core', substr(md5(random()::text),1,7), 'sample-bot', 'success', 'prod', 94, now() - interval '40 minutes'),
    (_ws, 'event-bus', substr(md5(random()::text),1,7), 'sample-bot', 'failed', 'prod', 61, now() - interval '15 minutes');
  insert into telemetry_incidents(workspace_id, title, severity, status, service, at) values
    (_ws, 'Event bus consumer lag rising', 'high', 'investigating', 'event-bus', now() - interval '12 minutes'),
    (_ws, 'Anomaly detector failing health checks', 'critical', 'open', 'anomaly-detector', now() - interval '8 minutes');
end $$;

create or replace function public.create_workspace(_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if length(trim(_name)) = 0 or length(_name) > 80 then raise exception 'invalid name'; end if;
  insert into public.workspaces(name, created_by) values (trim(_name), auth.uid()) returning id into _id;
  insert into public.workspace_members(workspace_id, user_id, email, role)
    values (_id, auth.uid(), auth.jwt()->>'email', 'admin');
  perform public.seed_workspace_sample(_id);
  return _id;
end $$;

revoke execute on function public.seed_workspace_sample(uuid) from public, anon, authenticated;

do $$ declare w record; begin
  for w in select id from public.workspaces loop perform public.seed_workspace_sample(w.id); end loop;
end $$;