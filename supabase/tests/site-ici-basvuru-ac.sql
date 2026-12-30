-- YALNIZ TEK KULLANIMLIK TEST VERİTABANI: öteki testler başvuru ekliyor.
create or replace function public.site_ici_basvuru_acik()
returns boolean language sql stable set search_path = public, pg_temp
as $$ select true $$;
