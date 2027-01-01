-- ÖĞRENCİYE OTOMATİK E-POSTA KAPALI (20270422010000)
--
-- Kapı kapalı ve beş kuyruk tablosunda tetikleyici var. Öteki SQL testleri
-- öğrenciye e-posta kuyruğu kurduğu için CI bu dosyadan SONRA kapıyı
-- açıyor (ogrenci-epostasi-ac.sql). Yerel veritabanı; ÜRETİME UYGULANMIYOR.
\set ON_ERROR_STOP on
begin;
do $$
declare
  tablo text;
begin
  if public.ogrenci_epostasi_acik() then raise exception 'DUSTU  öğrenci e-postası kapalı olmalı'; end if;
  foreach tablo in array array['notifications', 'ogrenci_hosgeldin_epostalari', 'eslesme_anlik_epostalari', 'eslesme_eposta_kosulari', 'digest_runs'] loop
    if not exists (select 1 from pg_trigger
                    where tgname = 'zz_ogrenci_eposta_kapisi' and tgenabled = 'O'
                      and tgrelid = ('public.' || tablo)::regclass) then
      raise exception 'DUSTU  % tablosunda kapı yok', tablo;
    end if;
  end loop;
  raise notice 'GECTI  öğrenciye otomatik e-posta kapalı, beş kuyrukta kapı var';
end $$;
rollback;
