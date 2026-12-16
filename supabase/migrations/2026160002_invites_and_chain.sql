-- Acesso do discípulo à cadeia de liderança e aceite de convites.
-- O próprio discípulo continua vendo somente o próprio cadastro; a função
-- devolve apenas identificador, nome, foto e vínculo para montar o caminho.

create or replace function public.is_descendant_of(ancestor uuid, target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  with recursive lineage as (
    select d.id, d.leader_id from public.disciples d where d.id = target
    union all
    select d.id, d.leader_id
    from public.disciples d
    join lineage l on d.id = l.leader_id
  )
  select exists (select 1 from lineage where id = ancestor);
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
        or (p.role = 'lider_celula' and (p.cell_id = d.cell_id or exists (select 1 from ancestry a where a.id = me.id)))
        or d.profile_id = p.id
      )
  );
$$;

create or replace function public.get_leader_chain(target uuid)
returns table (
  id uuid,
  full_name text,
  avatar_path text,
  leader_id uuid,
  generation_id uuid,
  profile_id uuid
)
language sql stable security definer
set search_path = ''
as $$
  with recursive chain as (
    select d.id, d.full_name, d.avatar_path, d.leader_id, d.generation_id, d.profile_id
    from public.disciples d
    where d.id = target
      and (
        public.is_admin()
        or public.is_descendant_of(d.id, (
          select me.id from public.disciples me
          where me.profile_id = (select auth.uid())
          limit 1
        ))
        or exists (select 1 from public.disciples me where me.profile_id = (select auth.uid()) and me.id = d.id)
      )
    union all
    select parent.id, parent.full_name, parent.avatar_path, parent.leader_id, parent.generation_id, parent.profile_id
    from public.disciples parent
    join chain child on parent.id = child.leader_id
  )
  select * from chain;
$$;

create or replace function public.accept_invite(p_token text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  invite_record public.invites%rowtype;
  user_email text;
begin
  if p_token is null or char_length(p_token) < 8 then
    raise exception 'Convite inválido.';
  end if;

  select email into user_email from auth.users where id = (select auth.uid());
  if user_email is null then
    raise exception 'Entre com a conta criada pelo convite antes de ativá-lo.';
  end if;

  select * into invite_record
  from public.invites
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and lower(email) = lower(user_email)
    and status = 'aprovado'
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Convite inválido, expirado ou já utilizado.';
  end if;

  update public.profiles
  set approval_status = 'aprovado',
      role = invite_record.role,
      generation_id = invite_record.generation_id,
      cell_id = invite_record.cell_id,
      updated_at = now()
  where id = (select auth.uid());

  update public.invites
  set status = 'aceito', responded_at = now()
  where id = invite_record.id;
end;
$$;

revoke all on function public.get_leader_chain(uuid) from public;
revoke all on function public.accept_invite(text) from public;
grant execute on function public.get_leader_chain(uuid) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
