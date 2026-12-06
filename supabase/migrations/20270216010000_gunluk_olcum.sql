/*
  GÜNLÜK ÖLÇÜM (6 Aralık 2026)

  Kontrol Merkezi'ndeki "Haftalık seyir" tablosu yönetici isteğiyle
  günlüğe çevrildi. Sayıların TANIMI haftalık ölçümle (20270202010000)
  birebir aynı, yalnız birim gün (İstanbul saatiyle):

    yeniOgrenci     o gün açılan öğrenci hesabı
    basvuruDis      site içi başvuru, kurucu şirketleri dışındaki ilana
    basvuruKurucu   site içi başvuru, kurucu şirketlerinin ilanına
    yonlendirme     kariyer sayfasına yönlendirilen başvuru kaydı
    disIsverenIlan  o gün site içinden ilan açan kurucu dışı şirket sayısı

  Ekip (yönetici) hesaplarının başvuruları sayılmıyor. Kurucu şirketleri
  yalnız kimlikle ayrılıyor, şirket tablosuna işaret eklenmiyor.
  p_gun 7 ile 60 arasında, varsayılan 14. Haftalık işlev duruyor (Raporlar
  onu kullanıyor).

  GERİ ALMA
    drop function if exists public.yonetim_gunluk_olcum(integer)
*/

create or replace function public.yonetim_gunluk_olcum(p_gun integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  kurucu uuid[] := array[
    '32065e10-e4b8-4158-b136-c918c6b1ec05',  -- StajımVar
    'c45398eb-0e72-4378-ab92-e6ae22b4e831',  -- Modilce
    'b06a206a-4b01-44d0-8f0a-4475dfeed18d',  -- Ogulsize
    '1db9b3ef-93e6-4ab4-bb6a-e8d691e34adc'   -- Modmere
  ]::uuid[];
  gun integer := least(greatest(coalesce(p_gun, 14), 7), 60);
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  ilk date;
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'yonetim_gunluk_olcum yalnizca yonetici tarafindan cagrilabilir'
      using errcode = '42501';
  end if;

  ilk := bugun - (gun - 1);

  with gunler as (
    select (ilk + n)::date as g from generate_series(0, gun - 1) as n
  ),
  basvurular as (
    select (a.applied_at at time zone 'Europe/Istanbul')::date as g,
           a.application_method::text as yontem,
           l.company_id = any (kurucu) as kurucuya
    from applications a
    join listings l on l.id = a.listing_id
    where a.applied_at >= ilk::timestamp at time zone 'Europe/Istanbul'
      and not exists (select 1 from profiles p where p.id = a.student_id and p.role = 'admin')
  ),
  ogrenciler as (
    select (p.created_at at time zone 'Europe/Istanbul')::date as g, count(*) as n
    from profiles p
    where p.role = 'student' and p.created_at >= ilk::timestamp at time zone 'Europe/Istanbul'
    group by 1
  ),
  isveren as (
    select (l.created_at at time zone 'Europe/Istanbul')::date as g, count(distinct l.company_id) as n
    from listings l
    where l.origin in ('employer_posted', 'internal')
      and l.company_id is not null
      and not (l.company_id = any (kurucu))
      and l.created_at >= ilk::timestamp at time zone 'Europe/Istanbul'
    group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'tarih', to_char(d.g, 'YYYY-MM-DD'),
           'yeniOgrenci', coalesce((select o.n from ogrenciler o where o.g = d.g), 0),
           'basvuruDis', (select count(*) from basvurular b where b.g = d.g and b.yontem = 'internal' and not b.kurucuya),
           'basvuruKurucu', (select count(*) from basvurular b where b.g = d.g and b.yontem = 'internal' and b.kurucuya),
           'yonlendirme', (select count(*) from basvurular b where b.g = d.g and b.yontem = 'external'),
           'disIsverenIlan', coalesce((select i.n from isveren i where i.g = d.g), 0)
         ) order by d.g desc), '[]'::jsonb)
    into sonuc
  from gunler d;

  return sonuc;
end;
$$;

revoke all on function public.yonetim_gunluk_olcum(integer) from public, anon;
grant execute on function public.yonetim_gunluk_olcum(integer) to authenticated;
