
create type public.workspace_role as enum ('admin', 'member');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null default auth.uid(),
  email_from text,
  created_at timestamptz not null default now()
);
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  email text,
  role public.workspace_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create table public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role public.workspace_role not null default 'member',
  invited_by uuid not null default auth.uid(),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);
create table public.workspace_services (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  kind text not null default 'api',
  region text not null default 'us-east-1',
  depends_on text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create table public.telemetry_health (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  workspace_id uuid,
  service text not null,
  up boolean not null,
  status_code integer,
  latency_ms integer
);
create index telemetry_health_service_at on public.telemetry_health(service, at desc);

grant select, insert, update, delete on public.workspaces, public.workspace_members, public.workspace_invites, public.workspace_services to authenticated;
grant select on public.telemetry_health to authenticated;
grant all on public.workspaces, public.workspace_members, public.workspace_invites, public.workspace_services, public.telemetry_health to service_role;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.workspace_services enable row level security;
alter table public.telemetry_health enable row level security;

create or replace function public.is_workspace_member(_ws uuid, _uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members where workspace_id = _ws and user_id = _uid)
$$;
create or replace function public.is_workspace_admin(_ws uuid, _uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members where workspace_id = _ws and user_id = _uid and role = 'admin')
$$;

-- Create a workspace and become its admin.
create or replace function public.create_workspace(_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if length(trim(_name)) = 0 or length(_name) > 80 then raise exception 'invalid name'; end if;
  insert into public.workspaces(name, created_by) values (trim(_name), auth.uid()) returning id into _id;
  insert into public.workspace_members(workspace_id, user_id, email, role)
    values (_id, auth.uid(), auth.jwt()->>'email', 'admin');
  return _id;
end $$;

-- Join every workspace that invited the caller's verified email.
create or replace function public.accept_my_invites()
returns integer language plpgsql security definer set search_path = public as $$
declare _email text := lower(auth.jwt()->>'email'); _n integer := 0; r record;
begin
  if auth.uid() is null or _email is null then return 0; end if;
  if not exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then return 0; end if;
  for r in select * from public.workspace_invites where lower(email) = _email and accepted_at is null loop
    insert into public.workspace_members(workspace_id, user_id, email, role)
      values (r.workspace_id, auth.uid(), _email, r.role) on conflict do nothing;
    update public.workspace_invites set accepted_at = now() where id = r.id;
    _n := _n + 1;
  end loop;
  return _n;
end $$;
grant execute on function public.create_workspace(text), public.accept_my_invites() to authenticated;

create policy "members read workspace" on public.workspaces for select to authenticated using (public.is_workspace_member(id, auth.uid()));
create policy "admins update workspace" on public.workspaces for update to authenticated using (public.is_workspace_admin(id, auth.uid()));
create policy "admins delete workspace" on public.workspaces for delete to authenticated using (public.is_workspace_admin(id, auth.uid()));

create policy "members read members" on public.workspace_members for select to authenticated using (public.is_workspace_member(workspace_id, auth.uid()));
create policy "admins update members" on public.workspace_members for update to authenticated using (public.is_workspace_admin(workspace_id, auth.uid()));
create policy "admins remove or self leave" on public.workspace_members for delete to authenticated using (public.is_workspace_admin(workspace_id, auth.uid()) or user_id = auth.uid());

create policy "admins manage invites" on public.workspace_invites for all to authenticated using (public.is_workspace_admin(workspace_id, auth.uid())) with check (public.is_workspace_admin(workspace_id, auth.uid()));

create policy "members read services" on public.workspace_services for select to authenticated using (public.is_workspace_member(workspace_id, auth.uid()));
create policy "members manage services" on public.workspace_services for all to authenticated using (public.is_workspace_member(workspace_id, auth.uid())) with check (public.is_workspace_member(workspace_id, auth.uid()));

create policy "members read health" on public.telemetry_health for select to authenticated using (workspace_id is null or public.is_workspace_member(workspace_id, auth.uid()));

-- Scope rules, integrations, notifications to workspaces.
alter table public.alert_rules add column workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.alert_rules add column email_recipients text[] not null default '{}';
alter table public.telemetry_integrations add column workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.notifications add column workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.telemetry_metrics add column workspace_id uuid;
alter table public.telemetry_traces add column workspace_id uuid;
alter table public.telemetry_logs add column workspace_id uuid;

drop policy if exists "own rules select" on public.alert_rules;
drop policy if exists "own rules insert" on public.alert_rules;
drop policy if exists "own rules update" on public.alert_rules;
drop policy if exists "own rules delete" on public.alert_rules;
create policy "rules by workspace" on public.alert_rules for all to authenticated
  using (case when workspace_id is null then auth.uid() = user_id else public.is_workspace_member(workspace_id, auth.uid()) end)
  with check (case when workspace_id is null then auth.uid() = user_id else public.is_workspace_member(workspace_id, auth.uid()) end);

drop policy if exists "own integrations" on public.telemetry_integrations;
create policy "integrations by workspace" on public.telemetry_integrations for all to authenticated
  using (case when workspace_id is null then auth.uid() = user_id else public.is_workspace_member(workspace_id, auth.uid()) end)
  with check (case when workspace_id is null then auth.uid() = user_id else public.is_workspace_member(workspace_id, auth.uid()) end);

alter table public.workspace_members replica identity full;
