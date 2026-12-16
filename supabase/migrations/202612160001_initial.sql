-- Gerações G12 — esquema inicial, segurança e integridade
-- Execute no SQL Editor do Supabase ou com `supabase db push`.

create extension if not exists pgcrypto;

create type public.user_role as enum ('admin', 'lider_geracao', 'lider_celula', 'discipulo');
create type public.approval_status as enum ('pendente', 'aprovado', 'rejeitado');
create type public.activity_status as enum ('ativo', 'inativo');
create type public.participation_level as enum ('baixo', 'medio', 'alto');
create type public.progress_status as enum ('nao_iniciado', 'em_andamento', 'concluido');
create type public.invite_status as enum ('pendente', 'aprovado', 'aceito', 'rejeitado', 'expirado', 'revogado');

create table public.generations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  photo_path text,
  leader_id uuid,
  disciple_limit integer not null default 80 check (disciple_limit between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cells (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  photo_path text,
  generation_id uuid not null references public.generations(id) on delete restrict,
  leader_id uuid,
  meeting_day integer check (meeting_day between 0 and 6),
  meeting_time time,
  meeting_place text,
  disciple_limit integer not null default 80 check (disciple_limit between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique check (position('@' in email) > 1),
  avatar_path text,
  role public.user_role not null default 'discipulo',
  approval_status public.approval_status not null default 'pendente',
  theme text not null default 'sistema' check (theme in ('claro', 'escuro', 'sistema')),
  generation_id uuid references public.generations(id) on delete set null,
  cell_id uuid references public.cells(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.generations
  add constraint generations_leader_fk foreign key (leader_id) references public.profiles(id) on delete set null;
alter table public.cells
  add constraint cells_leader_fk foreign key (leader_id) references public.profiles(id) on delete set null;

create table public.disciples (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  avatar_path text,
  birth_date date,
  phone text check (phone is null or char_length(phone) <= 25),
  cell_id uuid references public.cells(id) on delete set null,
  generation_id uuid references public.generations(id) on delete set null,
  leader_id uuid references public.disciples(id) on delete set null,
  joined_at date not null default current_date,
  general_status public.activity_status not null default 'ativo',
  cell_status public.activity_status not null default 'ativo',
  services_status public.activity_status not null default 'ativo',
  generation_status public.activity_status not null default 'ativo',
  participation public.participation_level not null default 'medio',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint disciples_birth_date_valid check (birth_date is null or birth_date <= current_date),
  constraint disciples_joined_at_valid check (joined_at <= current_date)
);

create table public.track_steps (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 100),
  position integer not null unique check (position > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.disciple_track_progress (
  disciple_id uuid not null references public.disciples(id) on delete cascade,
  step_id uuid not null references public.track_steps(id) on delete cascade,
  status public.progress_status not null default 'nao_iniciado',
  progress_date date,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (disciple_id, step_id),
  constraint progress_date_required_when_done check (
    (status = 'concluido' and progress_date is not null)
    or (status <> 'concluido')
  )
);

create table public.disciple_notes (
  id uuid primary key default gen_random_uuid(),
  disciple_id uuid not null references public.disciples(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(trim(body)) between 2 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  disciple_id uuid not null references public.disciples(id) on delete cascade,
  term_version text not null,
  purpose text not null default 'Gestão de discipulado, células, gerações e acompanhamento espiritual',
  granted boolean not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  is_minor boolean not null default false,
  guardian_name text,
  created_at timestamptz not null default now(),
  constraint guardian_required_for_minor check (
    (is_minor and char_length(trim(coalesce(guardian_name, ''))) >= 2)
    or (not is_minor)
  ),
  constraint consent_revocation_valid check (revoked_at is null or revoked_at >= granted_at)
);

create table public.app_settings (
  singleton boolean primary key default true check (singleton),
  church_name text not null default 'Minha igreja',
  default_generation_limit integer not null default 80 check (default_generation_limit between 1 and 500),
  default_cell_limit integer not null default 80 check (default_cell_limit between 1 and 500),
  updated_at timestamptz not null default now()
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (position('@' in email) > 1),
  role public.user_role not null check (role <> 'admin'),
  generation_id uuid references public.generations(id) on delete cascade,
  cell_id uuid references public.cells(id) on delete cascade,
  token_hash text unique,
  status public.invite_status not null default 'pendente',
  invited_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index disciples_leader_idx on public.disciples(leader_id);
create index disciples_generation_idx on public.disciples(generation_id);
create index disciples_cell_idx on public.disciples(cell_id);
create index disciples_profile_idx on public.disciples(profile_id);
create index disciples_name_idx on public.disciples(full_name);
create index disciples_birth_month_day_idx on public.disciples (extract(month from birth_date), extract(day from birth_date));
create index notes_disciple_idx on public.disciple_notes(disciple_id, created_at desc);
create index invites_email_status_idx on public.invites(lower(email), status);

create or replace function public.is_approved()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and approval_status = 'aprovado'
  );
$$;

create or replace function public.has_role(allowed public.user_role[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and approval_status = 'aprovado'
      and role = any(allowed)
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$ select public.has_role(array['admin']::public.user_role[]); $$;

create or replace function public.can_access_generation(target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    left join public.cells own_cell on own_cell.id = p.cell_id
    where p.id = (select auth.uid())
      and p.approval_status = 'aprovado'
      and (
        p.role = 'admin'
        or (p.role = 'lider_geracao' and p.generation_id = target)
        or (p.role in ('lider_celula', 'discipulo') and (p.generation_id = target or own_cell.generation_id = target))
      )
  );
$$;

create or replace function public.can_access_cell(target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.cells c on c.id = target
    where p.id = (select auth.uid())
      and p.approval_status = 'aprovado'
      and (
        p.role = 'admin'
        or (p.role = 'lider_geracao' and p.generation_id = c.generation_id)
        or (p.role in ('lider_celula', 'discipulo') and (p.cell_id = target or p.generation_id = c.generation_id))
      )
  );
$$;

create or replace function public.can_manage_cell(target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.cells c on c.id = target
    where p.id = (select auth.uid())
      and p.approval_status = 'aprovado'
      and (
        p.role = 'admin'
        or (p.role = 'lider_geracao' and p.generation_id = c.generation_id)
        or (p.role = 'lider_celula' and p.cell_id = target)
      )
  );
$$;

create or replace function public.can_access_disciple(target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  with recursive ancestry as (
    select d.id, d.leader_id from public.disciples d where d.id = target
    union all
    select parent.id, parent.leader_id
    from public.disciples parent
    join ancestry child on parent.id = child.leader_id
  )
  select exists (
    select 1
    from public.profiles p
    join public.disciples d on d.id = target
    left join public.disciples me on me.profile_id = p.id
    where p.id = (select auth.uid())
      and p.approval_status = 'aprovado'
      and (
        p.role = 'admin'
        or (p.role = 'lider_geracao' and p.generation_id = d.generation_id)
        or (
          p.role = 'lider_celula'
          and (
            p.cell_id = d.cell_id
            or exists (select 1 from ancestry a where a.id = me.id)
          )
        )
        or d.profile_id = p.id
      )
  );
$$;

create or replace function public.can_manage_disciple(target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.can_access_disciple(target)
    and public.has_role(array['admin', 'lider_geracao', 'lider_celula']::public.user_role[]);
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger generations_updated_at before update on public.generations
for each row execute function public.set_updated_at();
create trigger cells_updated_at before update on public.cells
for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger disciples_updated_at before update on public.disciples
for each row execute function public.set_updated_at();
create trigger track_steps_updated_at before update on public.track_steps
for each row execute function public.set_updated_at();
create trigger notes_updated_at before update on public.disciple_notes
for each row execute function public.set_updated_at();

create or replace function public.validate_disciple_hierarchy()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  leader_generation uuid;
begin
  if new.leader_id = new.id then
    raise exception 'Uma pessoa não pode ser líder de si mesma.';
  end if;

  if new.leader_id is not null then
    select generation_id into leader_generation from public.disciples where id = new.leader_id;
    if not found then
      raise exception 'O líder direto informado não existe.';
    end if;
    if leader_generation is not null and new.generation_id is distinct from leader_generation then
      raise exception 'O líder direto deve pertencer à mesma geração.';
    end if;

    with recursive ancestors as (
      select d.id, d.leader_id from public.disciples d where d.id = new.leader_id
      union all
      select d.id, d.leader_id
      from public.disciples d
      join ancestors a on d.id = a.leader_id
    )
    select 1 from ancestors where id = new.id limit 1;
    if found then
      raise exception 'Esta alteração criaria um ciclo na liderança.';
    end if;
  end if;
  return new;
end;
$$;

create trigger disciples_validate_hierarchy
before insert or update of leader_id, generation_id on public.disciples
for each row execute function public.validate_disciple_hierarchy();

create or replace function public.validate_disciple_capacity()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  cell_generation uuid;
  maximum integer;
  total integer;
begin
  if new.cell_id is not null then
    select generation_id into cell_generation from public.cells where id = new.cell_id;
    if not found then
      raise exception 'A célula informada não existe.';
    end if;
    if new.generation_id is not null and new.generation_id <> cell_generation then
      raise exception 'A célula não pertence à geração informada.';
    end if;
    new.generation_id = cell_generation;

    perform pg_advisory_xact_lock(hashtextextended(new.cell_id::text, 0));
    select disciple_limit into maximum from public.cells where id = new.cell_id;
    select count(*) into total from public.disciples where cell_id = new.cell_id and id <> new.id;
    if total >= maximum then
      raise exception 'A célula atingiu o limite de % discípulos.', maximum;
    end if;
  end if;

  if new.generation_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.generation_id::text, 1));
    select disciple_limit into maximum from public.generations where id = new.generation_id;
    select count(*) into total from public.disciples where generation_id = new.generation_id and id <> new.id;
    if total >= maximum then
      raise exception 'A geração atingiu o limite de % discípulos.', maximum;
    end if;
  end if;
  return new;
end;
$$;

create trigger disciples_validate_capacity
before insert or update of cell_id, generation_id on public.disciples
for each row execute function public.validate_disciple_capacity();

create or replace function public.protect_own_disciple_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.can_manage_disciple(new.id) then
    if old.profile_id is distinct from (select auth.uid()) then
      raise exception 'Você não pode alterar este cadastro.';
    end if;
    if new.profile_id is distinct from old.profile_id
      or new.cell_id is distinct from old.cell_id
      or new.generation_id is distinct from old.generation_id
      or new.leader_id is distinct from old.leader_id
      or new.joined_at is distinct from old.joined_at
      or new.general_status is distinct from old.general_status
      or new.cell_status is distinct from old.cell_status
      or new.services_status is distinct from old.services_status
      or new.generation_status is distinct from old.generation_status
      or new.participation is distinct from old.participation
      or new.created_by is distinct from old.created_by then
      raise exception 'No próprio perfil só é permitido alterar dados pessoais e foto.';
    end if;
  end if;
  return new;
end;
$$;

create trigger disciples_protect_own_update
before update on public.disciples
for each row execute function public.protect_own_disciple_update();

create or replace function public.protect_own_profile_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.is_admin() and (
    new.role is distinct from old.role
    or new.approval_status is distinct from old.approval_status
    or new.generation_id is distinct from old.generation_id
    or new.cell_id is distinct from old.cell_id
  ) then
    raise exception 'Somente um administrador pode alterar perfil, aprovação ou escopo.';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_own_update
before update on public.profiles
for each row execute function public.protect_own_profile_update();

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, approval_status)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Novo usuário'),
    coalesce(new.email, ''),
    'pendente'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.generations enable row level security;
alter table public.cells enable row level security;
alter table public.profiles enable row level security;
alter table public.disciples enable row level security;
alter table public.track_steps enable row level security;
alter table public.disciple_track_progress enable row level security;
alter table public.disciple_notes enable row level security;
alter table public.consents enable row level security;
alter table public.invites enable row level security;
alter table public.app_settings enable row level security;

insert into public.app_settings (singleton) values (true);

create policy settings_select on public.app_settings for select to authenticated
using (public.is_approved());
create policy settings_update on public.app_settings for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy generations_select on public.generations for select to authenticated
using (public.can_access_generation(id));
create policy generations_insert on public.generations for insert to authenticated
with check (public.is_admin());
create policy generations_update on public.generations for update to authenticated
using (public.is_admin() or (public.has_role(array['lider_geracao']::public.user_role[]) and public.can_access_generation(id)))
with check (public.is_admin() or public.can_access_generation(id));
create policy generations_delete on public.generations for delete to authenticated
using (public.is_admin());

create policy cells_select on public.cells for select to authenticated
using (public.can_access_cell(id));
create policy cells_insert on public.cells for insert to authenticated
with check (
  public.is_admin()
  or (public.has_role(array['lider_geracao']::public.user_role[]) and public.can_access_generation(generation_id))
);
create policy cells_update on public.cells for update to authenticated
using (public.can_manage_cell(id)) with check (public.can_manage_cell(id));
create policy cells_delete on public.cells for delete to authenticated
using (
  public.is_admin()
  or (public.has_role(array['lider_geracao']::public.user_role[]) and public.can_access_generation(generation_id))
);

create policy profiles_select on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or public.is_admin()
  or exists (
    select 1 from public.profiles viewer
    where viewer.id = (select auth.uid()) and viewer.approval_status = 'aprovado'
      and (
        (viewer.role = 'lider_geracao' and viewer.generation_id = profiles.generation_id)
        or (viewer.role = 'lider_celula' and (viewer.cell_id = profiles.cell_id or viewer.generation_id = profiles.generation_id))
      )
  )
);
create policy profiles_update on public.profiles for update to authenticated
using (id = (select auth.uid()) or public.is_admin())
with check (id = (select auth.uid()) or public.is_admin());

create policy disciples_select on public.disciples for select to authenticated
using (public.can_access_disciple(id));
create policy disciples_insert on public.disciples for insert to authenticated
with check (
  public.has_role(array['admin', 'lider_geracao', 'lider_celula']::public.user_role[])
  and (generation_id is null or public.can_access_generation(generation_id))
  and (cell_id is null or public.can_access_cell(cell_id))
);
create policy disciples_update on public.disciples for update to authenticated
using (public.can_access_disciple(id))
with check (public.can_access_disciple(id));
create policy disciples_delete on public.disciples for delete to authenticated
using (public.can_manage_disciple(id) or profile_id = (select auth.uid()));

create policy track_steps_select on public.track_steps for select to authenticated
using (public.is_approved());
create policy track_steps_insert on public.track_steps for insert to authenticated
with check (public.is_admin());
create policy track_steps_update on public.track_steps for update to authenticated
using (public.is_admin()) with check (public.is_admin());
create policy track_steps_delete on public.track_steps for delete to authenticated
using (public.is_admin());

create policy progress_select on public.disciple_track_progress for select to authenticated
using (public.can_access_disciple(disciple_id));
create policy progress_insert on public.disciple_track_progress for insert to authenticated
with check (public.can_manage_disciple(disciple_id));
create policy progress_update on public.disciple_track_progress for update to authenticated
using (public.can_manage_disciple(disciple_id)) with check (public.can_manage_disciple(disciple_id));
create policy progress_delete on public.disciple_track_progress for delete to authenticated
using (public.can_manage_disciple(disciple_id));

create policy notes_select on public.disciple_notes for select to authenticated
using (public.can_manage_disciple(disciple_id));
create policy notes_insert on public.disciple_notes for insert to authenticated
with check (public.can_manage_disciple(disciple_id) and author_id = (select auth.uid()));
create policy notes_update on public.disciple_notes for update to authenticated
using (author_id = (select auth.uid()) and public.can_manage_disciple(disciple_id))
with check (author_id = (select auth.uid()) and public.can_manage_disciple(disciple_id));
create policy notes_delete on public.disciple_notes for delete to authenticated
using ((author_id = (select auth.uid()) or public.is_admin()) and public.can_manage_disciple(disciple_id));

create policy consents_select on public.consents for select to authenticated
using (public.can_access_disciple(disciple_id));
create policy consents_insert on public.consents for insert to authenticated
with check (public.can_access_disciple(disciple_id));
create policy consents_update on public.consents for update to authenticated
using (public.can_access_disciple(disciple_id)) with check (public.can_access_disciple(disciple_id));
create policy consents_delete on public.consents for delete to authenticated
using (public.can_manage_disciple(disciple_id));

create policy invites_admin_all on public.invites for all to authenticated
using (public.is_admin()) with check (public.is_admin());
create policy invites_generation_select on public.invites for select to authenticated
using (public.has_role(array['lider_geracao']::public.user_role[]) and public.can_access_generation(generation_id));
create policy invites_generation_insert on public.invites for insert to authenticated
with check (
  public.has_role(array['lider_geracao']::public.user_role[])
  and public.can_access_generation(generation_id)
  and role in ('lider_celula', 'discipulo')
  and invited_by = (select auth.uid())
);

-- Fotos privadas. Caminhos: disciples/<uuid>/arquivo, generations/<uuid>/arquivo, cells/<uuid>/arquivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

create or replace function public.can_read_photo(object_name text)
returns boolean
language plpgsql stable security definer
set search_path = ''
as $$
declare
  parts text[] := string_to_array(object_name, '/');
  target uuid;
begin
  if array_length(parts, 1) < 2 then return false; end if;
  target := parts[2]::uuid;
  if public.is_admin() then return true; end if;
  case parts[1]
    when 'disciples' then return public.can_access_disciple(target);
    when 'generations' then return public.can_access_generation(target);
    when 'cells' then return public.can_access_cell(target);
    else return false;
  end case;
exception when invalid_text_representation then return false;
end;
$$;

create or replace function public.can_write_photo(object_name text)
returns boolean
language plpgsql stable security definer
set search_path = ''
as $$
declare
  parts text[] := string_to_array(object_name, '/');
  target uuid;
begin
  if array_length(parts, 1) < 2 then return false; end if;
  target := parts[2]::uuid;
  if public.is_admin() then return true; end if;
  case parts[1]
    when 'disciples' then return public.can_access_disciple(target);
    when 'generations' then return public.can_access_generation(target) and public.has_role(array['lider_geracao']::public.user_role[]);
    when 'cells' then return public.can_manage_cell(target);
    else return false;
  end case;
exception when invalid_text_representation then return false;
end;
$$;

create policy photos_select on storage.objects for select to authenticated
using (bucket_id = 'fotos' and public.can_read_photo(name));
create policy photos_insert on storage.objects for insert to authenticated
with check (bucket_id = 'fotos' and public.can_write_photo(name));
create policy photos_update on storage.objects for update to authenticated
using (bucket_id = 'fotos' and public.can_write_photo(name))
with check (bucket_id = 'fotos' and public.can_write_photo(name));
create policy photos_delete on storage.objects for delete to authenticated
using (bucket_id = 'fotos' and public.can_write_photo(name));

insert into public.track_steps (name, position) values
  ('Encontro com Deus', 1),
  ('Reencontro', 2),
  ('Universidade da Vida (UV)', 3),
  ('Capacitação e Destino (CD)', 4),
  ('Batismo nas águas', 5);

-- O proprietário das funções deve ser um papel privilegiado e sem login.
-- Não conceda service_role ao navegador; ele ignora RLS por definição.
revoke all on function public.can_read_photo(text) from public;
revoke all on function public.can_write_photo(text) from public;
grant execute on function public.can_read_photo(text) to authenticated;
grant execute on function public.can_write_photo(text) to authenticated;
