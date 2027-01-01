-- YALNIZ TEK KULLANIMLIK TEST VERİTABANI: öteki testler öğrenciye e-posta kuyruğu kuruyor.
create or replace function public.ogrenci_epostasi_acik()
returns boolean language sql stable set search_path = public, pg_temp
as $$ select true $$;
