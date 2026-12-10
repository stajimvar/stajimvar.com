/*
  ASELSAN a YETENEK 3 — İLAN (10 Aralık 2026, yönetici isteği)

  Yönetici staj-ilanlari-ek-aralik-2026.xlsx dosyasını verdi. ASELSAN'ın
  program sayfası tarayıcıda oluşturuluyor (makine-okunur ilan verisi yok),
  otomatik kaynak hattına uymuyor. İŞKUR ve Anayasa Mahkemesi ilanlarındaki
  gibi (20270217010000, 20270301010000) elle ve logosuyla ekleniyor.

  KAYNAK (10 Aralık 2026'da resmî sayfadan okundu)
    aselsan.com/tr/ayetenek3 — lisans 3. sınıf öğrencilerine yönelik,
    yaklaşık 4 aylık, haftada 1 gün çalışılan yetenek programı. Son başvuru
    21 Aralık 2026. Başvuru ASELSAN'ın kendi başvuru sisteminden
    (login.aselsan.com.tr, "Hemen Başvur"). Olanaklar ve bölümler sayfada
    şirketin kendi beyanı.

  LOGO: depoda zaten olan ASELSAN simgesi, 128x128 PNG
  (public/isveren-logolari/aselsan.png), sitedeki simgeyle aynı amblem.

  YAYIN KAPISI: kimlik set_config ile YALNIZ bu işlem için veriliyor.
  Aynı şirkette aynı başlık varsa eklenmiyor, son gün geçince bağlantı
  kontrolü kapatır.

  GERİ ALMA
    update public.listings set status = 'closed'
     where company_id = (select id from public.companies where slug = 'aselsan')
       and title = 'a Yetenek 3 Programı'
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'ASELSAN', 'aselsan', '/isveren-logolari/aselsan.png', 'https://www.aselsan.com',
       'Savunma ve Elektronik', 'Ankara',
       $metin$ASELSAN, savunma elektroniği alanında faaliyet gösteren bir Türk şirketidir. Öğrencilere yönelik yetenek ve staj programlarını kendi kariyer sayfasından duyuruyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'aselsan');

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'a Yetenek 3 Programı',
  'a Yetenek 3',
  $metin$a Yetenek 3, ASELSAN'ın lisans 3. sınıf öğrencilerine yönelik yetenek programı. Öğrenciler eğitimleri sürerken yaklaşık 4 ay boyunca haftada 1 gün ASELSAN'da çalışarak ilgi duydukları alanları erken keşfediyor. Program a Yetenek 4 programını da destekliyor.

Kimler başvurabilir: yurt içindeki üniversitelerin lisans programlarında 3. sınıfın ilk dönemini bitirip ikinci dönemine geçen, yazdan sonra 4. sınıfa geçebilecek ve sayfada listelenen bölümlerde (elektrik-elektronik, bilgisayar, yazılım, yapay zekâ, makine, endüstri, havacılık ve uzay, malzeme, kimya mühendisliği ve benzeri) okuyan öğrenciler.

ASELSAN'ın sayfasında belirttiği olanaklar: haftada 1 gün çalışma karşılığı asgari ücretin yarısı, hayat sigortası, servis, kahvaltı ve öğle yemeği; mentorluk, teknik ve kişisel gelişim eğitimleri, teknik projelerde çalışma ve dönem sonu proje sunumu. Programı başarıyla tamamlayanlara a Yetenek Yaz Stajı ve a Yetenek 4 programlarına doğrudan geçiş imkânı.

Seçme süreci Kasım-Mart arasında: genel yetenek testi, yetkinlik değerlendirme uygulaması, teknik komisyon mülakatları.

Son başvuru: 21 Aralık 2026. Ayrıntılar: aselsan.com/tr/ayetenek3$metin$,
  array[
    $metin$Yurt içinde bir üniversitenin lisans programında 3. sınıf öğrencisi olmak (yazdan sonra 4. sınıfa geçebilecek)$metin$,
    $metin$Sayfada listelenen mühendislik bölümlerinden birinde okumak$metin$,
    $metin$ASELSAN işe alım kriterlerini sağlamak$metin$
  ]::text[],
  'Ankara', 'TR', 'On-site', 'general',
  date '2026-12-21', 'published', 'manual', 'external',
  'https://login.aselsan.com.tr/Login.aspx?app=YETENEKBASVURU', 'https://www.aselsan.com/tr/ayetenek3', 'https://www.aselsan.com/tr/ayetenek3',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 10 Aralık 2026 (staj-ilanlari-ek-aralik-2026.xlsx)", "kaynak": "aselsan.com/tr/ayetenek3", "son_tarih_kaynagi": "şirket sayfası: Son Başvuru Tarihi 21 Aralık 2026", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'aselsan'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'a Yetenek 3 Programı'
  );
