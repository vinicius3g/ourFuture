do $$
begin
  if exists (select 1 from public.transactions) then
    raise exception 'Existing transactions require an explicit creator before this migration can run';
  end if;
end;
$$;

alter table public.transactions
  add column created_by uuid not null default auth.uid(),
  add foreign key (household_id, created_by)
    references public.household_members(household_id, user_id);

create or replace view public.transaction_history with (security_invoker = true) as
select id, household_id, account_id, owner_id, scope, description, amount::text as amount,
  type, occurred_at, to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD') as occurred_date,
  created_at, updated_at, created_by
from public.transactions;
