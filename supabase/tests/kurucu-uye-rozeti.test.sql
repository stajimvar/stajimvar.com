-- KURUCU ÜYE ROZETİ — GERÇEK ROLLERLE (20270321010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
--
-- Sınanan kural: kulübe katılan ilk 50 öğrenci rozet alır; 50 aşılmaz;
-- ayrılan rozetini korur, yerine 51. geçmez; şirket sayfası kontenjan
-- yemez; rozeti yalnız kişinin kendisi ve kulüp üyeleri görür; anonim
-- hiçbir şey görmez ve kurucu_durumum() çağıramaz.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists ku;

create or replace function ku.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function ku.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

create or replace function ku.anonim() returns void
language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

create or replace function ku.no(i int) returns uuid
language sql immutable as $$
  select ('c0' || lpad(i::text, 6, '0') || '-0000-4000-8000-000000000000')::uuid
$$;

grant usage on schema ku to authenticated, anon;
grant execute on all functions in schema ku to authenticated, anon;

begin;

insert into public.sectors (id, slug, ad, sira, aktif) values
  ('c0000000-0000-4000-8000-0000000000a1', 'kurucu-testi-a', 'Kurucu Testi A', 9001, true),
  ('c0000000-0000-4000-8000-0000000000b1', 'kurucu-testi-b', 'Kurucu Testi B', 9002, true)
on conflict (id) do nothing;

insert into public.companies (id, name, slug, verified) values
  ('c00000cc-0000-4000-8000-0000000000cc', 'Kurucu Testi Sirketi', 'kurucu-testi-sirketi', true)
on conflict (id) do nothing;

-- 53 kişi: 1..52 öğrenci, 53 şirket sayfası.
do $$
declare
  i int;
  k uuid;
begin
  for i in 1..53 loop
    k := ku.no(i);
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    values (k, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            k::text || '@ornek.test', '', now(), now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name)
    values (k, k::text || '@ornek.test', 'Kurucu ' || i)
    on conflict (id) do nothing;
    -- Şirket sayfasını yalnız şirket sahibi açabilir (sosyal_gizli.sirket_sayfasi_kilidi).
    if i = 53 then
      insert into public.company_members (company_id, user_id, is_owner, recruiter_role)
      values ('c00000cc-0000-4000-8000-0000000000cc', k, true, 'Owner')
      on conflict do nothing;
    end if;
    insert into public.social_profiles (profile_id, username, sirket_id)
    -- Kullanıcı adı yalnız a-z (social_profiles_username_harf).
    values (k, 'kurucutest' || chr(97 + i / 26) || chr(97 + i % 26),
            case when i = 53 then 'c00000cc-0000-4000-8000-0000000000cc'::uuid else null end)
    -- Satır profil kaydıyla kendiliğinden açılmış olabilir: şirket bağı yine yazılsın.
    on conflict (profile_id) do update set sirket_id = excluded.sirket_id;
  end loop;
end $$;

-- Rozet yalnız kişinin kendi alanının kulübünde (20270413010000): iki sınama
-- bölümü A ve B kulüplerine eşleniyor, 1..53 A bölümünde.
create temporary table ku_b on commit drop as
  select department_id, row_number() over (order by department_id) n
    from (select distinct department_id from public.department_sectors) d limit 2;
delete from public.department_sectors where department_id in (select department_id from ku_b);
insert into public.department_sectors (department_id, sector_id)
select department_id, case n when 1 then 'c0000000-0000-4000-8000-0000000000a1'::uuid
                             else 'c0000000-0000-4000-8000-0000000000b1'::uuid end from ku_b;
set local session_replication_role = replica;
update public.social_profiles set department_id = (select department_id from ku_b where n = 1)
 where username like 'kurucutest%';
set local session_replication_role = origin;

-- Önce şirket sayfası katılıyor: kontenjan yememeli.
insert into public.community_members (sector_id, profile_id, katilma_ani)
values ('c0000000-0000-4000-8000-0000000000a1', ku.no(53), now() - interval '1 day');

-- Sonra 51 öğrenci sırayla.
do $$
declare i int;
begin
  for i in 1..51 loop
    insert into public.community_members (sector_id, profile_id, katilma_ani)
    values ('c0000000-0000-4000-8000-0000000000a1', ku.no(i), now() + make_interval(secs => i));
  end loop;
end $$;

select ku.ok((select sirket_id from public.social_profiles where profile_id = ku.no(53)) is not null,
             'fikstur: 53 sirket sayfasi');
select ku.ok((select count(*) from public.kurucu_uyeler
               where sector_id = 'c0000000-0000-4000-8000-0000000000a1') = 50,
             'ilk 50 ogrenci rozet aldi, 50 asilmadi');
select ku.ok(not exists (select 1 from public.kurucu_uyeler where profile_id = ku.no(53)),
             'sirket sayfasi kontenjan yemedi');
select ku.ok(not exists (select 1 from public.kurucu_uyeler where profile_id = ku.no(51)),
             '51. ogrenci rozet almadi');
select ku.ok((select sira from public.kurucu_uyeler where profile_id = ku.no(1)) = 1,
             'ilk katilan sira 1');

-- 1. kişi ayrılıyor: rozet kalıyor; yer açıldı diye 52. katılınca da verilmiyor.
delete from public.community_members
 where sector_id = 'c0000000-0000-4000-8000-0000000000a1' and profile_id = ku.no(1);
insert into public.community_members (sector_id, profile_id)
values ('c0000000-0000-4000-8000-0000000000a1', ku.no(52));
select ku.ok(exists (select 1 from public.kurucu_uyeler where profile_id = ku.no(1)),
             'ayrilan kurucu rozetini korudu');
select ku.ok(not exists (select 1 from public.kurucu_uyeler where profile_id in (ku.no(51), ku.no(52))),
             'yer acildi diye 51./52. kurucu olmadi');

-- Ayrılan kurucu geri dönüyor: ikinci satır yok, sıra aynı.
insert into public.community_members (sector_id, profile_id)
values ('c0000000-0000-4000-8000-0000000000a1', ku.no(1));
select ku.ok((select count(*) from public.kurucu_uyeler where profile_id = ku.no(1)) = 1
             and (select sira from public.kurucu_uyeler where profile_id = ku.no(1)) = 1,
             'geri donen kurucunun sirasi degismedi');

-- Başka alanın kulübüne katılan üye oluyor, rozet almıyor.
insert into public.community_members (sector_id, profile_id)
values ('c0000000-0000-4000-8000-0000000000b1', ku.no(2));
select ku.ok(not exists (select 1 from public.kurucu_uyeler
                          where sector_id = 'c0000000-0000-4000-8000-0000000000b1' and profile_id = ku.no(2)),
             'baska alanin kulubunde rozet yok');
set local session_replication_role = replica;
update public.social_profiles set department_id = (select department_id from ku_b where n = 2)
 where profile_id = ku.no(52);
set local session_replication_role = origin;

-- B kulübü: ayrı kontenjan.
insert into public.community_members (sector_id, profile_id)
values ('c0000000-0000-4000-8000-0000000000b1', ku.no(52));
select ku.ok((select sira from public.kurucu_uyeler
               where sector_id = 'c0000000-0000-4000-8000-0000000000b1' and profile_id = ku.no(52)) = 1,
             'her kulubun kendi kontenjani var');

-- GÖRÜNÜRLÜK — 52 hem A hem B üyesi.
select ku.kimlik(ku.no(52));
select ku.ok((select count(*) from public.kurucu_uyeler
               where sector_id = 'c0000000-0000-4000-8000-0000000000a1') = 50,
             'kulup uyesi kulubun kurucularini gorur');
select ku.ok((select kurucu_miyim from public.kurucu_durumum()
               where sector_id = 'c0000000-0000-4000-8000-0000000000b1'),
             'kurucu_durumum kendi rozetini soyluyor');
select ku.ok(not (select kontenjan_acik from public.kurucu_durumum()
                   where sector_id = 'c0000000-0000-4000-8000-0000000000a1'),
             'dolu kulupte kontenjan kapali');
select ku.ok((select kontenjan_acik from public.kurucu_durumum()
               where sector_id = 'c0000000-0000-4000-8000-0000000000b1'),
             'bos kulupte kontenjan acik');

-- 53 yalnız A üyesi: B kurucularını göremez, rozet yazamaz.
select ku.kimlik(ku.no(53));
select ku.ok(not exists (select 1 from public.kurucu_uyeler
                          where sector_id = 'c0000000-0000-4000-8000-0000000000b1'),
             'uye olmayan baska kulubun kurucularini goremez');
do $$
begin
  insert into public.kurucu_uyeler (sector_id, profile_id, sira)
  values ('c0000000-0000-4000-8000-0000000000b1', ku.no(53), 2);
  raise exception 'DUSTU  istemci rozet yazabildi';
exception when insufficient_privilege then
  raise notice 'GECTI  istemci rozet yazamaz';
end $$;

-- Anonim: tablo ve fonksiyon kapalı.
select ku.anonim();
do $$
begin
  perform 1 from public.kurucu_uyeler limit 1;
  raise exception 'DUSTU  anonim rozet tablosunu okudu';
exception when insufficient_privilege then
  raise notice 'GECTI  anonim tabloyu okuyamaz';
end $$;
do $$
begin
  perform * from public.kurucu_durumum();
  raise exception 'DUSTU  anonim kurucu_durumum cagirdi';
exception when insufficient_privilege then
  raise notice 'GECTI  anonim kurucu_durumum cagiramaz';
end $$;

rollback;
drop schema ku cascade;
