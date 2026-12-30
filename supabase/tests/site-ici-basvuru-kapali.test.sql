-- ÜYELİKSİZ MODEL KAPILARI (20270420010000)
--
-- Tetikleyicinin kararı ve başvuru e-postası tablosunun yetkileri. Öteki
-- SQL testleri başvuru eklediği için CI bu dosyadan SONRA kapıyı açıyor
-- (site-ici-basvuru-ac.sql). Yerel veritabanı; ÜRETİME UYGULANMIYOR.
\set ON_ERROR_STOP on
begin;
do $$
begin
  if public.site_ici_basvuru_acik() then raise exception 'DUSTU  site içi başvuru kapalı olmalı'; end if;
  if not exists (select 1 from pg_trigger where tgname = 'site_ici_basvuru_kapisi' and tgenabled = 'O') then
    raise exception 'DUSTU  tetikleyici yok';
  end if;
  if has_table_privilege('anon', 'public.ilan_basvuru_epostalari', 'insert')
     or has_table_privilege('anon', 'public.ilan_basvuru_epostalari', 'update')
     or has_table_privilege('anon', 'public.ilan_basvuru_epostalari', 'delete') then
    raise exception 'DUSTU  anon yazabiliyor';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.ilan_basvuru_epostalari'::regclass) then
    raise exception 'DUSTU  RLS kapalı';
  end if;
  raise notice 'GECTI  site içi başvuru kapalı, e-posta tablosu yalnız yöneticiye yazılır';
end $$;
rollback;
