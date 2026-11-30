begin;

create table public.tacet_home_banners (
  id boolean primary key default true check (id),
  banners jsonb check (jsonb_typeof(banners) = 'array' and jsonb_array_length(banners) <= 3),
  revision uuid
);
insert into public.tacet_home_banners (id) values (true);
alter table public.tacet_home_banners enable row level security;
revoke all on public.tacet_home_banners from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tacet-banners', 'tacet-banners', true, 512000, array['image/webp']);

create function public.tacet_public_banners() returns jsonb
language sql stable security definer set search_path = ''
as $$ select banners from public.tacet_home_banners where id; $$;

create function public.tacet_banner_snapshot() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('banners', banners, 'revision', revision)
  from public.tacet_home_banners where id;
$$;

create function public.tacet_publish_banners(p_expected uuid, p_banners jsonb) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare published uuid;
begin
  update public.tacet_home_banners set banners = p_banners, revision = gen_random_uuid()
  where id and revision is not distinct from p_expected returning revision into published;
  return published;
end;
$$;

revoke all on function public.tacet_public_banners(), public.tacet_banner_snapshot(),
  public.tacet_publish_banners(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.tacet_public_banners() to anon, authenticated, service_role;
grant execute on function public.tacet_banner_snapshot(),
  public.tacet_publish_banners(uuid, jsonb) to service_role;

commit;
