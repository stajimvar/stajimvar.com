-- BAĞLANTI: AYNI YA DA İLİŞKİLİ MESLEKİ ALAN — GERÇEK ROLLERLE (20270323010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
--
-- Sınanan kural: farklı sektörde ama ilişkili mesleki alandaki öğrenciye
-- istek gider ve kabul edilir; ilgisiz alandakine gitmez; aynı sektör eski
-- kural gibi çalışır; engel varken istek gitmez; baglanti_engeli sebebi
-- doğru söyler.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists bia;

create or replace function bia.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function bia.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

create or replace function bia.yonetici() returns void
language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

grant usage on schema bia to authenticated, anon;
grant execute on all functions in schema bia to authenticated, anon;

begin;

-- Kişiler: A (alan X), B (X ile ilişkili alan Y, farklı sektör),
-- C (X ile ilişkisiz alan Z, farklı sektör), D (A ile aynı sektör, alanı yok).
create temporary table bia_secim on commit drop as
with x as (
  select i.alan_a as x_alan, i.alan_b as y_alan from public.mesleki_alan_iliskileri i limit 1
),
z as (
  select m.id as z_alan from public.mesleki_alanlar m, x
   where m.id not in (x.x_alan, x.y_alan)
     and not exists (select 1 from public.mesleki_alan_iliskileri i
                      where (i.alan_a = least(m.id, x.x_alan) and i.alan_b = greatest(m.id, x.x_alan)))
   limit 1
)
select
  (select department_id from public.bolum_mesleki_alanlari b, x where b.alan_id = x.x_alan limit 1) as dep_x,
  (select department_id from public.bolum_mesleki_alanlari b, x where b.alan_id = x.y_alan limit 1) as dep_y,
  (select department_id from public.bolum_mesleki_alanlari b, z where b.alan_id = z.z_alan limit 1) as dep_z,
  (select id from public.sectors order by sira limit 1) as sek_1,
  (select id from public.sectors order by sira offset 1 limit 1) as sek_2,
  (select id from public.sectors order by sira offset 2 limit 1) as sek_3;

grant select on bia_secim to authenticated;

select bia.ok((select dep_x is not null and dep_y is not null and dep_z is not null
                      and sek_1 is not null and sek_2 is not null and sek_3 is not null from bia_secim),
              'fikstur: iliskili ve iliskisiz alan bolumleri bulundu');

do $$
declare
  s bia_secim%rowtype;
  kisi record;
begin
  select * into s from bia_secim;
  for kisi in
    select * from (values
      ('b1a00001-0000-4000-8000-000000000001'::uuid, 'biatesta', s.dep_x, s.sek_1),
      ('b1a00002-0000-4000-8000-000000000002'::uuid, 'biatestb', s.dep_y, s.sek_2),
      ('b1a00003-0000-4000-8000-000000000003'::uuid, 'biatestc', s.dep_z, s.sek_3),
      ('b1a00004-0000-4000-8000-000000000004'::uuid, 'biatestd', null::uuid, s.sek_1)
    ) v(id, ad, dep, sek)
  loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    values (kisi.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            kisi.id::text || '@ornek.test', '', now(), now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name)
    values (kisi.id, kisi.id::text || '@ornek.test', kisi.ad)
    on conflict (id) do nothing;
    insert into public.social_profiles (profile_id, username, gorunen_ad, department_id, sector_id, yayinda_mi)
    values (kisi.id, kisi.ad, kisi.ad, kisi.dep, kisi.sek, true)
    on conflict (profile_id) do update
      -- Kullanıcı adı kilitli (kimlik_kilidi); satır kendiliğinden açıldıysa adı kalır.
      set gorunen_ad = excluded.gorunen_ad,
          department_id = excluded.department_id, sector_id = excluded.sector_id, yayinda_mi = true;
  end loop;
end $$;

-- A gözünden sebepler.
select bia.kimlik('b1a00001-0000-4000-8000-000000000001');
select bia.ok(public.baglanti_engeli('b1a00002-0000-4000-8000-000000000002') = 'yok',
              'iliskili alan, farkli sektor: baglanti kurulabilir');
select bia.ok(public.baglanti_engeli('b1a00003-0000-4000-8000-000000000003') = 'farkli-alan',
              'iliskisiz alan, farkli sektor: farkli-alan');
select bia.ok(public.baglanti_engeli('b1a00004-0000-4000-8000-000000000004') = 'yok',
              'ayni sektor (eski kural): baglanti kurulabilir');

-- Gönderme ucu.
insert into public.connections (requester_id, addressee_id, durum)
values ('b1a00001-0000-4000-8000-000000000001', 'b1a00002-0000-4000-8000-000000000002', 'bekliyor');
select bia.ok(true, 'iliskili alana istek gitti');

do $$
begin
  insert into public.connections (requester_id, addressee_id, durum)
  values ('b1a00001-0000-4000-8000-000000000001', 'b1a00003-0000-4000-8000-000000000003', 'bekliyor');
  raise exception 'DUSTU  iliskisiz alana istek gitti';
exception when insufficient_privilege then
  raise notice 'GECTI  iliskisiz alana istek reddedildi';
end $$;

-- Kabul ucu: B kabul edebiliyor.
select bia.kimlik('b1a00002-0000-4000-8000-000000000002');
update public.connections set durum = 'kabul'
 where requester_id = 'b1a00001-0000-4000-8000-000000000001'
   and addressee_id = 'b1a00002-0000-4000-8000-000000000002';
select bia.yonetici();
select bia.ok((select durum from public.connections
                where requester_id = 'b1a00001-0000-4000-8000-000000000001'
                  and addressee_id = 'b1a00002-0000-4000-8000-000000000002') = 'kabul',
              'iliskili alandaki istek kabul edildi');

rollback;
drop schema bia cascade;
