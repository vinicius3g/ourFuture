create type public.data_scope as enum ('personal', 'shared');
create type public.transaction_type as enum ('income', 'expense');

create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  owner_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  scope public.data_scope not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((scope = 'personal' and owner_id is not null) or (scope = 'shared' and owner_id is null)),
  foreign key (household_id, owner_id) references public.household_members(household_id, user_id),
  unique (household_id, id, scope),
  unique (household_id, id, scope, owner_id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  account_id uuid not null,
  owner_id uuid,
  scope public.data_scope not null,
  description text not null check (char_length(btrim(description)) between 1 and 200),
  amount numeric(14,2) not null check (amount > 0 and amount <> 'NaN'::numeric),
  type public.transaction_type not null,
  occurred_at timestamptz not null
    check (occurred_at >= '1900-01-01 00:00:00+00'::timestamptz
      and occurred_at < '9999-01-01 00:00:00+00'::timestamptz),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((scope = 'personal' and owner_id is not null) or (scope = 'shared' and owner_id is null)),
  foreign key (household_id, owner_id) references public.household_members(household_id, user_id),
  foreign key (household_id, account_id, scope)
    references public.financial_accounts(household_id, id, scope),
  foreign key (household_id, account_id, scope, owner_id)
    references public.financial_accounts(household_id, id, scope, owner_id)
);

create index financial_accounts_household_id_idx on public.financial_accounts(household_id);
create index transactions_household_date_idx on public.transactions(household_id, occurred_at desc);
create index transactions_account_id_idx on public.transactions(account_id);

create function public.finance_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger financial_accounts_updated_at before update on public.financial_accounts
  for each row execute function public.finance_touch_updated_at();
create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.finance_touch_updated_at();

alter table public.financial_accounts enable row level security;
alter table public.transactions enable row level security;

revoke all on public.financial_accounts, public.transactions from public, anon, authenticated;
grant select on public.financial_accounts, public.transactions to authenticated;
grant insert (household_id, owner_id, name, scope) on public.financial_accounts to authenticated;
grant insert (household_id, account_id, owner_id, scope, description, amount, type, occurred_at)
  on public.transactions to authenticated;
grant update (account_id, description, amount, type, occurred_at) on public.transactions to authenticated;
grant delete on public.transactions to authenticated;

create policy "members read visible financial accounts"
on public.financial_accounts for select to authenticated
using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()));

create policy "members create permitted financial accounts"
on public.financial_accounts for insert to authenticated
with check (
  public.is_household_member(household_id)
  and ((scope = 'shared' and owner_id is null) or (scope = 'personal' and owner_id = auth.uid()))
);

create policy "members read visible transactions"
on public.transactions for select to authenticated
using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()));

create policy "members create permitted transactions"
on public.transactions for insert to authenticated
with check (
  public.is_household_member(household_id)
  and ((scope = 'shared' and owner_id is null) or (scope = 'personal' and owner_id = auth.uid()))
  and exists (
    select 1 from public.financial_accounts a
    where a.id = transactions.account_id and a.household_id = transactions.household_id
      and a.scope = transactions.scope and a.owner_id is not distinct from transactions.owner_id
  )
);

create policy "members update visible transactions"
on public.transactions for update to authenticated
using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()))
with check (
  public.is_household_member(household_id)
  and ((scope = 'shared' and owner_id is null) or (scope = 'personal' and owner_id = auth.uid()))
  and exists (
    select 1 from public.financial_accounts a
    where a.id = transactions.account_id and a.household_id = transactions.household_id
      and a.scope = transactions.scope and a.owner_id is not distinct from transactions.owner_id
  )
);

create policy "members delete visible transactions"
on public.transactions for delete to authenticated
using (public.is_household_member(household_id) and (scope = 'shared' or owner_id = auth.uid()));

create view public.transaction_history with (security_invoker = true) as
select id, household_id, account_id, owner_id, scope, description, amount::text as amount,
  type, occurred_at, to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD') as occurred_date,
  created_at, updated_at
from public.transactions;

revoke all on public.transaction_history from public, anon, authenticated;
grant select on public.transaction_history to authenticated;
