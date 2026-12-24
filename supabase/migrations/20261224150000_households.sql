create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (user_id),
  unique (household_id, user_id)
);

create table public.household_invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 254),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  cancelled_at timestamptz
);

create index household_members_household_id_idx on public.household_members(household_id);
create index household_invitations_household_id_idx on public.household_invitations(household_id);

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invitations enable row level security;

revoke all on public.households, public.household_members, public.household_invitations from public, anon, authenticated;
grant select on public.households, public.household_members to authenticated;

create function public.is_household_member(target_household uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members
    where household_id = target_household and user_id = auth.uid()
  );
$$;

revoke all on function public.is_household_member(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;

create policy "members can read their household"
on public.households for select to authenticated
using (public.is_household_member(id));

create policy "members can read members of their household"
on public.household_members for select to authenticated
using (public.is_household_member(household_id));

create function public.create_household(household_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  new_household_id uuid;
begin
  if current_user_id is null then
    raise exception 'Autenticação obrigatória' using errcode = '42501';
  end if;
  if household_name is null or char_length(btrim(household_name)) not between 1 and 100 then
    raise exception 'Nome do ambiente inválido' using errcode = '22023';
  end if;
  if exists (select 1 from public.household_members where user_id = current_user_id) then
    raise exception 'Usuário já pertence a um ambiente' using errcode = '23505';
  end if;
  insert into public.households (name) values (btrim(household_name))
    returning id into new_household_id;
  insert into public.household_members (household_id, user_id, role)
    values (new_household_id, current_user_id, 'owner');
  return new_household_id;
end;
$$;

create function public.reserve_household_invitation(invitee_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_household_id uuid;
  normalized_email text := lower(btrim(invitee_email));
  invitation_id uuid;
begin
  if current_user_id is null then
    raise exception 'Autenticação obrigatória' using errcode = '42501';
  end if;
  if normalized_email is null or char_length(normalized_email) not between 3 and 254
     or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'E-mail inválido' using errcode = '22023';
  end if;
  select household_id into current_household_id from public.household_members
    where user_id = current_user_id and role = 'owner';
  if current_household_id is null then
    raise exception 'Somente o responsável pode convidar' using errcode = '42501';
  end if;
  perform 1 from public.households where id = current_household_id for update;
  if (select count(*) from public.household_members where household_id = current_household_id) >= 2 then
    raise exception 'O ambiente já possui dois membros' using errcode = '23514';
  end if;
  if exists (select 1 from auth.users where id = current_user_id and lower(email) = normalized_email) then
    raise exception 'Não é possível convidar o próprio e-mail' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.household_invitations
    where household_id = current_household_id and created_at > now() - interval '1 minute'
  ) then
    raise exception 'Aguarde antes de enviar outro convite' using errcode = '23514';
  end if;
  update public.household_invitations set cancelled_at = now()
    where household_id = current_household_id and accepted_at is null and cancelled_at is null;
  insert into public.household_invitations (household_id, email)
    values (current_household_id, normalized_email) returning id into invitation_id;
  return invitation_id;
end;
$$;

create function public.cancel_household_invitation(invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação obrigatória' using errcode = '42501';
  end if;
  update public.household_invitations i set cancelled_at = now()
    where i.id = invitation_id and i.accepted_at is null and i.cancelled_at is null
      and exists (select 1 from public.household_members m
        where m.household_id = i.household_id and m.user_id = auth.uid() and m.role = 'owner');
  if not found then
    raise exception 'Convite não encontrado ou sem permissão' using errcode = '42501';
  end if;
end;
$$;

create function public.accept_household_invitation(invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  verified_email text;
  selected_invitation public.household_invitations%rowtype;
begin
  if current_user_id is null then
    raise exception 'Autenticação obrigatória' using errcode = '42501';
  end if;
  select lower(email) into verified_email from auth.users
    where id = current_user_id and email_confirmed_at is not null;
  if verified_email is null then
    raise exception 'E-mail confirmado obrigatório' using errcode = '42501';
  end if;
  if exists (select 1 from public.household_members where user_id = current_user_id) then
    raise exception 'Usuário já pertence a um ambiente' using errcode = '23505';
  end if;
  select * into selected_invitation from public.household_invitations
    where id = invitation_id and email = verified_email;
  if selected_invitation.id is null then
    raise exception 'Convite válido não encontrado' using errcode = '42501';
  end if;
  perform 1 from public.households where id = selected_invitation.household_id for update;
  select * into selected_invitation from public.household_invitations
    where id = invitation_id and email = verified_email and accepted_at is null
      and cancelled_at is null and expires_at > now() for update;
  if selected_invitation.id is null then
    raise exception 'Convite válido não encontrado' using errcode = '42501';
  end if;
  if (select count(*) from public.household_members where household_id = selected_invitation.household_id) >= 2 then
    raise exception 'O ambiente já possui dois membros' using errcode = '23514';
  end if;
  insert into public.household_members (household_id, user_id, role)
    values (selected_invitation.household_id, current_user_id, 'member');
  update public.household_invitations set accepted_at = now() where id = selected_invitation.id;
  return selected_invitation.household_id;
end;
$$;

revoke all on function public.create_household(text) from public, anon;
revoke all on function public.reserve_household_invitation(text) from public, anon;
revoke all on function public.cancel_household_invitation(uuid) from public, anon;
revoke all on function public.accept_household_invitation(uuid) from public, anon;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.reserve_household_invitation(text) to authenticated;
grant execute on function public.cancel_household_invitation(uuid) to authenticated;
grant execute on function public.accept_household_invitation(uuid) to authenticated;
