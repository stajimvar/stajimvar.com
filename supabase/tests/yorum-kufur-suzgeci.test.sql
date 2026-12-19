-- YORUMLARDA KÜFÜR SÜZGECİ (20270329030000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
-- Örnekler tests/yorum-kufur-suzgeci.test.mjs ile aynı.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists ykf;

create or replace function ykf.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

select ykf.ok(public.uygunsuz_metin_mi(x), 'engellenir: ' || x)
from unnest(array[
  'siktir git',
  'Ananı sikerim',
  'orospu çocuğu',
  'amk ya',
  'AQ',
  'göt herif',
  'Salak mısın',
  'yavşak',
  'fuck this',
  'tam bir s1kt1r',
  'gerizekalı',
  'pezevenk',
  'sakso',
  'domalt'
]) x;

select ykf.ok(not public.uygunsuz_metin_mi(x), 'serbest: ' || x)
from unnest(array[
  'Çok güzel olmuş, tebrikler!',
  'Şikâyet ettim ama dönüş yok',
  'Bugün çok sikildim',
  'sıkça soruluyor',
  'I got the offer at 8am',
  '5G projesi',
  'Read the book',
  'She seeks interns',
  'Zekalı bir çözüm',
  'Analiz raporu hazır',
  'Saksofon çalıyorum',
  'Sikke koleksiyonu',
  'Ama bence de öyle',
  'Bob ile konuştum'
]) x;

select ykf.ok(
  pg_get_functiondef('sosyal_gizli.yorum_kontrol()'::regprocedure) like '%uygunsuz_metin_mi%',
  'yorum kapisi suzgeci cagiriyor');

select ykf.ok(
  (select count(*) from pg_trigger
    where (tgname = 'mesaj_metin_kontrol_tg' and tgrelid = 'public.mesajlar'::regclass)
       or (tgname = 'paylasim_metin_kontrol_tg' and tgrelid = 'public.posts'::regclass)) = 2,
  'mesaj ve paylasim tetikleyicileri kurulu');

select ykf.ok(
  exists (select 1 from pg_trigger
           where tgname = 'deneyim_metin_kontrol_tg' and tgrelid = 'public.sirket_deneyimleri'::regclass),
  'sirket deneyimi tetikleyicisi kurulu');

-- Yönetici olmayan ad düzeltemez.
do $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);
  perform public.yonetim_ad_duzelt('00000000-0000-4000-8000-0000000000aa', 'Ali Veli');
  raise exception 'DUSTU  yonetici olmayan ad duzeltti';
exception when insufficient_privilege then
  raise notice 'GECTI  yonetici olmayan ad duzeltemedi';
end $$;
reset role;

drop schema ykf cascade;
