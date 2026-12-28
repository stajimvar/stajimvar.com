-- ORTAK KULÜP DE TANIŞIKLIK SAYILIYOR (20270418010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
-- A ile C: alanları ilişkisiz, sektörleri farklı. Ortak kulüp yokken ne
-- bağlantı ne mesaj isteği; ortak kulüple ikisi de açık.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists okt;

create or replace function okt.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function okt.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

create or replace function okt.yonetici() returns void
language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

grant usage on schema okt to authenticated, anon;
grant execute on all functions in schema okt to authenticated, anon;

begin;

-- Kişiler: A (alan X), B (X ile ilişkili alan Y, farklı sektör),
-- C (X ile ilişkisiz alan Z, farklı sektör), D (A ile aynı sektör, alanı yok).
create temporary table okt_secim on commit drop as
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

grant select on okt_secim to authenticated;

select okt.ok((select dep_x is not null and dep_y is not null and dep_z is not null
                      and sek_1 is not null and sek_2 is not null and sek_3 is not null from okt_secim),
              'fikstur: iliskili ve iliskisiz alan bolumleri bulundu');

do $$
declare
  s okt_secim%rowtype;
  kisi record;
begin
  select * into s from okt_secim;
  for kisi in
    select * from (values
      ('0c1b0001-0000-4000-8000-000000000001'::uuid, 'okttesta', s.dep_x, s.sek_1),
      ('0c1b0002-0000-4000-8000-000000000002'::uuid, 'okttestb', s.dep_y, s.sek_2),
      ('0c1b0003-0000-4000-8000-000000000003'::uuid, 'okttestc', s.dep_z, s.sek_3),
      ('0c1b0004-0000-4000-8000-000000000004'::uuid, 'okttestd', null::uuid, s.sek_1)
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

create function pg_temp.kisi(n int) returns uuid language sql immutable as
$$ select ('0c1b000' || n || '-0000-4000-8000-00000000000' || n)::uuid $$;
grant execute on function pg_temp.kisi(int) to authenticated;

create or replace function okt.reddeder(sorgu text, beklenen text, ad text) returns void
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
grant execute on function okt.reddeder(text, text, text) to authenticated;

delete from public.community_members where profile_id in (pg_temp.kisi(1), pg_temp.kisi(3));

-- 1) Ne alan ne kulüp ortak
select okt.kimlik(pg_temp.kisi(1));
select okt.ok(public.baglanti_engeli(pg_temp.kisi(3)) = 'farkli-alan', 'ortak kulup yok: baglanti yok');
select okt.ok(not public.mesaj_istegi_acik_mi(pg_temp.kisi(3)), 'ortak kulup yok: mesaj dugmesi yok');
select okt.reddeder(format('select public.mesaj_gonder(%L, %L)', pg_temp.kisi(3), 'merhaba'), 'farkli-alan',
  'ortak kulup yok: mesaj istegi gitmiyor');

-- 2) İlişkili alan bugünkü gibi
select okt.ok(public.mesaj_istegi_acik_mi(pg_temp.kisi(2)), 'iliskili alan: mesaj acik');
select okt.ok((public.mesaj_gonder(pg_temp.kisi(2), 'merhaba')).id is not null, 'iliskili alana mesaj istegi gitti');

-- 3) Yalnız biri üyeyse yetmiyor, ikisi de üyeyse yetiyor
select okt.yonetici();
insert into public.community_members (sector_id, profile_id)
select id, pg_temp.kisi(1) from public.sectors where slug = 'kulup-sinema';
select okt.kimlik(pg_temp.kisi(1));
select okt.ok(public.baglanti_engeli(pg_temp.kisi(3)) = 'farkli-alan', 'yalniz biri uye: baglanti yok');
select okt.yonetici();
insert into public.community_members (sector_id, profile_id)
select id, pg_temp.kisi(3) from public.sectors where slug = 'kulup-sinema';
select okt.kimlik(pg_temp.kisi(1));
select okt.ok(public.baglanti_engeli(pg_temp.kisi(3)) = 'yok', 'ortak kulup: baglanti kurulabilir');
select okt.ok(public.mesaj_istegi_acik_mi(pg_temp.kisi(3)), 'ortak kulup: mesaj acik');
select okt.ok((public.mesaj_gonder(pg_temp.kisi(3), 'merhaba')).id is not null, 'ortak kulup: mesaj istegi gitti');
insert into public.connections (requester_id, addressee_id, durum)
values (pg_temp.kisi(1), pg_temp.kisi(3), 'bekliyor');
select okt.kimlik(pg_temp.kisi(3));
update public.connections set durum = 'kabul'
 where requester_id = pg_temp.kisi(1) and addressee_id = pg_temp.kisi(3);
select okt.yonetici();
select okt.ok((select durum = 'kabul' from public.connections
                where requester_id = pg_temp.kisi(1) and addressee_id = pg_temp.kisi(3)), 'ortak kulup: istek kabul edildi');
select okt.ok((select durum = 'istek' from public.sohbetler
                where pg_temp.kisi(1) in (kisi_a, kisi_b) and pg_temp.kisi(3) in (kisi_a, kisi_b)),
  'ilk mesaj istek olarak dustu');

-- 4) Kulüpten ayrılınca süren sohbet kesilmiyor
delete from public.community_members where profile_id = pg_temp.kisi(3);
select okt.kimlik(pg_temp.kisi(3));
select okt.ok((public.mesaj_gonder(pg_temp.kisi(1), 'selam')).id is not null, 'kulupten ayrilinca sohbet suruyor');

-- 5) Resmî hesap ortak kulüp sayılmıyor, mesajı bugünkü gibi açık
select okt.yonetici();
insert into public.community_members (sector_id, profile_id)
select id, pg_temp.kisi(4) from public.sectors where slug = 'kulup-sinema' on conflict do nothing;
set local session_replication_role = replica;
update public.social_profiles set resmi_mi = true, sector_id = null, department_id = null where profile_id = pg_temp.kisi(4);
set local session_replication_role = origin;
select okt.kimlik(pg_temp.kisi(1));
select okt.ok(public.baglanti_engeli(pg_temp.kisi(4)) <> 'yok', 'resmi hesapla ortak kulup tanisiklik degil');
select okt.ok(public.mesaj_istegi_acik_mi(pg_temp.kisi(4)), 'resmi hesaba yazilabiliyor');

-- 6) Engel her şeyin önünde
select okt.yonetici();
insert into public.blocks (blocker_id, blocked_id) values (pg_temp.kisi(3), pg_temp.kisi(1));
select okt.kimlik(pg_temp.kisi(1));
select okt.ok(not public.mesaj_istegi_acik_mi(pg_temp.kisi(3)), 'engel: mesaj kapali');

select okt.yonetici();
select okt.ok(not has_function_privilege('anon', 'public.mesaj_istegi_acik_mi(uuid)', 'execute')
          and not has_function_privilege('authenticated', 'sosyal_gizli.ortak_kulupte(uuid)', 'execute'),
  'yardimcilar disariya kapali');

rollback;
drop schema okt cascade;
