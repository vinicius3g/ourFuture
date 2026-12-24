create type public.project_type as enum ('wedding', 'construction', 'home');
create type public.project_status as enum ('planned', 'in_progress', 'done');
create type public.task_status as enum ('todo', 'in_progress', 'done');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  type public.project_type not null,
  budget numeric(14,2) check (budget >= 0 and budget <> 'NaN'::numeric),
  status public.project_status not null default 'planned',
  start_date date check (start_date between '1900-01-01' and '9998-12-31'),
  target_date date check (target_date between '1900-01-01' and '9998-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or target_date is null or start_date <= target_date),
  unique (household_id, id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  project_id uuid not null,
  assigned_to uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  status public.task_status not null default 'todo',
  due_date date check (due_date between '1900-01-01' and '9998-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (household_id, project_id) references public.projects(household_id, id) on delete restrict,
  foreign key (household_id, assigned_to) references public.household_members(household_id, user_id)
);

create index projects_household_id_idx on public.projects(household_id);
create index tasks_household_project_idx on public.tasks(household_id, project_id);
create index tasks_assigned_to_idx on public.tasks(household_id, assigned_to);

create function public.projects_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.projects_touch_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.projects_touch_updated_at();

alter table public.projects enable row level security;
alter table public.tasks enable row level security;
revoke all on public.projects, public.tasks from public, anon, authenticated;
grant select, delete on public.projects, public.tasks to authenticated;
grant insert (household_id, name, description, type, budget, status, start_date, target_date)
  on public.projects to authenticated;
grant update (name, description, type, budget, status, start_date, target_date)
  on public.projects to authenticated;
grant insert (household_id, project_id, assigned_to, title, description, status, due_date)
  on public.tasks to authenticated;
grant update (project_id, assigned_to, title, description, status, due_date)
  on public.tasks to authenticated;

create policy "members read projects" on public.projects for select to authenticated
  using (public.is_household_member(household_id));
create policy "members create projects" on public.projects for insert to authenticated
  with check (public.is_household_member(household_id));
create policy "members update projects" on public.projects for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy "members delete projects" on public.projects for delete to authenticated
  using (public.is_household_member(household_id));

create policy "members read tasks" on public.tasks for select to authenticated
  using (public.is_household_member(household_id));
create policy "members create tasks" on public.tasks for insert to authenticated
  with check (public.is_household_member(household_id));
create policy "members update tasks" on public.tasks for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy "members delete tasks" on public.tasks for delete to authenticated
  using (public.is_household_member(household_id));

create view public.project_list with (security_invoker = true) as
select id, household_id, name, description, type, budget::text as budget, status,
  start_date, target_date, created_at, updated_at
from public.projects;
revoke all on public.project_list from public, anon, authenticated;
grant select on public.project_list to authenticated;
