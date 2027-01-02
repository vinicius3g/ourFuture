create function public.dashboard_financial_summary(
  p_household_id uuid,
  p_start timestamptz,
  p_end timestamptz
)
returns table (income text, expenses text, balance text)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if p_household_id is null or p_start is null or p_end is null or p_start >= p_end then
    raise exception 'Período ou ambiente inválido' using errcode = '22023';
  end if;
  return query with totals as (
    select
      coalesce(sum(t.amount) filter (where t.type = 'income'), 0.00) as income,
      coalesce(sum(t.amount) filter (where t.type = 'expense'), 0.00) as expenses
    from public.transactions t
    where t.household_id = p_household_id
      and t.occurred_at >= p_start
      and t.occurred_at < p_end
  )
  select totals.income::text, totals.expenses::text,
    (totals.income - totals.expenses)::text
  from totals;
end;
$$;

revoke all on function public.dashboard_financial_summary(uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.dashboard_financial_summary(uuid, timestamptz, timestamptz)
  to authenticated;
