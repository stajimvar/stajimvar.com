-- YAZI PAYLAŞIMI (20270327010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
-- Sınanan kural: fotoğrafsız paylaşım metinle (1..280) yayına çıkar;
-- boş ya da 280'i aşan metin reddedilir; fotoğraflı kural değişmedi.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists yzp;

create or replace function yzp.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function yzp.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

grant usage on schema yzp to authenticated, anon;
grant execute on all functions in schema yzp to authenticated, anon;

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
values ('a2e00001-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', 'yzp@ornek.test', '', now(), now(), now())
on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
values ('a2e00001-0000-4000-8000-000000000001', 'yzp@ornek.test', 'yzptest')
on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, sector_id, yayinda_mi)
values ('a2e00001-0000-4000-8000-000000000001', 'yzptest', 'yzptest',
        (select id from public.sectors order by sira limit 1), true)
on conflict (profile_id) do update
  set sector_id = excluded.sector_id, yayinda_mi = true;

select yzp.kimlik('a2e00001-0000-4000-8000-000000000001');

create temporary table yzp_t on commit drop as
select (public.sosyal_paylasim_baslat('a2e0aaaa-0000-4000-8000-000000000001', 'Merhaba dünya', 'baglantilarim')).id as id;

select yzp.ok(
  (public.sosyal_paylasim_tamamla((select id from yzp_t), '[]'::jsonb)).durum = 'hazir',
  'metinli fotografsiz paylasim yayina cikti');

do $$
declare p uuid;
begin
  p := (public.sosyal_paylasim_baslat('a2e0aaaa-0000-4000-8000-000000000002', repeat('a', 281), 'baglantilarim')).id;
  perform public.sosyal_paylasim_tamamla(p, '[]'::jsonb);
  raise exception 'DUSTU  281 karakter kabul edildi';
exception when others then
  if sqlerrm = 'yazi-280' then raise notice 'GECTI  281 karakter reddedildi';
  else raise; end if;
end $$;

do $$
declare p uuid;
begin
  p := (public.sosyal_paylasim_baslat('a2e0aaaa-0000-4000-8000-000000000003', '   ', 'baglantilarim')).id;
  perform public.sosyal_paylasim_tamamla(p, '[]'::jsonb);
  raise exception 'DUSTU  bos yazi kabul edildi';
exception when others then
  if sqlerrm = 'yazi-bos' then raise notice 'GECTI  bos yazi reddedildi';
  else raise; end if;
end $$;

do $$
declare p uuid;
begin
  p := (public.sosyal_paylasim_baslat('a2e0aaaa-0000-4000-8000-000000000004', 'on bir', 'baglantilarim')).id;
  perform public.sosyal_paylasim_tamamla(p, (select jsonb_agg(jsonb_build_object('sira', g, 'storage_path', 'x')) from generate_series(1, 11) g));
  raise exception 'DUSTU  11 fotograf kabul edildi';
exception when others then
  if sqlerrm = 'fotograf-sayisi-1-10' then raise notice 'GECTI  11 fotograf reddedildi';
  else raise; end if;
end $$;

-- Küfür süzgeci (20270329040000): küfürlü yazı paylaşımı açılamıyor.
do $$
begin
  perform public.sosyal_paylasim_baslat('a2e0aaaa-0000-4000-8000-000000000005', 'siktir git', 'baglantilarim');
  raise exception 'DUSTU  kufurlu paylasim acildi';
exception when others then
  if sqlerrm = 'paylasim-uygunsuz' then raise notice 'GECTI  kufurlu paylasim reddedildi';
  else raise; end if;
end $$;

-- Mevcut paylaşımın açıklaması küfürle değiştirilemiyor.
do $$
begin
  update public.posts set aciklama = 'orospu' where id = (select id from yzp_t);
  raise exception 'DUSTU  aciklama kufurle degisti';
exception when others then
  if sqlerrm = 'paylasim-uygunsuz' then raise notice 'GECTI  kufurlu aciklama reddedildi';
  else raise; end if;
end $$;

rollback;
drop schema yzp cascade;
