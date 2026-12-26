-- KAPANAN İLANIN YÖNLENDİRME HEDEFİ (19 Aralık 2026)
--
-- public.kapanan_ilan_hedefi(text) anonim ziyaretçiye açık (kenar onunla
-- kapanan ilanın adresini ilgili sayfaya 301'liyor). Sınanan:
--   · kapanan ve arşivlenen ilan için şirket adresi + şirketin AÇIK ilan
--     sayısı dönüyor (süresi geçmiş ilan sayılmıyor);
--   · yayındaki ilan, taslak, hiç olmayan kimlik, bozuk girdi ve iki kayda
--     uyan önek BOŞ dönüyor;
--   · anonim rol fonksiyonu çağırabiliyor ama listings'te kapanan ilanı
--     doğrudan göremiyor (satır politikası değişmedi).
--
-- Yerel test veritabanında koşuyor; tek işlem, sonunda ROLLBACK.
-- ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

begin;

create or replace function pg_temp.bekle(kosul boolean, ad text)
returns void language plpgsql as $$
begin
  if not kosul then raise exception 'DUSTU  %', ad; end if;
  raise notice 'GECTI  %', ad;
end $$;

/* Fikstür servis rolüyle: yayında ilan eklemek için (kapali-ilana-basvuru.test.sql ile aynı). */
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (id, name, slug, verified, origin, website_url) values
  ('9e100000-0000-4000-8000-000000000001', 'Hedef Test', 'hedef-test-sirket', true, 'manual', 'https://hedef.test');

/*
  a1000001  kapanacak, İstanbul          → hedef satırı, açık ilan 1
  a1000002  yayında, süresiz             → açık sayılır, kendisi boş döner
  a1000003  yayında, süresi geçmiş       → açık SAYILMAZ
  a1000004  taslak                       → boş
  a1000005  arşiv                        → hedef satırı
  b2000000-...01 ve -...02 aynı önek     → belirsiz, boş
*/
insert into public.listings (id, company_id, title, status, origin, application_method, application_deadline, city, country_code) values
  ('a1000001-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Kapanacak', 'published', 'employer_posted', 'internal', null, 'İstanbul', 'TR'),
  ('a1000002-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Acik', 'published', 'employer_posted', 'internal', null, 'İstanbul', 'TR'),
  ('a1000003-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Suresi gecmis', 'published', 'employer_posted', 'internal', current_date - 1, 'İstanbul', 'TR'),
  ('a1000004-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Taslak', 'draft', 'employer_posted', 'internal', null, 'İstanbul', 'TR'),
  ('a1000005-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Arsiv', 'archived', 'employer_posted', 'internal', null, 'Ankara', 'TR'),
  ('b2000000-0000-4000-8000-000000000001', '9e100000-0000-4000-8000-000000000001', 'Ikiz 1', 'archived', 'employer_posted', 'internal', null, null, 'TR'),
  ('b2000000-0000-4000-8000-000000000002', '9e100000-0000-4000-8000-000000000001', 'Ikiz 2', 'archived', 'employer_posted', 'internal', null, null, 'TR');

update public.listings set status = 'closed' where id = 'a1000001-0000-4000-8000-000000000001';

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('a1000001')) = 1
  and (select sirket_slug from public.kapanan_ilan_hedefi('a1000001')) = 'hedef-test-sirket'
  and (select sirket_acik_ilan from public.kapanan_ilan_hedefi('a1000001')) = 1
  and (select city from public.kapanan_ilan_hedefi('a1000001')) = 'İstanbul',
  'anon: kapanan ilan önekle şirket + açık ilan sayısı (süresi geçen sayılmıyor)');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('A1000001-0000-4000-8000-000000000001')) = 1,
  'anon: tam kimlik (büyük harfle de) çalışıyor');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('a1000005')) = 1,
  'anon: arşivlenen ilan hedef veriyor');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('a1000002')) = 0,
  'anon: yayındaki ilan boş (kenar onu zaten 200 ile açıyor)');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('a1000004')) = 0,
  'anon: taslak boş (var-yok sızmıyor)');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('b2000000')) = 0,
  'anon: iki kayda uyan önek boş');

select pg_temp.bekle(
  (select count(*) from public.kapanan_ilan_hedefi('00000000')) = 0
  and (select count(*) from public.kapanan_ilan_hedefi('x'' or 1=1')) = 0
  and (select count(*) from public.kapanan_ilan_hedefi(null)) = 0,
  'anon: olmayan, bozuk ve boş girdi boş');

select pg_temp.bekle(
  (select count(*) from public.listings where id = 'a1000001-0000-4000-8000-000000000001') = 0,
  'anon: listings satır politikası kapanan ilanı hâlâ göstermiyor');

rollback;
