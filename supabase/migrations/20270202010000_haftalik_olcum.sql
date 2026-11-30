/*
  HAFTALIK ÖLÇÜM (30 Kasım 2026)

  Denetimin sonucu: karar vermek için üç sayı haftalık izlenmeli — dış
  başvuru, ilan açan dış işveren ve marka dışı Google tıklaması. Panelde
  yalnız toplamlar vardı; hafta hafta seyir yoktu.

  Bu işlev son 8 haftayı (Pazartesi başlangıçlı, Europe/Istanbul)
  veriyor:
    yeniOgrenci         öğrenci rolünde açılan hesap
    basvuruDis          site içi başvuru, kurucu şirketleri dışındaki ilana
    basvuruKurucu       site içi başvuru, kurucu şirketlerinin ilanına
    yonlendirme         kariyer sayfasına yönlendirilen başvuru kaydı
    disIsverenIlan      o hafta site içinden ilan açan kurucu dışı şirket sayısı

  Yönetici rolündeki (ekip) hesapların başvuruları hiçbir sayıya girmiyor
  (yonetim_ozet ile aynı kural). Kurucu şirketleri (StajımVar, Modilce,
  Ogulsize, Modmere) burada kimlikle sabit; şirket tablosuna işaret
  eklenmiyor — ilanları ve profilleri olduğu gibi kalıyor.

  Marka dışı Google tıklaması veritabanında yok; Search Console'dan
  okunuyor.
*/
create or replace function public.yonetim_haftalik_olcum()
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
  bu_hafta date := date_trunc('week', (now() at time zone 'Europe/Istanbul'))::date;
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'yonetim_haftalik_olcum yalnizca yonetici tarafindan cagrilabilir'
      using errcode = '42501';
  end if;

  with haftalar as (
    select (bu_hafta - (7 * n))::date as bas
    from generate_series(0, 7) as n
  ),
  basvurular as (
    select (date_trunc('week', a.applied_at at time zone 'Europe/Istanbul'))::date as hafta,
           a.application_method::text as yontem,
           l.company_id = any (kurucu) as kurucuya
    from applications a
    join listings l on l.id = a.listing_id
    where a.applied_at >= (bu_hafta - 49)::timestamp at time zone 'Europe/Istanbul'
      and not exists (select 1 from profiles p where p.id = a.student_id and p.role = 'admin')
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'hafta', to_char(h.bas, 'YYYY-MM-DD'),
           'yeniOgrenci', (select count(*) from profiles p
                            where p.role = 'student'
                              and (p.created_at at time zone 'Europe/Istanbul')::date >= h.bas
                              and (p.created_at at time zone 'Europe/Istanbul')::date < h.bas + 7),
           'basvuruDis', (select count(*) from basvurular b
                           where b.hafta = h.bas and b.yontem = 'internal' and not b.kurucuya),
           'basvuruKurucu', (select count(*) from basvurular b
                              where b.hafta = h.bas and b.yontem = 'internal' and b.kurucuya),
           'yonlendirme', (select count(*) from basvurular b
                            where b.hafta = h.bas and b.yontem = 'external'),
           'disIsverenIlan', (select count(distinct l.company_id) from listings l
                               where l.origin in ('employer_posted', 'internal')
                                 and l.company_id is not null
                                 and not (l.company_id = any (kurucu))
                                 and (l.created_at at time zone 'Europe/Istanbul')::date >= h.bas
                                 and (l.created_at at time zone 'Europe/Istanbul')::date < h.bas + 7)
         ) order by h.bas desc), '[]'::jsonb)
    into sonuc
  from haftalar h;

  return sonuc;
end;
$$;

revoke all on function public.yonetim_haftalik_olcum() from public, anon;
grant execute on function public.yonetim_haftalik_olcum() to authenticated;
