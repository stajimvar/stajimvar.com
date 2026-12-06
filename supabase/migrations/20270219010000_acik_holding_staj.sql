/*
  AÇIK HOLDİNG — STAJ VE YENİ MEZUN BAŞVURULARI (6 Aralık 2026)

  Yönetici resmî bağlantıyı verdi, ilan Açık Holding'in kendi kariyer
  sitesinde doğrulandı (6 Aralık 2026):
    kariyer.acik.com/jobs/1500000021
    "Staj ve Yeni Mezun Başvuruları", İstanbul, Genç Yetenek Genel
    Başvuru, son başvuru 8 Aralık 2026.
  Bu bir genel başvuru ilanı: başvurular aday havuzunda değerlendirilip
  uygun staj ya da yeni mezun pozisyonu oluşunca iletişime geçiliyor.
  Metinde böyle yazıyor.

  YAPILANLAR
    1. Açık Holding şirket kaydı, acik.com'daki kurumsal logonun simgesiyle
       (public/isveren-logolari/acik-holding.png). Varsa yeniden eklenmiyor.
    2. İlan: dış başvuru resmî ilan sayfasına (takip parametresi yok),
       son başvuru 8 Aralık 2026. Aynı şirkette aynı başlık varsa eklenmiyor.

  YAYIN KAPISI (ilan_yayin_kapisi): kimlik set_config ile YALNIZ bu işlem
  için veriliyor ve işlem bitince düşüyor.

  GERİ ALMA
    update public.listings set status = 'closed'
    where title = 'Staj ve Yeni Mezun Başvuruları'
      and company_id = (select id from public.companies where slug = 'acik-holding')
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'Açık Holding', 'acik-holding', '/isveren-logolari/acik-holding.png', 'https://acik.com',
       'Teknoloji', 'İstanbul',
       $metin$Açık Holding, 12 ülkede faaliyet gösteren 25 şirketi ve 3.000'i aşkın çalışanıyla teknoloji merkezli bir şirketler topluluğudur. Telekomünikasyon ve bilişim teknolojileri, havacılık ve savunma sanayii, mühendislik, inşaat ve gayrimenkul, dijital altyapı teknolojileri, sağlık ve sağlık teknolojileri ile turizm alanlarında faaliyet gösterir.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'acik-holding');

insert into public.listings (company_id, title, source_title, description, required_skills, city, il, country_code, work_type,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'Staj ve Yeni Mezun Başvuruları',
  'Staj ve Yeni Mezun Başvuruları',
  $metin$Açık Holding bünyesinde oluşabilecek staj ve yeni mezun pozisyonları için genel başvuru ilanıdır. Başvurular adayların eğitim alanları, ilgi alanları ve yetkinlikleri doğrultusunda değerlendirilir; uygun fırsat oluştuğunda iletişime geçilmek üzere aday havuzunda tutulur.

Kimler başvurabilir:
- Üniversitelerin ön lisans ve lisans programlarında öğrenim gören öğrenciler
- Zorunlu veya gönüllü staj yapmak isteyenler
- Yeni mezunlar ve mezuniyet aşamasındaki adaylar
- Teknoloji, mühendislik ve kurumsal fonksiyonlarda kariyer hedefleyenler

Açık Holding; telekomünikasyon ve bilişim teknolojileri, havacılık ve savunma sanayii, mühendislik, inşaat ve gayrimenkul, dijital altyapı teknolojileri, sağlık ve sağlık teknolojileri ile turizm alanlarında faaliyet gösteren teknoloji merkezli bir şirketler topluluğudur.

Başvuru için Açık Kariyer sitesinde ücretsiz aday hesabı gerekiyor.$metin$,
  array[
    $metin$Ön lisans ya da lisans öğrencisi ya da yeni mezun olmak$metin$,
    $metin$Kariyerine teknoloji ve bilişim sektöründe yön vermek istemek$metin$,
    $metin$Analitik düşünme ve problem çözme becerisi$metin$,
    $metin$Güçlü iletişim ve takım çalışmasına yatkınlık$metin$,
    $metin$Sorumluluk bilinci yüksek, proaktif ve sonuç odaklı olmak$metin$
  ]::text[],
  'İstanbul', 'İstanbul', 'TR', 'On-site',
  date '2026-12-08', 'published', 'manual', 'external',
  'https://kariyer.acik.com/jobs/1500000021', 'https://kariyer.acik.com/jobs/1500000021', 'https://kariyer.acik.com/jobs/1500000021',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici bağlantısı 6 Aralık 2026", "kaynak": "kariyer.acik.com", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'acik-holding'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'Staj ve Yeni Mezun Başvuruları'
  );
