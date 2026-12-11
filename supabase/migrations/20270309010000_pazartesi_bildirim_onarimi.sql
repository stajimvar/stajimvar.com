/*
  PAZARTESİ GÜNLÜK BİLDİRİM İŞİ DÜŞÜYORDU (11 Aralık 2026)

  ÖLÇÜLDÜ: "Öğrenci ilan bildirimleri" iş akışı eklendiği günden beri her
  pazartesi başarısız (9, 16, 23, 30 Kasım, 7 Aralık); öteki günler
  başarılı. zamanlanmis_is_kayitlari'nda pazartesi satırı yok. Hata:
    gunluk_bildirimler: 42702 column reference "ogrenci" is ambiguous
  Fonksiyonun `ogrenci jsonb` değişkeni, yalnız pazartesi çalışan haftalık
  özet bloğundaki `ogrenci` sütun adıyla çakışıyor (20261227010000).
  Sonuç: haftalık özet hiç üretilmedi ve aynı işlem geri alındığı için o
  pazartesilerin öteki günlük bildirimleri de (bölüme uygun yeni ilan,
  son başvuru, profil tamamla, şirket ilan süresi) yazılmadı.

  DÜZELTME
    1. Değişkenin adı `ilan_sonucu`. Gövdenin geri kalanı aynı.
    2. Pazartesi işi kayıtta yoksa salı aynı haftanın özetini üretiyor
       (dedupe anahtarı ISO haftası; ikinci özet çıkmıyor).

  GERİ ALMA: 20261227010000'deki tanımı yeniden çalıştırmak.
*/

create or replace function public.gunluk_bildirimler()
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  ilan_sonucu jsonb;
  firsat int := 0;
  bekleyen int := 0;
  profil int := 0;
  haftalik int := 0;
  sirket_son int := 0;
begin
  ilan_sonucu := public.ogrenci_ilan_bildirimleri();

  /* e) Kaydedilen fırsatın son başvurusu: 3 ve 1 gün kala. */
  with aday as (
    select s.user_id, o.slug, o.title, o.id, o.application_deadline::date - bugun as kalan
      from public.saved_opportunities s
      join public.opportunities o on o.id = s.opportunity_id
     where o.status::text = 'published'
       and o.application_deadline is not null
       and o.application_deadline::date - bugun in (1, 3)
  ), y as (
    insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
    select user_id, 'firsat_son_basvuru',
           case when kalan = 1 then 'Son başvuru yarın' else 'Son başvuruya 3 gün kaldı' end,
           coalesce(nullif(trim(title), ''), 'Kaydettiğin fırsat') || ' için başvuru '
             || case when kalan = 1 then 'yarın' else '3 gün sonra' end || ' kapanıyor.',
           '/firsatlar/' || slug,
           'firsat-son-basvuru:' || id::text || ':' || user_id::text || ':' || kalan::text
      from aday
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into firsat from y;

  /* f) Başvuru 7 gündür ilk aşamada (site içi şirket ilanı). Bir kez. */
  with aday as (
    select a.id, a.student_id, l.title, c.name as sirket
      from public.applications a
      join public.listings l on l.id = a.listing_id
      left join public.companies c on c.id = l.company_id
     where a.status = 'submitted'
       and l.origin = 'employer_posted'
       and coalesce(a.submitted_at, a.applied_at) <= now() - interval '7 days'
       and coalesce(a.submitted_at, a.applied_at) > now() - interval '14 days'
  ), y as (
    insert into public.notifications (recipient_id, type, title, body, target_url, application_id, dedupe_key)
    select student_id, 'basvuru_yanit_bekliyor', 'Başvurun hâlâ değerlendirmede',
           coalesce(nullif(trim(sirket), ''), 'Şirket') || ' · ' || coalesce(nullif(trim(title), ''), 'ilan')
             || ' başvurun bir haftadır yanıt bekliyor. Bu arada başka ilanlara da başvurabilirsin.',
           '/profil?basvuru=' || id::text, id,
           'basvuru-yanit-bekliyor:' || id::text
      from aday
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into bekleyen from y;

  /* g) Profilini tamamla: bölüm ya da CV eksik; hesap 3 günden eski; ayda bir. */
  with aday as (
    select sp.id,
           coalesce(trim(sp.department), '') = '' as bolum_yok,
           sp.cv_path is null as cv_yok
      from public.student_profiles sp
      join public.profiles p on p.id = sp.id
     where p.role = 'student'
       and p.created_at < now() - interval '3 days'
       and (coalesce(trim(sp.department), '') = '' or sp.cv_path is null)
  ), y as (
    insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
    select id, 'profil_tamamla', 'Profilini tamamla',
           case when bolum_yok and cv_yok then 'Bölümünü ve CV''ni eklersen sana uygun ilanları gösterebilir, tek tıkla başvurabilirsin.'
                when bolum_yok then 'Bölümünü eklersen sana uygun ilanları ve bursları gösterebiliriz.'
                else 'CV''ni eklersen ilanlara tek tıkla başvurabilirsin.' end,
           '/cv',
           'profil-tamamla:' || id::text || ':' || to_char(bugun, 'YYYY-MM')
      from aday
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into profil from y;

  /*
    h) Haftalık özet: pazartesi; iki sayı da sıfırsa yok. Pazartesi işi hiç
    kaydedilmemişse (GitHub zamanlaması atladıysa ya da iş düştüyse) salı
    telafi ediyor. Anahtar ISO haftası: aynı haftada ikinci özet yok.
  */
  if extract(isodow from bugun) = 1
     or (extract(isodow from bugun) = 2
         and not exists (select 1 from public.zamanlanmis_is_kayitlari k
                          where k.is_adi = 'gunluk_bildirimler'
                            and (k.calisti_at at time zone 'Europe/Istanbul')::date = bugun - 1)) then
    with ogrenci_bolum as (
      select sp.id as ogrenci, d.id as bolum
        from public.student_profiles sp
        join public.departments d
          on lower(d.ad) = lower(trim(sp.department))
          or exists (select 1 from public.department_aliases da
                      where da.department_id = d.id and lower(da.takma_ad) = lower(trim(sp.department)))
       where coalesce(trim(sp.department), '') <> ''
    ), uygun as (
      select ob.ogrenci, count(distinct l.id) as adet
        from ogrenci_bolum ob
        join public.department_sectors ds on ds.department_id = ob.bolum
        join public.listings l on l.alan_idleri[1] = ds.sector_id
       where l.status = 'published'
         and greatest(l.posted_at, l.created_at) > now() - interval '7 days'
       group by ob.ogrenci
    ), dolan as (
      select s.user_id as ogrenci, count(*) as adet
        from public.saved_listings s
        join public.listings l on l.id = s.listing_id
       where l.status = 'published'
         and l.application_deadline between bugun and bugun + 6
       group by s.user_id
    ), ozet as (
      select coalesce(u.ogrenci, d.ogrenci) as ogrenci,
             coalesce(u.adet, 0) as uygun, coalesce(d.adet, 0) as dolan
        from uygun u full join dolan d on d.ogrenci = u.ogrenci
    ), y as (
      insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
      select ogrenci, 'haftalik_ozet', 'Haftalık özetin',
             concat_ws(' ',
               case when uygun > 0 then 'Geçen hafta bölümüne uygun ' || uygun || ' yeni ilan yayına girdi.' end,
               case when dolan > 0 then 'Kaydettiğin ' || dolan || ' ilanın son başvurusu bu hafta.' end),
             '/staj-ilanlari',
             'haftalik-ozet:' || ogrenci::text || ':' || to_char(bugun, 'IYYY-IW')
        from ozet
       where uygun > 0 or dolan > 0
      on conflict (dedupe_key) where dedupe_key is not null do nothing
      returning 1
    )
    select count(*) into haftalik from y;
  end if;

  /* i) Şirket: yayındaki ilanının son başvurusuna 3 gün kala. */
  with aday as (
    select l.id, l.title, l.company_id
      from public.listings l
     where l.status = 'published'
       and l.origin = 'employer_posted'
       and l.application_deadline - bugun = 3
  ), y as (
    insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
    select m.user_id, 'ilan_suresi_doluyor', 'İlanının süresi doluyor',
           coalesce(nullif(trim(a.title), ''), 'İlan') || ' için son başvuru 3 gün sonra. Uzatmak istersen ilanı düzenleyebilirsin.',
           '/sirket/ilanlar',
           'ilan-suresi-doluyor:' || a.id::text || ':' || m.user_id::text
      from aday a
      join public.company_members m on m.company_id = a.company_id
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into sirket_son from y;

  insert into public.zamanlanmis_is_kayitlari (is_adi, islenen, ayrinti)
  values ('gunluk_bildirimler', firsat + bekleyen + profil + haftalik + sirket_son,
          jsonb_build_object('firsat_son_basvuru', firsat, 'basvuru_yanit_bekliyor', bekleyen,
                             'profil_tamamla', profil, 'haftalik_ozet', haftalik,
                             'ilan_suresi_doluyor', sirket_son));

  return ilan_sonucu || jsonb_build_object(
    'firsat_son_basvuru', firsat, 'basvuru_yanit_bekliyor', bekleyen,
    'profil_tamamla', profil, 'haftalik_ozet', haftalik, 'ilan_suresi_doluyor', sirket_son);
end;
$$;

revoke all on function public.gunluk_bildirimler() from public, anon, authenticated;
grant execute on function public.gunluk_bildirimler() to service_role;
