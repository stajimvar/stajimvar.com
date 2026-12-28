-- KULÜPLER HERKESE AÇIK (20270413010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists kha;

create or replace function kha.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if coalesce(kosul, false) then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function kha.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

/* Sorgu beklenen hatayla düşmeli; düşmezse ya da başka hata verirse test düşüyor. */
create or replace function kha.reddeder(sorgu text, beklenen text, ad text) returns void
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

grant usage on schema kha to authenticated, anon;
grant execute on all functions in schema kha to authenticated, anon;

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
select ('a3f00002-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'kha' || n || '@ornek.test', '', now(), now(), now()
  from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
select ('a3f00002-0000-4000-8000-00000000000' || n)::uuid, 'kha' || n || '@ornek.test', 'khatest'
  from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.student_profiles (id)
select ('a3f00002-0000-4000-8000-00000000000' || n)::uuid from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, department_id, sector_id, yayinda_mi)
select ('a3f00002-0000-4000-8000-00000000000' || n)::uuid, 'khatest' || chr(96 + n), 'khatest',
       (select min(department_id::text)::uuid from public.bolum_mesleki_alanlari group by alan_id order by alan_id
         limit 1 offset case when n = 4 then 1 else 0 end),
       (select id from public.sectors order by sira limit 1 offset case when n = 4 then 1 else 0 end), true
  from generate_series(1, 4) n
on conflict (profile_id) do update set department_id = excluded.department_id, sector_id = excluded.sector_id, yayinda_mi = true;

create temporary table kha_k (ad text primary key, id uuid) on commit drop;
insert into kha_k
select 'kendi', sosyal_gizli.uygun_alan('a3f00002-0000-4000-8000-000000000001');
insert into kha_k
select 'baska', (select id from public.sectors
                  where aktif and id is distinct from (select id from kha_k where ad = 'kendi') order by sira limit 1);
grant select on kha_k to authenticated;
select kha.ok((select count(*) from kha_k where id is not null) = 2, 'hazirlik: kendi alani ve baska kulup');

/* 2 numara baska kulubun uyesi; orada bir paylasimi var. */
insert into public.community_members (sector_id, profile_id)
select id, 'a3f00002-0000-4000-8000-000000000002' from kha_k where ad = 'baska';
insert into public.posts (id, author_id, aciklama, kitle, kulup_id, durum)
select 'a3f00002-0000-4000-8000-0000000000a1', 'a3f00002-0000-4000-8000-000000000002', 'selam', 'kulup', id, 'hazir'
  from kha_k where ad = 'baska';

select kha.kimlik('a3f00002-0000-4000-8000-000000000001');
select kha.ok((select count(*) from public.posts where id = 'a3f00002-0000-4000-8000-0000000000a1') = 0,
              'katilmadan kulup paylasimi gorunmuyor');
select public.sosyal_topluluga_katil(id) from kha_k;
select public.sosyal_topluluga_katil(id) from kha_k;
select kha.ok((select count(*) from public.sosyal_topluluklar() where uye_miyim) = 2,
              'bolumu uymayan kulube de katiliyor, iki uyelik, tekrar cagri zararsiz');
select kha.ok((select count(*) from public.posts where id = 'a3f00002-0000-4000-8000-0000000000a1') = 1,
              'katilinca kulup paylasimini goruyor');
select kha.reddeder('select public.sosyal_topluluga_katil(gen_random_uuid())', 'Kulüp bulunamadı.', 'olmayan kulube katilinmaz');
select public.sosyal_topluluktan_ayril(id) from kha_k where ad = 'baska';
select kha.ok((select count(*) from public.posts where id = 'a3f00002-0000-4000-8000-0000000000a1') = 0,
              'ayrilinca yeniden gormuyor');

select set_config('role', 'postgres', true);
select kha.ok((select count(*) from public.kurucu_uyeler k join kha_k on kha_k.id = k.sector_id
                where k.profile_id = 'a3f00002-0000-4000-8000-000000000001' and kha_k.ad = 'baska') = 0,
              'baska alanin kulubunde kurucu rozeti yok');
select kha.ok((select count(*) from public.kurucu_uyeler k join kha_k on kha_k.id = k.sector_id
                where k.profile_id = 'a3f00002-0000-4000-8000-000000000001' and kha_k.ad = 'kendi') = 1,
              'kendi alaninda kurucu rozeti var');

set local session_replication_role = replica;
update public.social_profiles set resmi_mi = true where profile_id = 'a3f00002-0000-4000-8000-000000000003';
set local session_replication_role = origin;
select kha.kimlik('a3f00002-0000-4000-8000-000000000003');
/* Resmî hesap her kulübe girer ve paylaşır (20270415010000); rozet almaz. */
select public.sosyal_topluluga_katil(id) from kha_k;
select kha.ok((select count(*) from public.sosyal_topluluklar() where uye_miyim) = 2, 'resmi hesap her kulube katiliyor');
insert into public.posts (id, author_id, aciklama, kitle, kulup_id, durum)
select 'a3f00002-0000-4000-8000-0000000000a2', 'a3f00002-0000-4000-8000-000000000003', 'hos geldin', 'kulup', id, 'hazir'
  from kha_k where ad = 'baska';
select kha.kimlik('a3f00002-0000-4000-8000-000000000002');
select kha.ok((select count(*) from public.posts where id = 'a3f00002-0000-4000-8000-0000000000a2') = 1,
              'uye resmi hesabin kulup paylasimini goruyor');
select kha.kimlik('a3f00002-0000-4000-8000-000000000004');
select public.sosyal_topluluktan_ayril(id) from kha_k;
select kha.ok((select count(*) from public.posts where id = 'a3f00002-0000-4000-8000-0000000000a2') = 0,
              'uye olmayan resmi hesabin kulup paylasimini gormuyor');
select set_config('role', 'postgres', true);
select kha.ok((select count(*) from public.kurucu_uyeler
                where profile_id = 'a3f00002-0000-4000-8000-000000000003') = 0, 'resmi hesaba kurucu rozeti yok');

/* Şirket sayfası hâlâ giremez. */
set local session_replication_role = replica;
update public.social_profiles set resmi_mi = false, sirket_id = gen_random_uuid()
 where profile_id = 'a3f00002-0000-4000-8000-000000000003';
set local session_replication_role = origin;
select kha.kimlik('a3f00002-0000-4000-8000-000000000003');
select kha.reddeder(format('select public.sosyal_topluluga_katil(%L)', id),
  'Kulüplere yalnız öğrenci profiliyle katılabilirsin.', 'sirket sayfasi katilamaz') from kha_k where ad = 'kendi';

select set_config('role', 'postgres', true);
select kha.ok(not has_function_privilege('anon', 'public.sosyal_topluluga_katil(uuid)', 'execute'),
              'giris yapmayan katilamaz');
rollback;
drop schema kha cascade;
