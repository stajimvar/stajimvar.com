/*
  ANAYASA MAHKEMESİ VE DSİ STAJ İLANLARI (10 Aralık 2026, yönetici isteği)

  Yönetici staj-ilanlari-sirket-sayfalari.xlsx dosyasını verdi (kontrol
  9 Aralık 2026). İki kamu kurumu ilanı otomatik kaynak hattına uymuyor:
  kurumun kendi duyuru sayfası, makine-okunur ilan verisi yok. İŞKUR
  ilanındaki gibi (20270217010000) elle ve logolarıyla ekleniyor.

  KAYNAK (10 Aralık 2026'da resmî sayfalardan okundu)
    Anayasa Mahkemesi  ayam.anayasa.gov.tr/tr/staj — "Hukuk Fakültesi
      Öğrencileri: Başvurular Açık". Başvuru 8-11 Aralık 2026, çevrim içi
      başvuru sistemi. Staj 3 grup: 11-22 Ocak, 25 Ocak-5 Şubat, 8-19 Şubat
      2027. Şart: TC vatandaşı, hukuk fakültesi 4. sınıf (2026-2027).
    DSİ  dsi.gov.tr/Duyuru/Detay/19151 — 2027 yaz dönemi ön lisans ve
      lisans stajı, Genel Müdürlük merkez teşkilatı (Ankara), büro ve
      laboratuvar stajı. Başvuru 26 Ekim-14 Aralık 2026, Ulusal Staj
      Programı üzerinden.

  LOGOLAR: kurumların kendi sitelerindeki logodan yalnız amblem,
  128x128 PNG (public/isveren-logolari/anayasa-mahkemesi.png, dsi.png).

  YAYIN KAPISI (ilan_yayin_kapisi): ilan yalnız otomasyon, yönetici ya da
  otomatik kontrol kararıyla yayına çıkabiliyor. Kimlik set_config ile
  YALNIZ bu işlem için veriliyor ve işlem bitince düşüyor.

  Son başvuru günü geçince ilan kalite kontrolünde görünür ve bağlantı
  kontrolü kapatır. Aynı şirkette aynı başlık varsa eklenmiyor.

  GERİ ALMA
    update public.listings set status = 'closed'
     where company_id in (select id from public.companies where slug in ('anayasa-mahkemesi', 'dsi'))
       and origin = 'manual'
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'Anayasa Mahkemesi', 'anayasa-mahkemesi', '/isveren-logolari/anayasa-mahkemesi.png', 'https://www.anayasa.gov.tr',
       'Kamu', 'Ankara',
       $metin$Türkiye Cumhuriyeti Anayasa Mahkemesi. Hukuk fakültesi öğrencilerine yönelik staj programı Anayasa Mahkemesi Akademisi (AYAM) sayfasından duyuruluyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'anayasa-mahkemesi');

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'Devlet Su İşleri Genel Müdürlüğü (DSİ)', 'dsi', '/isveren-logolari/dsi.png', 'https://www.dsi.gov.tr',
       'Kamu', 'Ankara',
       $metin$Devlet Su İşleri Genel Müdürlüğü (DSİ), Tarım ve Orman Bakanlığı'na bağlı kamu kurumudur. Yükseköğretim staj başvuruları Ulusal Staj Programı üzerinden alınıyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'dsi');

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'Hukuk Fakültesi Öğrencileri Kış Stajı 2027',
  'Hukuk Fakültesi Öğrencileri',
  $metin$Anayasa Mahkemesi, anayasa yargısıyla ilgilenen hukuk fakültesi öğrencilerine tam zamanlı staj imkânı sunuyor. Staj boyunca norm denetimi ve bireysel başvuru başta olmak üzere Mahkemenin görev alanındaki konularda farklı birimlerde deneyim kazanılıyor.

Staj dönemleri (her grup için 40-55 kişi):
- 1. grup: 11-22 Ocak 2027
- 2. grup: 25 Ocak - 5 Şubat 2027
- 3. grup: 8-19 Şubat 2027
Her öğrenci gruplardan yalnız birine başvurabiliyor.

Başvuru belgeleri: fotoğraflı özgeçmiş, öğrenci belgesi, güncel transkript, niyet mektubu ve e-Devlet'ten alınan adli sicil kaydı belgesi.

Başvurular 8-11 Aralık 2026 arasında çevrim içi başvuru sisteminden yapılıyor; sonuçlar 25 Aralık 2026'da açıklanacak. Kabul edilenlerin staj dönemini kapsayan ferdi kaza sigortası yaptırması isteniyor.

Ayrıntılar ve başvuru: ayam.anayasa.gov.tr/tr/staj$metin$,
  array[
    $metin$Türkiye Cumhuriyeti vatandaşı olmak$metin$,
    $metin$Bir üniversitenin hukuk fakültesinde öğrenci olmak$metin$,
    $metin$2026-2027 eğitim-öğretim yılında 4. sınıf öğrencisi olmak$metin$
  ]::text[],
  'Ankara', 'TR', 'On-site', 'general',
  date '2026-12-11', 'published', 'manual', 'external',
  'https://ayam.anayasa.gov.tr/tr/staj', 'https://ayam.anayasa.gov.tr/tr/staj', 'https://ayam.anayasa.gov.tr/tr/staj',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 10 Aralık 2026 (staj-ilanlari-sirket-sayfalari.xlsx)", "kaynak": "ayam.anayasa.gov.tr/tr/staj", "son_tarih_kaynagi": "kurum sayfası: başvuru 8-11 Aralık 2026", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'anayasa-mahkemesi'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'Hukuk Fakültesi Öğrencileri Kış Stajı 2027'
  );

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  '2027 Yaz Dönemi Yükseköğretim Stajı (Merkez Teşkilatı)',
  '2027 Yılı Yükseköğretim Staj Başvuru İşlemleri',
  $metin$DSİ Genel Müdürlüğü, merkez teşkilatı birimlerinde (Ankara) 2027 yaz döneminde ön lisans ve lisans öğrencilerine staj imkânı sunuyor. Merkez teşkilatında yalnız büro ve laboratuvar stajı yapılıyor; arazi (saha) stajı bölge müdürlüklerinde.

Başvurular 26 Ekim - 14 Aralık 2026 arasında Ulusal Staj Programı (ulusalstajprogrami.iskur.gov.tr) üzerinden alınıyor. Bölge müdürlüklerinde staj yapmak isteyenler başvuruda ilgili bölge müdürlüğünün bulunduğu ili seçiyor; teklif kabul edildikten sonra il ve ilçe değiştirilemiyor.

Ulusal Staj Programı kapsamında staj süresinin en az 20 iş günü olması öneriliyor. Staj tarihleri yaz okulu ile çakışmamalı; devam zorunlu.

Ayrıntılar: dsi.gov.tr/Duyuru/Detay/19151$metin$,
  array[
    $metin$Ön lisans ya da lisans öğrencisi olmak$metin$,
    $metin$Başvuruyu Ulusal Staj Programı üzerinden yapmak (e-Devlet ile giriş)$metin$
  ]::text[],
  'Ankara', 'TR', 'On-site', 'general',
  date '2026-12-14', 'published', 'manual', 'external',
  'https://ulusalstajprogrami.iskur.gov.tr', 'https://dsi.gov.tr/Duyuru/Detay/19151', 'https://dsi.gov.tr/Duyuru/Detay/19151',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 10 Aralık 2026 (staj-ilanlari-sirket-sayfalari.xlsx)", "kaynak": "dsi.gov.tr/Duyuru/Detay/19151", "son_tarih_kaynagi": "kurum duyurusu: başvuru 26 Ekim-14 Aralık 2026", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'dsi'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = '2027 Yaz Dönemi Yükseköğretim Stajı (Merkez Teşkilatı)'
  );
