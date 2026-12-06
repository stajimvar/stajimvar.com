/*
  İLAN KALİTE KONTROLÜ (6 Aralık 2026, Control Center)

  Yayındaki ilanların kalite sorunlarını SUNUCUDA hesaplayan, yalnız
  yöneticiye açık bir OKUMA ucu. Hiçbir ilanı değiştirmiyor, kapatmıyor
  ya da işaretlemiyor: panel yalnız gösteriyor, kararı yönetici veriyor.

  KURALLAR (önem sırasıyla)
    son_tarih_gecti   kritik  yayında ama son başvuru günü (İstanbul) geçti
    basvuru_yolu_yok  kritik  dış başvurulu ama başvuru ve kaynak adresi boş
    erisilemiyor      uyarı   son bağlantı kontrolü sayfaya ulaşamadı
    ardisik_hata      uyarı   art arda 3 ya da daha fazla başarısız kontrol
    dogrulanmadi      uyarı   dış başvurulu ve kaynak hiç doğrulanmadı
    dogrulama_eski    bilgi   son doğrulama 14 günden eski
    kisa_aciklama     bilgi   açıklama 200 karakterden kısa
    konumsuz          bilgi   şehir, ülke ve uzaktan bilgisi yok

  Site içi başvurulu (application_method = internal) ilanın adresi
  olmaması sorun değil, o yüzden adres ve doğrulama kuralları ona
  uygulanmıyor.

  GERİ ALMA
    drop function if exists public.yonetim_ilan_kalitesi()
*/

create or replace function public.yonetim_ilan_kalitesi()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  with ilan as (
    select l.id, l.title, l.origin::text as kaynak, l.application_method::text as yol,
           l.application_deadline, l.source_verified_at, l.source_checked_at,
           l.consecutive_failures, l.source_status, l.kaynak_durumu,
           coalesce(l.apply_url, l.source_url) as adres,
           c.name as sirket,
           array_remove(array[
             case when l.application_deadline is not null and l.application_deadline < bugun then 'son_tarih_gecti' end,
             case when l.application_method::text <> 'internal'
                   and coalesce(btrim(l.apply_url), '') = '' and coalesce(btrim(l.source_url), '') = '' then 'basvuru_yolu_yok' end,
             case when l.source_status = 'erisilemedi' or l.kaynak_durumu = 'erisilemedi' then 'erisilemiyor' end,
             case when coalesce(l.consecutive_failures, 0) >= 3 then 'ardisik_hata' end,
             case when l.application_method::text <> 'internal' and l.source_verified_at is null then 'dogrulanmadi' end,
             case when l.application_method::text <> 'internal' and l.source_verified_at < now() - interval '14 days' then 'dogrulama_eski' end,
             case when char_length(coalesce(btrim(l.description), '')) < 200 then 'kisa_aciklama' end,
             case when coalesce(btrim(l.city), '') = '' and coalesce(btrim(l.country_code), '') = ''
                   and not coalesce(l.uzaktan, false) then 'konumsuz' end
           ], null) as sorunlar
    from public.listings l
    left join public.companies c on c.id = l.company_id
    where l.status = 'published'
  ),
  sorunlu as (
    select *,
      case
        when sorunlar && array['son_tarih_gecti', 'basvuru_yolu_yok'] then 0
        when sorunlar && array['erisilemiyor', 'ardisik_hata', 'dogrulanmadi'] then 1
        else 2
      end as derece
    from ilan where cardinality(sorunlar) > 0
  )
  select jsonb_build_object(
    'yayinda', (select count(*) from ilan),
    'sorunlu', (select count(*) from sorunlu),
    'kurallar', coalesce((
      select jsonb_object_agg(k, n) from (
        select unnest(sorunlar) as k, count(*) as n from ilan group by 1
      ) s
    ), '{}'::jsonb),
    'ilanlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'baslik', title, 'sirket', sirket, 'kaynak', kaynak, 'basvuruYolu', yol,
        'sonTarih', application_deadline, 'dogrulandi', source_verified_at,
        'kontrolEdildi', source_checked_at, 'ardisik', coalesce(consecutive_failures, 0),
        'adres', adres, 'sorunlar', to_jsonb(sorunlar)
      ) order by derece, cardinality(sorunlar) desc, title)
      from sorunlu
    ), '[]'::jsonb)
  ) into sonuc;

  return sonuc;
end;
$$;

revoke all on function public.yonetim_ilan_kalitesi() from public, anon;
grant execute on function public.yonetim_ilan_kalitesi() to authenticated;
