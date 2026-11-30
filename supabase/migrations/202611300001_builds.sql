begin;

create table public.tacet_builds (
  character_id integer primary key check (character_id > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  revision uuid not null default gen_random_uuid()
);

create table public.tacet_catalog_metadata (
  key text primary key check (left(key, 1) = '_'),
  content jsonb not null
);

alter table public.tacet_builds enable row level security;
alter table public.tacet_catalog_metadata enable row level security;
revoke all on public.tacet_builds, public.tacet_catalog_metadata from public, anon, authenticated;

create function public.tacet_catalog() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(key, content), '{}'::jsonb)
  from (
    select character_id::text as key, content from public.tacet_builds
    union all select key, content from public.tacet_catalog_metadata
  ) as catalog;
$$;

create function public.tacet_editor_snapshot() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'builds', public.tacet_catalog(),
    'revisions', coalesce(jsonb_object_agg(character_id, revision), '{}'::jsonb)
  ) from public.tacet_builds;
$$;

create function public.tacet_publish_build(p_id integer, p_expected uuid, p_content jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  published_revision uuid;
begin
  if p_expected is null then
    insert into public.tacet_builds (character_id, content) values (p_id, p_content)
    on conflict (character_id) do nothing returning revision into published_revision;
  else
    update public.tacet_builds set content = p_content, revision = gen_random_uuid()
    where character_id = p_id and revision = p_expected returning revision into published_revision;
  end if;
  return published_revision;
end;
$$;

create function public.tacet_import_catalog(p_catalog jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.tacet_builds (character_id, content)
  select key::integer, value from jsonb_each(p_catalog) where key ~ '^[1-9][0-9]*$'
  on conflict (character_id) do nothing;

  insert into public.tacet_catalog_metadata (key, content)
  select key, value from jsonb_each(p_catalog) where left(key, 1) = '_'
  on conflict (key) do nothing;
end;
$$;

revoke all on function public.tacet_catalog(), public.tacet_editor_snapshot(),
  public.tacet_publish_build(integer, uuid, jsonb), public.tacet_import_catalog(jsonb)
  from public, anon, authenticated;
grant execute on function public.tacet_catalog() to anon, authenticated, service_role;
grant execute on function public.tacet_editor_snapshot(),
  public.tacet_publish_build(integer, uuid, jsonb), public.tacet_import_catalog(jsonb) to service_role;

commit;
