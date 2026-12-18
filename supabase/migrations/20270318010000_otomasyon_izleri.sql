-- OTOMASYON İZLERİ GERÇEĞE UYDU (18 Aralık 2026)
--
-- Yönetim > Otomasyonlar iki işte yanlış durum gösteriyordu:
--
-- 1) Günlük eşleşme özeti "İz yok": izi eski `digest_runs` tablosundan
--    okunuyordu. E-posta 20270305010000'den beri `eslesme_eposta_kosulari`
--    ile, 20270315010000'den beri Supabase zamanlayıcısıyla (pg_cron
--    'eslesme-ozeti', günde dört kez, İstanbul 08:00–20:59) çalışıyor ve
--    her çalışmayı `zamanlanmis_is_kayitlari` (is_adi = 'eslesme_epostasi')
--    satırıyla bırakıyor. İz artık oradan; gönderilen ve hatalı e-posta
--    sayısı `eslesme_eposta_kosulari`'ndan.
--
-- 2) İlan kontrolü yeniden deneme hep "Gecikmiş": iş akışı 15 dakikada bir
--    zamanlanmış ama GitHub zamanlayıcısı bu sıklığı vermiyor (ölçüldü:
--    17-18 Aralık koşuları 3,4–6 saat arayla). Beklenen aralık gerçekte
--    verilen aralığa (4 saat) çekildi; gecikme eşiği 4 × 1,5 + 1 = 7 saat.
--    İşin kendisi değişmedi.
--
-- Yalnız bu fonksiyon yeniden tanımlanıyor; diğer satırlar 20270215010000
-- ile birebir aynı (canlıdaki tanımla karşılaştırıldı). Tablo ve veri
-- değişikliği yok.

create or replace function public.yonetim_otomasyonlar()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  with isler(kimlik, ad, aciklama, aralik_saat, son, kosu_24s, basarisiz_24s, islenen_24s) as (
    select 'kaynak_taramasi', 'Kaynak taraması', 'Şirket kariyer kaynaklarından ilan çekme (saatlik)', 1::numeric,
           (select max(started_at) from public.import_runs),
           (select count(*) from public.import_runs where started_at > now() - interval '24 hours'),
           (select count(*) from public.import_runs where started_at > now() - interval '24 hours' and status::text = 'failed'),
           (select coalesce(sum(created_count), 0) from public.import_runs where started_at > now() - interval '24 hours')
    union all
    select 'ilan_baglanti_kontrolu', 'İlan bağlantı kontrolü', 'Yayındaki ilanların başvuru bağlantısı (günlük)', 24,
           (select max(source_checked_at) from public.listings), null, null,
           (select count(*) from public.listings where source_checked_at > now() - interval '24 hours')
    union all
    select 'isveren_kariyer_kontrolu', 'İşveren kariyer kontrolü', 'Şirket kariyer sayfası ve staj programı (günlük)', 24,
           (select max(url_denendi_at) from public.employer_career_checks), null, null,
           (select count(*) from public.employer_career_checks where url_denendi_at > now() - interval '24 hours')
    union all
    select 'arama_motoru_bildirimi', 'Arama motoru bildirimi', 'Açılan ve kapanan ilan adreslerini Google ve IndexNow''a bildirme (günlük)', 24,
           (select max(guncellendi_at) from public.arama_motoru_bildirimleri), null,
           (select count(*) from public.arama_motoru_bildirimleri where son_hata is not null),
           (select count(*) from public.arama_motoru_bildirimleri where guncellendi_at > now() - interval '24 hours')
    union all
    select 'ilan_kontrol_yeniden_dene', 'İlan kontrolü yeniden deneme', 'Kontrolü tamamlanamayan şirket ilanları (GitHub zamanlayıcısıyla birkaç saatte bir)', 4,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene'),
           (select count(*) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene' and calisti_at > now() - interval '24 hours'),
           null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene' and calisti_at > now() - interval '24 hours')
    union all
    select 'ogrenci_ilan_bildirimleri', 'Öğrenci ilan bildirimleri', 'Öğrencilere uygun yeni ilan bildirimi (günlük)', 24,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'ogrenci_ilan_bildirimleri'), null, null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'ogrenci_ilan_bildirimleri' and calisti_at > now() - interval '24 hours')
    union all
    select 'gunluk_bildirimler', 'Günlük bildirimler', 'Uygulama içi günlük bildirimler (günlük)', 24,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'gunluk_bildirimler'), null, null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'gunluk_bildirimler' and calisti_at > now() - interval '24 hours')
    union all
    select 'eslesme_ozeti', 'Günlük eşleşme özeti', 'Öğrencilere eşleşen ilan ve burs e-postası (günde dört kez, 08:00–21:00)', 24,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'eslesme_epostasi'),
           (select count(*) from public.zamanlanmis_is_kayitlari where is_adi = 'eslesme_epostasi' and calisti_at > now() - interval '24 hours'),
           (select count(*) from public.eslesme_eposta_kosulari where last_error is not null and created_at > now() - interval '24 hours'),
           (select count(*) from public.eslesme_eposta_kosulari where sent_at > now() - interval '24 hours')
    union all
    select 'kampus_verisi', 'Kampüs verisi', 'Üniversite menüleri ve duyuruları (günde iki kez)', 12,
           greatest((select max(cekildi_at) from public.universite_duyurulari), (select max(cekildi_at) from public.kampus_menuleri)), null, null,
           (select count(*) from public.universite_duyurulari where cekildi_at > now() - interval '24 hours')
    union all
    select 'kesif_radari', 'Keşif radarı', 'Resmî kaynak doğrulamalı ilan sinyalleri (günlük)', 24,
           (select max(last_seen_at) from public.job_discovery_signals), null, null,
           (select count(*) from public.job_discovery_signals where last_seen_at > now() - interval '24 hours')
    union all
    select 'firsat_kaynak_kontrolu', 'Fırsat kaynak kontrolü', 'Burs ve fırsatların resmî kaynağı (3 günde bir)', 72,
           (select max(source_checked_at) from public.opportunities), null, null,
           (select count(*) from public.opportunities where source_checked_at > now() - interval '24 hours')
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'kimlik', kimlik, 'ad', ad, 'aciklama', aciklama, 'aralikSaat', aralik_saat,
           'son', son, 'kosu24s', kosu_24s, 'basarisiz24s', basarisiz_24s, 'islenen24s', islenen_24s,
           'durum', case
             when son is null then 'iz_yok'
             when now() - son > make_interval(secs => (aralik_saat * 1.5 + 1) * 3600) then 'gecikmis'
             else 'zamaninda'
           end
         ) order by kimlik), '[]'::jsonb)
    into sonuc
  from isler;
  return sonuc;
end;
$$;
