drop policy "members read visible contributions" on public.goal_contributions;

create policy "members read visible contributions" on public.goal_contributions
  for select to authenticated
  using (
    exists (
      select 1
      from public.savings_goals g
      where g.id = goal_contributions.goal_id
        and g.household_id = goal_contributions.household_id
        and (g.scope = 'shared' or g.owner_id = auth.uid())
    )
  );
