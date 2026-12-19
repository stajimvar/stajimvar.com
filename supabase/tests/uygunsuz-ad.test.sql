-- UYGUNSUZ AD ENGELİ (20270326010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
-- Örnekler tests/uygunsuz-ad.test.mjs ile aynı: istemci ve sunucu aynı
-- kararı vermeli.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists uad;

create or replace function uad.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

select uad.ok(public.uygunsuz_ad_mi(x), 'engellenir: ' || x)
from unnest(array[
  'alekssandr siksallandır', 'Ali Siktir', 'aliSİKTİR', 'Orospu Çocuğu', 'yaaarrak',
  'amk', 'Amcık', 'Mehmet Göt', 'p1ç', 'Fuck You', 'gotveren', 's1kici',
  'Pala BABA Domal', 'Ali Şerefsiz', 'oç', 'Salak Kaya',
  'sakso zartingen', 'Ahmet Penis', 'Ayşe Ahlaksız', 'Pussy Cat', 'Kaşar Ali', 'S4KS0'
]) x;

select uad.ok(not public.uygunsuz_ad_mi(x), 'serbest: ' || x)
from unnest(array[
  'Ayşe Işık', 'Sıkı Mehmet', 'SIKI', 'Amina Yılmaz', 'Nigar Aliyeva', 'Sikandar Khan',
  'Sikke Koleksiyon', 'Göktuğ Yarar', 'Mustafa Oğulcan Doğan', 'Dick Smith', 'Picasso',
  'Tasarım', 'Ibrahim', 'İbrahim Halil', 'Gotham', 'Yaren Kaya', 'serhatt568',
  'Amini Reza', 'Anan Demir', 'Bokova', 'Kancı Ali', 'Seksen Dokuz',
  'Saksofon Kulübü', 'Bob Marley', 'Oral Çelik', 'Zekai Yılmaz', 'Anıl Analiz'
]) x;

select uad.ok(public.uygunsuz_ad_mi(null) = false, 'null serbest');

select uad.ok(
  (select count(*) from pg_trigger
    where tgname = 'uygunsuz_ad_kontrol'
      and tgrelid in ('public.profiles'::regclass, 'public.social_profiles'::regclass)) = 2,
  'iki tabloda tetikleyici var');

drop schema uad cascade;
