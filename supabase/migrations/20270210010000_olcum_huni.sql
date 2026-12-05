/*
  ÖLÇÜM TEMELİ: ÜÇ YENİ OLAY + YÖNETİM HUNİSİ (6 Aralık 2026)

  Denetim bulgusu: site_olaylari yalnız girdi/sayfa/cikti yazıyordu,
  'basvuru' türü tanımlıydı ama hiçbir yerden gönderilmiyordu. Başvuru,
  dış başvuru ve CV ölçülmüyordu.

  İKİ KAYNAK, BİLİNÇLİ AYRIM
  - Veritabanında zaten kaydı olan adımlar OLAY OLARAK YAZILMIYOR (aynı
    gerçeği iki yerde tutmak ayrışma üretir): kayıt (auth.users), ilan
    kaydetme (saved_listings), iç başvuru (applications), şirket hesabı
    (company_members), sahiplenme talebi (company_claims), işveren ilanı
    (listings, origin employer_posted). İlan görüntüleme mevcut sayfa
    olayından (/ilan/ yolu).
  - Yalnız tarayıcıda olan üç an yeni olay türü:
      dis_basvuru      şirketin resmî başvuru sayfasına giden tıklama
      basvuru_basladi  iç başvuru penceresi açıldı
      cv_indirildi     CV yazdırma/PDF penceresi açıldı
    Bu olaylar göç yayına girdiği günden itibaren sayılıyor, geriye dönük
    veri YOK. Huni her olay türünün ilk kayıt tarihini döndürüyor ki panel
    "ölçüm şu tarihte başladı" diyebilsin.

  Mevcut tür ('basvuru') kuraldan çıkarılmıyor (yıkıcı değil).

  GERİ ALMA
    drop function if exists public.yonetim_huni(integer)
    kuralı eski dört türe döndür
*/

alter table public.site_olaylari drop constraint if exists site_olaylari_tur_check;
alter table public.site_olaylari add constraint site_olaylari_tur_check
  check (tur = any (array['girdi', 'sayfa', 'basvuru', 'cikti', 'dis_basvuru', 'basvuru_basladi', 'cv_indirildi']));

create or replace function public.yonetim_huni(p_gun integer default 30)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  /* En fazla 45: önceki dönem 90 günü geçmesin (olaylar 90 gün saklanıyor). */
  gun integer := least(greatest(coalesce(p_gun, 30), 1), 45);
  bas timestamptz := now() - make_interval(days => gun);
  onceki timestamptz := now() - make_interval(days => gun * 2);
begin
  if not public.is_admin() then
    raise exception 'yonetim_huni yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'gun', gun,
    'olcumBaslangici', (
      select coalesce(jsonb_object_agg(tur, ilk), '{}'::jsonb)
      from (select tur, min(olustu_at) ilk from public.site_olaylari
            where tur in ('dis_basvuru', 'basvuru_basladi', 'cv_indirildi') group by tur) x
    ),
    'ogrenci', jsonb_build_array(
      jsonb_build_object('anahtar', 'ziyaret', 'kaynak', 'olay',
        'deger', (select count(distinct oturum) from public.site_olaylari where tur = 'girdi' and olustu_at >= bas),
        'onceki', (select count(distinct oturum) from public.site_olaylari where tur = 'girdi' and olustu_at >= onceki and olustu_at < bas)),
      jsonb_build_object('anahtar', 'ilan_goruntuleme', 'kaynak', 'olay',
        'deger', (select count(distinct oturum) from public.site_olaylari where tur in ('girdi', 'sayfa') and yol like '/ilan/%' and olustu_at >= bas),
        'onceki', (select count(distinct oturum) from public.site_olaylari where tur in ('girdi', 'sayfa') and yol like '/ilan/%' and olustu_at >= onceki and olustu_at < bas)),
      jsonb_build_object('anahtar', 'kayit', 'kaynak', 'tablo',
        'deger', (select count(*) from auth.users u join public.profiles p on p.id = u.id where p.role = 'student' and u.created_at >= bas),
        'onceki', (select count(*) from auth.users u join public.profiles p on p.id = u.id where p.role = 'student' and u.created_at >= onceki and u.created_at < bas)),
      jsonb_build_object('anahtar', 'ilan_kaydetme', 'kaynak', 'tablo',
        'deger', (select count(*) from public.saved_listings where created_at >= bas),
        'onceki', (select count(*) from public.saved_listings where created_at >= onceki and created_at < bas)),
      jsonb_build_object('anahtar', 'basvuru_basladi', 'kaynak', 'olay',
        'deger', (select count(*) from public.site_olaylari where tur = 'basvuru_basladi' and olustu_at >= bas),
        'onceki', (select count(*) from public.site_olaylari where tur = 'basvuru_basladi' and olustu_at >= onceki and olustu_at < bas)),
      jsonb_build_object('anahtar', 'basvuru_gonderildi', 'kaynak', 'tablo',
        'deger', (select count(*) from public.applications where applied_at >= bas),
        'onceki', (select count(*) from public.applications where applied_at >= onceki and applied_at < bas)),
      jsonb_build_object('anahtar', 'dis_basvuru', 'kaynak', 'olay',
        'deger', (select count(*) from public.site_olaylari where tur = 'dis_basvuru' and olustu_at >= bas),
        'onceki', (select count(*) from public.site_olaylari where tur = 'dis_basvuru' and olustu_at >= onceki and olustu_at < bas)),
      jsonb_build_object('anahtar', 'cv_indirildi', 'kaynak', 'olay',
        'deger', (select count(*) from public.site_olaylari where tur = 'cv_indirildi' and olustu_at >= bas),
        'onceki', (select count(*) from public.site_olaylari where tur = 'cv_indirildi' and olustu_at >= onceki and olustu_at < bas))
    ),
    'isveren', jsonb_build_array(
      jsonb_build_object('anahtar', 'isveren_sayfasi', 'kaynak', 'olay',
        'deger', (select count(distinct oturum) from public.site_olaylari where tur in ('girdi', 'sayfa') and yol like '/isveren%' and olustu_at >= bas),
        'onceki', (select count(distinct oturum) from public.site_olaylari where tur in ('girdi', 'sayfa') and yol like '/isveren%' and olustu_at >= onceki and olustu_at < bas)),
      jsonb_build_object('anahtar', 'sirket_hesabi', 'kaynak', 'tablo',
        'deger', (select count(*) from public.company_members where created_at >= bas),
        'onceki', (select count(*) from public.company_members where created_at >= onceki and created_at < bas)),
      jsonb_build_object('anahtar', 'sahiplenme_talebi', 'kaynak', 'tablo',
        'deger', (select count(*) from public.company_claims where created_at >= bas),
        'onceki', (select count(*) from public.company_claims where created_at >= onceki and created_at < bas)),
      jsonb_build_object('anahtar', 'isveren_ilani', 'kaynak', 'tablo',
        'deger', (select count(*) from public.listings where origin = 'employer_posted' and created_at >= bas),
        'onceki', (select count(*) from public.listings where origin = 'employer_posted' and created_at >= onceki and created_at < bas))
    ),
    /* Tarihsiz durum sayıları: dönemle karşılaştırılamıyor, yalnız bugünkü toplam. */
    'toplam', jsonb_build_object(
      'ogrenci', (select count(*) from public.profiles where role = 'student'),
      'cvHazir', (select count(*) from public.student_profiles
                  where (nullif(btrim(university), '') is not null and nullif(btrim(department), '') is not null)
                     or nullif(btrim(cv_path), '') is not null),
      'sahiplenilmisSirket', (select count(*) from public.companies where claimed_at is not null),
      'yayindakiIsverenIlani', (select count(*) from public.listings where origin = 'employer_posted' and status = 'published')
    )
  );
end;
$$;

revoke all on function public.yonetim_huni(integer) from public;
grant execute on function public.yonetim_huni(integer) to authenticated;
