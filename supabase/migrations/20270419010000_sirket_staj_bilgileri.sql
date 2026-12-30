/*
  ŞİRKET SAYFASI: ZORUNLU STAJ VE STAJYER ÜCRETİ BİLGİSİ
  (28 Aralık 2026, büyüme planı #11)

  Şirket sayfasının künyesinde iki kısa bilgi: zorunlu stajı kabul ediyor
  mu, stajyere ücret ödüyor mu. Bilgiyi yalnız şirketin kendisi veriyor:
  ikisi de AÇIK sütun, şirket üyesi güncelliyor (satır kuralı "uye sirketi
  gunceller" aynı, 20270207010000 ile aynı desen). null "belirtilmedi",
  sayfada çizilmiyor.

  Zorunlu staj üç durumlu (null / true / false). Ücret yalnız true ya da
  null: zorunlu stajda ücret yasal zorunluluk (3308 sayılı Kanun md. 25),
  "ödemiyor" bilgisi tutulmuyor.

  Kısıtlar src/lib/sirket-sayfasi-ek.mjs ile aynı.

  GERİ ALMA
    alter table public.companies
      drop column if exists zorunlu_staj_kabul,
      drop column if exists stajyere_ucret
*/

alter table public.companies
  add column if not exists zorunlu_staj_kabul boolean,
  add column if not exists stajyere_ucret boolean;

alter table public.companies drop constraint if exists companies_stajyere_ucret_yalniz_evet;
alter table public.companies add constraint companies_stajyere_ucret_yalniz_evet
  check (stajyere_ucret is null or stajyere_ucret);

grant select (zorunlu_staj_kabul, stajyere_ucret)
  on public.companies to anon, authenticated;
grant update (zorunlu_staj_kabul, stajyere_ucret)
  on public.companies to authenticated;
