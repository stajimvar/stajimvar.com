/*
  ŞİRKET PROFİLİ: KURULUŞ YILI, ŞİRKET KÜLTÜRÜ, FAALİYET ŞEHİRLERİ
  (5 Aralık 2026, şirket profili yeniden tasarımı)

  Hakkında sekmesi bu üç bilgiyi istiyor; tabloda karşılığı yoktu. Üçü de
  AÇIK sütun (öğrenci ve oturumsuz ziyaretçi görüyor), şirket üyesi
  güncelliyor (satır kuralı "uye sirketi gunceller" aynı, 20270108010000
  ile aynı desen). Boş bırakılan alan sayfada hiç çizilmiyor, uydurulmuyor.

  Kısıtlar src/lib/sirket-sayfasi-ek.mjs ile aynı.

  GERİ ALMA
    alter table public.companies
      drop column if exists kurulus_yili, drop column if exists sirket_kulturu,
      drop column if exists faaliyet_sehirleri
*/

create or replace function public.faaliyet_sehirleri_gecerli(p text[])
returns boolean
language sql immutable set search_path = pg_catalog
as $$
  select p is null or (
    cardinality(p) between 1 and 20
    and not exists (select 1 from unnest(p) s where char_length(btrim(s)) not between 2 and 40)
  );
$$;

alter table public.companies
  add column if not exists kurulus_yili smallint,
  add column if not exists sirket_kulturu text,
  add column if not exists faaliyet_sehirleri text[];

alter table public.companies drop constraint if exists companies_kurulus_yili_araligi;
alter table public.companies add constraint companies_kurulus_yili_araligi
  check (kurulus_yili is null or kurulus_yili between 1800 and 2100);

alter table public.companies drop constraint if exists companies_sirket_kulturu_uzunlugu;
alter table public.companies add constraint companies_sirket_kulturu_uzunlugu
  check (sirket_kulturu is null or char_length(btrim(sirket_kulturu)) between 1 and 1500);

alter table public.companies drop constraint if exists companies_faaliyet_sehirleri_gecerli;
alter table public.companies add constraint companies_faaliyet_sehirleri_gecerli
  check (public.faaliyet_sehirleri_gecerli(faaliyet_sehirleri));

grant select (kurulus_yili, sirket_kulturu, faaliyet_sehirleri)
  on public.companies to anon, authenticated;
grant update (kurulus_yili, sirket_kulturu, faaliyet_sehirleri)
  on public.companies to authenticated;
