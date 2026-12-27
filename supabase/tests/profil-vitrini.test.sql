-- PROFİLDE YETENEKLER VE ÖNE ÇIKAN PAYLAŞIM (20270408010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists pvt;

create or replace function pvt.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if coalesce(kosul, false) then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function pvt.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

/* Sorgu beklenen hatayla düşmeli; düşmezse ya da başka hata verirse test düşüyor. */
create or replace function pvt.reddeder(sorgu text, beklenen text, ad text) returns void
language plpgsql as $$
begin
  begin
    execute sorgu;
  exception when others then
    if sqlerrm = beklenen then raise notice 'GECTI  %', ad; return; end if;
    raise exception 'DUSTU  % (baska hata: %)', ad, sqlerrm;
  end;
  raise exception 'DUSTU  % (kabul edildi)', ad;
end $$;

grant usage on schema pvt to authenticated, anon;
grant execute on all functions in schema pvt to authenticated, anon;

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
select ('a2f00001-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'pvt' || n || '@ornek.test', '', now(), now(), now()
  from generate_series(1, 2) n
on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
select ('a2f00001-0000-4000-8000-00000000000' || n)::uuid, 'pvt' || n || '@ornek.test', 'pvttest'
  from generate_series(1, 2) n
on conflict (id) do nothing;
insert into public.student_profiles (id)
select ('a2f00001-0000-4000-8000-00000000000' || n)::uuid from generate_series(1, 2) n
on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, sector_id, yayinda_mi)
select ('a2f00001-0000-4000-8000-00000000000' || n)::uuid, 'pvttest' || chr(96 + n), 'pvttest',
       (select id from public.sectors order by sira limit 1), true
  from generate_series(1, 2) n
on conflict (profile_id) do update set sector_id = excluded.sector_id, yayinda_mi = true;
insert into public.student_skills (student_id, name, level, category)
select 'a2f00001-0000-4000-8000-000000000001', y, 'Beginner', 'General'
  from unnest(array['Excel', 'AutoCAD', 'Python', 'SQL', 'Dikiş', 'Figma', 'Java', 'siktir git']) y;

create temporary table pvt_t (ad text primary key, id uuid) on commit drop;
grant select, insert on pvt_t to authenticated;

/* İkinci kişinin paylaşımı. */
select pvt.kimlik('a2f00001-0000-4000-8000-000000000002');
insert into pvt_t select 'baskasinin', (public.sosyal_paylasim_baslat('a2f0aaaa-0000-4000-8000-000000000002', 'Merhaba', 'baglantilarim')).id;
select public.sosyal_paylasim_tamamla((select id from pvt_t where ad = 'baskasinin'), '[]'::jsonb);

select pvt.kimlik('a2f00001-0000-4000-8000-000000000001');
insert into pvt_t select 'benim', (public.sosyal_paylasim_baslat('a2f0aaaa-0000-4000-8000-000000000001', 'Projem', 'baglantilarim')).id;
insert into pvt_t select 'taslak', (public.sosyal_paylasim_baslat('a2f0aaaa-0000-4000-8000-000000000003', 'Taslak', 'baglantilarim')).id;
select public.sosyal_paylasim_tamamla((select id from pvt_t where ad = 'benim'), '[]'::jsonb);

select pvt.ok(
  (select gorunen_yetenekler = '{}' and one_cikan_post_id is null from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'varsayilan bos: secmeden hicbir yetenek gorunmuyor');

/* ---------------------------------------------------------- yetenekler */
update public.social_profiles set gorunen_yetenekler = array['Excel', 'AutoCAD']
 where profile_id = 'a2f00001-0000-4000-8000-000000000001';
select pvt.ok(
  (select gorunen_yetenekler = array['Excel', 'AutoCAD'] from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'CVdeki yetenekler sirasiyla secildi');

select pvt.reddeder(format('update public.social_profiles set gorunen_yetenekler = %L where profile_id = auth.uid()', d), h, a)
from (values
  ('{Excel,AutoCAD,Python,SQL,Dikiş,Figma,Java}', 'yetenek-en-cok-6', '7 yetenek reddedildi'),
  ('{Excel,Excel}', 'yetenek-tekrar', 'ayni yetenek iki kez reddedildi'),
  ('{Uydurma}', 'yetenek-cvde-yok', 'CVde olmayan yetenek reddedildi'),
  ('{Excel,NULL}', 'yetenek-tekrar', 'bos deger reddedildi'),
  ('{"siktir git"}', 'yetenek-uygunsuz', 'kufurlu yetenek reddedildi')
) v(d, h, a);

delete from public.student_skills where student_id = 'a2f00001-0000-4000-8000-000000000001' and name = 'Excel';
select pvt.ok(
  (select gorunen_yetenekler = array['AutoCAD'] from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'CVden silinen yetenek profilden de kalkti');

/* --------------------------------------------------- one cikan paylasim */
update public.social_profiles set one_cikan_post_id = (select id from pvt_t where ad = 'benim')
 where profile_id = 'a2f00001-0000-4000-8000-000000000001';
select pvt.ok(
  (select one_cikan_post_id = (select id from pvt_t where ad = 'benim') from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'kendi paylasimi one cikti');

select pvt.reddeder(
  format('update public.social_profiles set one_cikan_post_id = %L where profile_id = auth.uid()', t.id),
  'one-cikan-kendi-paylasimin-olmali', 'one cikarilamaz: ' || t.ad)
from pvt_t t where t.ad in ('baskasinin', 'taslak');

/* ------------------------------------------------------- baska kullanici */
select pvt.kimlik('a2f00001-0000-4000-8000-000000000002');
update public.social_profiles set gorunen_yetenekler = '{}', one_cikan_post_id = null
 where profile_id = 'a2f00001-0000-4000-8000-000000000001';
select pvt.ok(
  (select count(*) = 0 from public.student_skills where student_id = 'a2f00001-0000-4000-8000-000000000001'),
  'baskasi CV yeteneklerinin tamamini okuyamiyor');

reset role;
select pvt.ok(
  (select gorunen_yetenekler = array['AutoCAD'] and one_cikan_post_id is not null from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'baskasi profil vitrinini degistiremedi');
select pvt.ok(
  not has_column_privilege('anon', 'public.social_profiles', 'gorunen_yetenekler', 'SELECT'),
  'giris yapmayan yetenekleri okuyamiyor');

delete from public.posts where id = (select id from pvt_t where ad = 'benim');
select pvt.ok(
  (select one_cikan_post_id is null from public.social_profiles
    where profile_id = 'a2f00001-0000-4000-8000-000000000001'),
  'silinen paylasim one cikandan dustu');

rollback;
drop schema pvt cascade;
