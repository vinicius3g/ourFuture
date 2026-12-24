create type public.purchase_status as enum ('planned', 'research', 'purchased');

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  project_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category text not null default '' check (char_length(category) <= 100),
  room text not null default '' check (char_length(room) <= 100),
  estimated_price numeric(14,2) check (estimated_price >= 0 and estimated_price <> 'NaN'::numeric),
  actual_price numeric(14,2) check (actual_price >= 0 and actual_price <> 'NaN'::numeric),
  status public.purchase_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (household_id, project_id) references public.projects(household_id, id) on delete restrict
);
create index purchases_household_id_idx on public.purchases(household_id);
create index purchases_project_id_idx on public.purchases(household_id, project_id);

create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  owner_id uuid,
  created_by uuid not null default auth.uid(),
  scope public.data_scope not null,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  target_amount numeric(14,2) not null check (target_amount > 0 and target_amount <> 'NaN'::numeric),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0 and current_amount <> 'NaN'::numeric),
  target_date date check (target_date between '1900-01-01' and '9998-12-31'),
  over_target_reason text check (over_target_reason is null or char_length(btrim(over_target_reason)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((scope = 'personal' and owner_id is not null) or (scope = 'shared' and owner_id is null)),
  check (current_amount <= target_amount or over_target_reason is not null),
  foreign key (household_id, owner_id) references public.household_members(household_id, user_id),
  foreign key (household_id, created_by) references public.household_members(household_id, user_id),
  unique (household_id, id)
);

create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  goal_id uuid not null,
  created_by uuid not null,
  amount numeric(14,2) not null check (amount > 0 and amount <> 'NaN'::numeric),
  justification text check (justification is null or char_length(btrim(justification)) between 1 and 1000),
  created_at timestamptz not null default now(),
  foreign key (household_id, goal_id) references public.savings_goals(household_id, id) on delete cascade,
  foreign key (household_id, created_by) references public.household_members(household_id, user_id)
);
create index savings_goals_household_id_idx on public.savings_goals(household_id);
create index goal_contributions_goal_idx on public.goal_contributions(household_id, goal_id, created_at desc);

create function public.planning_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger purchases_updated_at before update on public.purchases
  for each row execute function public.planning_touch_updated_at();
create trigger savings_goals_updated_at before update on public.savings_goals
  for each row execute function public.planning_touch_updated_at();

alter table public.purchases enable row level security;
alter table public.savings_goals enable row level security;
alter table public.goal_contributions enable row level security;
revoke all on public.purchases, public.savings_goals, public.goal_contributions from public, anon, authenticated;
grant select, delete on public.purchases, public.savings_goals to authenticated;
grant select on public.goal_contributions to authenticated;
grant insert (household_id, project_id, name, category, room, estimated_price, actual_price, status) on public.purchases to authenticated;
grant update (project_id, name, category, room, estimated_price, actual_price, status) on public.purchases to authenticated;
grant insert (household_id, owner_id, scope, name, description, target_amount, target_date) on public.savings_goals to authenticated;

create policy "members read purchases" on public.purchases for select to authenticated
  using (public.is_household_member(household_id));
create policy "members create purchases" on public.purchases for insert to authenticated
  with check (public.is_household_member(household_id));
create policy "members update purchases" on public.purchases for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy "members delete purchases" on public.purchases for delete to authenticated
  using (public.is_household_member(household_id));

create policy "members read visible goals" on public.savings_goals for select to authenticated
  using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()));
create policy "members create permitted goals" on public.savings_goals for insert to authenticated
  with check (public.is_household_member(household_id)
    and ((scope = 'shared' and owner_id is null) or (scope = 'personal' and owner_id = auth.uid())));
create policy "members delete visible goals" on public.savings_goals for delete to authenticated
  using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()));
create policy "members read visible contributions" on public.goal_contributions for select to authenticated
  using (exists (select 1 from public.savings_goals g where g.id = goal_contributions.goal_id
    and g.household_id = goal_contributions.household_id));

create function public.add_goal_contribution(p_goal_id uuid, p_amount numeric, p_justification text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  goal public.savings_goals%rowtype;
  reason text := nullif(btrim(p_justification), '');
  contribution_id uuid;
begin
  if auth.uid() is null or p_amount is null or p_amount = 'NaN'::numeric
      or p_amount <= 0 or p_amount > 999999999999.99 or p_amount <> round(p_amount, 2)
      or (reason is not null and char_length(reason) > 1000) then
    raise exception 'DADOS_INVALIDOS' using errcode = 'P0001';
  end if;
  select * into goal from public.savings_goals g
    where g.id = p_goal_id and public.is_household_member(g.household_id)
      and (g.scope = 'shared' or g.owner_id = auth.uid()) for update;
  if not found then raise exception 'META_INDISPONIVEL' using errcode = 'P0001'; end if;
  if goal.current_amount + p_amount > 999999999999.99 then
    raise exception 'LIMITE_EXCEDIDO' using errcode = 'P0001';
  end if;
  if goal.current_amount + p_amount > goal.target_amount and goal.over_target_reason is null and reason is null then
    raise exception 'JUSTIFICATIVA_OBRIGATORIA' using errcode = 'P0001';
  end if;
  update public.savings_goals set current_amount = goal.current_amount + p_amount,
    over_target_reason = case when goal.current_amount + p_amount > goal.target_amount
      then coalesce(goal.over_target_reason, reason) else goal.over_target_reason end
    where id = goal.id;
  insert into public.goal_contributions (household_id, goal_id, created_by, amount, justification)
    values (goal.household_id, goal.id, auth.uid(), p_amount, reason) returning id into contribution_id;
  return contribution_id;
end;
$$;

create function public.update_savings_goal(
  p_goal_id uuid, p_name text, p_description text, p_target_amount numeric, p_target_date date,
  p_justification text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  goal public.savings_goals%rowtype;
  reason text := nullif(btrim(p_justification), '');
begin
  if auth.uid() is null or p_name is null or char_length(btrim(p_name)) not between 1 and 100
      or p_description is null or char_length(p_description) > 2000
      or p_target_amount is null or p_target_amount = 'NaN'::numeric or p_target_amount <= 0
      or p_target_amount > 999999999999.99 or p_target_amount <> round(p_target_amount, 2)
      or (p_target_date is not null and (p_target_date < '1900-01-01' or p_target_date > '9998-12-31'))
      or (reason is not null and char_length(reason) > 1000) then
    raise exception 'DADOS_INVALIDOS' using errcode = 'P0001';
  end if;
  select * into goal from public.savings_goals g
    where g.id = p_goal_id and public.is_household_member(g.household_id)
      and (g.scope = 'shared' or g.owner_id = auth.uid()) for update;
  if not found then raise exception 'META_INDISPONIVEL' using errcode = 'P0001'; end if;
  if goal.current_amount > p_target_amount and goal.over_target_reason is null and reason is null then
    raise exception 'JUSTIFICATIVA_OBRIGATORIA' using errcode = 'P0001';
  end if;
  update public.savings_goals set name = btrim(p_name), description = btrim(p_description),
    target_amount = p_target_amount, target_date = p_target_date,
    over_target_reason = case when goal.current_amount > p_target_amount
      then coalesce(goal.over_target_reason, reason) else goal.over_target_reason end
    where id = goal.id;
  return goal.id;
end;
$$;
revoke all on function public.add_goal_contribution(uuid, numeric, text) from public, anon, authenticated;
revoke all on function public.update_savings_goal(uuid, text, text, numeric, date, text) from public, anon, authenticated;
grant execute on function public.add_goal_contribution(uuid, numeric, text) to authenticated;
grant execute on function public.update_savings_goal(uuid, text, text, numeric, date, text) to authenticated;

create view public.purchase_list with (security_invoker = true) as
select id, household_id, project_id, name, category, room, estimated_price::text as estimated_price,
  actual_price::text as actual_price, status, created_at, updated_at from public.purchases;
create view public.goal_list with (security_invoker = true) as
select id, household_id, owner_id, created_by, scope, name, description, target_amount::text as target_amount,
  current_amount::text as current_amount, target_date, over_target_reason, created_at, updated_at from public.savings_goals;
create view public.goal_contribution_list with (security_invoker = true) as
select id, household_id, goal_id, created_by, amount::text as amount, justification, created_at
from public.goal_contributions;
revoke all on public.purchase_list, public.goal_list, public.goal_contribution_list from public, anon, authenticated;
grant select on public.purchase_list, public.goal_list, public.goal_contribution_list to authenticated;
