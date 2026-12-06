/*
  İŞ BANKASI MASTERCLASS DİJİTAL GELİŞİM PROGRAMI 2027 — İLAN (6 Aralık 2026)

  Yönetici isteğiyle eklendi, başvuru bankanın resmî kariyer sitesine
  yönleniyor. Sitede yoktu (ne ilan ne şirket kaydı).

  KAYNAK (6 Aralık 2026'da açıldı)
    ik.isbank.com.tr/is-ilani-detayi/masterclass-dijital-gelisim-programi-2027-2026MCDGP1
    Son başvuru 11 Aralık 2026, 20 iş günü, tamamen online, Genel Müdürlük
    ve Bilgi Teknolojileri. Koşullar sayfadan aynen özetlendi.

  YAPILANLAR
    1. Türkiye İş Bankası şirket kaydı, depoda zaten bulunan resmî logoyla
       (public/isveren-logolari/is-bankasi.png). Varsa yeniden eklenmiyor.
    2. İlan: uzaktan, dış başvuru, son başvuru 11 Aralık 2026. Aynı şirkette
       aynı başlık varsa eklenmiyor.

  YAYIN KAPISI (ilan_yayin_kapisi): kimlik set_config ile YALNIZ bu işlem
  için veriliyor ve işlem bitince düşüyor.

  GERİ ALMA
    update public.listings set status = 'closed'
    where title = 'MasterClass Dijital Gelişim Programı 2027'
      and company_id = (select id from public.companies where slug = 'is-bankasi')
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'Türkiye İş Bankası', 'is-bankasi', '/isveren-logolari/is-bankasi.png', 'https://ik.isbank.com.tr',
       'Bankacılık ve finans', 'İstanbul',
       $metin$Türkiye İş Bankası, bankacılık ve teknoloji birimleri bulunan mevduat bankasıdır. Staj ve gelişim programlarına başvurular bankanın kariyer sitesinden alınıyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'is-bankasi');

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, uzaktan, duration,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'MasterClass Dijital Gelişim Programı 2027',
  'MasterClass Dijital Gelişim Programı 2027',
  $metin$MasterClass Dijital Gelişim Programı; eğitim, seminer ve proje deneyimiyle profesyonel hayata hazırlandığın ve Türkiye İş Bankası'nı yakından tanıdığın 20 iş günü süreli, tamamen online bir gelişim programıdır.

Programda Genel Müdürlük ve Bilgi Teknolojileri bölümlerinde, eşleştiğin bölümde aktif bir araştırma projesi yürütürsün; proje boyunca alanında uzman çalışanlarla düzenli görüşmeler yaparsın. Bankacılık oturumlarıyla bankanın farklı birimlerini ve sektörü tanır, kişisel ve mesleki gelişim eğitimlerine katılırsın.

Programı başarıyla tamamlayanlar katılım sertifikası alır. Karşılıklı memnuniyet olursa ve kadro uygunsa Part-Time Uzman Yardımcısı ya da Sistem Uzmanı olarak çalışma imkânı bulunuyor.

İşe alım süreci: başvuru, genel yetenek sınavı, motivasyon videosu, eğitim sertifikası, online mülakat, belge hazırlama ve onay. Başvuru için bankanın kariyer sitesine üye olmak gerekiyor.$metin$,
  array[
    $metin$Türkiye Cumhuriyeti vatandaşı olmak$metin$,
    $metin$01.09.2028 öncesinde mezun olma koşuluyla lisans 3. ya da 4. sınıf öğrencisi ya da yüksek lisans öğrencisi olmak; program boyunca öğrenciliğin sürmesi$metin$,
    $metin$01.01.2000 tarihinden sonra doğmuş olmak$metin$,
    $metin$Bilgi Teknolojileri için Mühendislik, Matematik, Yönetim Bilişim Sistemleri ya da İstatistik öğrencisi olmak (Genel Müdürlük için bölüm koşulu yok)$metin$,
    $metin$Çok iyi seviyede İngilizce$metin$,
    $metin$Daha önce bankanın staj ya da gelişim programlarından birine katılmamış olmak$metin$
  ]::text[],
  null, 'TR', 'Remote', true, '20 iş günü, tamamen online',
  date '2026-12-11', 'published', 'manual', 'external',
  'https://ik.isbank.com.tr/is-ilani-detayi/masterclass-dijital-gelisim-programi-2027-2026MCDGP1',
  'https://ik.isbank.com.tr/is-ilani-detayi/masterclass-dijital-gelisim-programi-2027-2026MCDGP1',
  'https://ik.isbank.com.tr/is-ilani-detayi/masterclass-dijital-gelisim-programi-2027-2026MCDGP1',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 6 Aralık 2026", "kaynak": "ik.isbank.com.tr", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'is-bankasi'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'MasterClass Dijital Gelişim Programı 2027'
  );
