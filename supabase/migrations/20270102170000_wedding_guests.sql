create type public.guest_side as enum ('bride', 'groom', 'both');

create table public.wedding_guests (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  side public.guest_side not null default 'both',
  companions smallint not null default 0 check (companions between 0 and 20),
  created_at timestamptz not null default now()
);
create index wedding_guests_household_id_idx on public.wedding_guests(household_id, name);

alter table public.wedding_guests enable row level security;
revoke all on public.wedding_guests from public, anon, authenticated;
grant select, delete on public.wedding_guests to authenticated;
grant insert (household_id, name, side, companions) on public.wedding_guests to authenticated;

create policy "members read guests" on public.wedding_guests for select to authenticated
  using (public.is_household_member(household_id));
create policy "members create guests" on public.wedding_guests for insert to authenticated
  with check (public.is_household_member(household_id));
create policy "members delete guests" on public.wedding_guests for delete to authenticated
  using (public.is_household_member(household_id));
