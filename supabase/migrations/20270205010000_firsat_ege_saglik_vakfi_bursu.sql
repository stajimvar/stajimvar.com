-- FIRSAT: EGE SAĞLIK VAKFI SAĞLIK BİLİMLERİ ÖĞRENCİ BURS PROGRAMI 2026-2027
-- (1 Aralık 2026, kullanıcı teslimi)
--
-- Kaynak: egesaglikvakfi.com.tr ana sayfasındaki resmî duyuru (vakfın kendi
-- sitesi). Duyuruda yazanlar: başvuru tarihleri 01/09/2026 - 07/12/2026,
-- Türkiye'de bir devlet üniversitesinde sağlık bilimleri veya sağlık
-- hizmetleri alanında öğrenim görmek, KYK dışında burs almıyor olmak,
-- burs karşılıksız (geri ödeme ve bağış zorunluluğu yok).
-- Başvuru evrakla vakıf adresine yapılıyor (İzmir, Alsancak).
--
-- Bölüm/sınıf/şehir dizileri BOŞ: uygunluk yalnız *_verified_at damgasıyla
-- kullanılıyor, şartlar açıklamada düz metin. Tutar duyuruda yok.
-- Logo: vakfın kendi sitesindeki simge (public/kurum-logolari/ege-saglik-vakfi.png).
--
-- Tekrar çalıştırılabilir: aynı slug varsa dokunulmuyor.

insert into public.opportunities (
  slug, title, organization_name, organization_logo_url, opportunity_type,
  short_description, description, eligibility, countries, repayable,
  application_start_at, application_deadline,
  application_url, source_url, canonical_source_url,
  status, verified_at, last_checked_at, published_at, import_method, academic_year
)
select
  'ege-saglik-vakfi-saglik-bilimleri-bursu-2026-2027',
  'Ege Sağlık Vakfı Sağlık Bilimleri Öğrenci Burs Programı 2026-2027',
  'Ege Sağlık Vakfı',
  '/kurum-logolari/ege-saglik-vakfi.png',
  'scholarship',
  'Devlet üniversitelerinde sağlık bilimleri ve sağlık hizmetleri alanında okuyan öğrencilere karşılıksız burs.',
  'Ege Sağlık Vakfı, sağlık alanında eğitim gören başarılı ve maddi desteğe ihtiyaç duyan öğrencilere '
    || 'karşılıksız burs veriyor. Değerlendirmede not ortalamasıyla birlikte ekonomik ihtiyaç ve yaşam '
    || 'koşulları da dikkate alınıyor. Başvuru formu, kendini tanıtım ve burs talep yazısı, öğrenci belgesi, '
    || 'transkript (yeni öğrenciler için YKS ve yerleştirme belgesi), ikametgâh, vukuatlı nüfus kayıt örneği '
    || 've aile gelir belgeleriyle vakfa yapılıyor. Gerekli belgeler ve yönetmelik vakfın resmî duyurusunda.',
  'Türkiye''de bir devlet üniversitesinde sağlık bilimleri veya sağlık hizmetleri alanında öğrenim görmek '
    || '(2026-2027''de yeni yerleşmiş ya da devam eden), KYK dışında başka bir burs almıyor olmak ve maddi '
    || 'desteğe ihtiyaç duymak.',
  array['Türkiye'],
  false,
  '2026-09-01 00:00:00+03',
  '2026-12-07 23:59:59+03',
  'https://egesaglikvakfi.com.tr/',
  'https://egesaglikvakfi.com.tr/',
  'https://egesaglikvakfi.com.tr/',
  'published', now(), now(), now(), 'kullanici-teslimi', '2026-2027'
where not exists (
  select 1 from public.opportunities where slug = 'ege-saglik-vakfi-saglik-bilimleri-bursu-2026-2027'
);
