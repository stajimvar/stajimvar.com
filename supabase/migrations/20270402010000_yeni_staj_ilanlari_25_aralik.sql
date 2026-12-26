/*
  YENİ STAJ İLANLARI — 18 İLAN (25 Aralık 2026, kullanıcı onayı)

  Kullanıcı sitede olmayan güncel staj ilanlarının bulunmasını istedi ve
  bulunan listeye "Ekle" dedi. Her ilan 25 Aralık 2026'da kurumun kendi
  kariyer/duyuru sayfasında açık olarak görüldü; açıklamalar StajımVar'ın
  kendi cümleleri (kaynak metin kopyalanmadı). Rakip ilan sitelerinden
  (Kariyer.net, Youthall, Anbean vb.) yalnız olan ilanlar eklenmedi.

  Resmî sayfası son tarihi göstermediği için eklenmeyenler: UN OCHA CMCS
  Intern (careers.un.org açılmadı), IOM Türkiye Communications Intern ve
  UNDP ICPSD Research Intern (Oracle sayfası yalnız başlık veriyor).

  Şirketler yoksa logosuz `manual` kayıtla açılıyor; L'Oréal, Danone ve
  TikTok kayıtları zaten var. Aynı şirkette aynı başlık varsa ilan
  eklenmiyor, tekrar çalıştırılabilir.

  YAYIN KAPISI (ilan_yayin_kapisi): kimlik set_config ile YALNIZ bu işlem
  için veriliyor ve işlem bitince düşüyor.

  GERİ ALMA
    update public.listings set status = 'closed'
     where origin = 'manual'
       and raw->>'ekleme' = 'elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)'
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Johnson & Johnson$metin$, 'johnson-johnson', 'https://www.careers.jnj.com', $metin$İlaç ve sağlık$metin$, $metin$İstanbul$metin$, $metin$Johnson & Johnson, ilaç ve tıbbi teknoloji alanında faaliyet gösteren uluslararası sağlık şirketidir. Türkiye'deki staj ilanları şirketin kariyer sitesinde yayımlanıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'johnson-johnson');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Midas$metin$, 'midas', 'https://jobs.lever.co/getmidas', $metin$Finansal teknoloji$metin$, $metin$İstanbul$metin$, $metin$Midas, Türkiye'de hisse senedi ve fon yatırımı için mobil uygulama sunan finansal teknoloji şirketidir. Açık pozisyonları Lever üzerindeki kariyer sayfasında listeleniyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'midas');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$OYAK Maden Metalürji$metin$, 'oyak-maden-metalurji', 'https://ommkariyer.erdemir.com.tr', $metin$Demir-çelik ve madencilik$metin$, $metin$İstanbul$metin$, $metin$OYAK Maden Metalürji; Erdemir, İsdemir ve grup şirketlerini kapsayan demir-çelik ve madencilik grubudur. Uzun dönem staj ve yarı zamanlı öğrenci programları grubun kariyer sitesinden duyuruluyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'oyak-maden-metalurji');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Alfa Laval$metin$, 'alfa-laval', 'https://career.alfalaval.com', $metin$Makine ve endüstriyel teknoloji$metin$, $metin$İstanbul$metin$, $metin$Alfa Laval, ısı transferi, ayrıştırma ve akışkan teknolojileri üreten İsveç merkezli sanayi şirketidir. İstanbul ofisindeki staj ve yarı zamanlı öğrenci pozisyonları şirketin kariyer sitesinde yayımlanıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'alfa-laval');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$UNESCO Türkiye Millî Komisyonu$metin$, 'unesco-turkiye-milli-komisyonu', 'https://www.unesco.org.tr', $metin$Kamu$metin$, $metin$Ankara$metin$, $metin$UNESCO Türkiye Millî Komisyonu, Türkiye'nin UNESCO ile ilişkilerini yürüten kurumdur. Dönemlik staj programları Komisyonun kendi duyuru sayfasından açıklanıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'unesco-turkiye-milli-komisyonu');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$UNHCR Türkiye$metin$, 'unhcr-turkiye', 'https://www.unhcr.org/tr', $metin$Uluslararası kuruluş$metin$, $metin$Ankara$metin$, $metin$BM Mülteciler Yüksek Komiserliği (UNHCR) Türkiye temsilciliği, mülteci ve sığınmacıların korunması için çalışan BM kuruluşudur. Staj başvuruları sürekli açık bir aday havuzuna alınıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'unhcr-turkiye');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$U.S. Commercial Service Türkiye$metin$, 'us-commercial-service-turkiye', 'https://www.trade.gov/turkiye', $metin$Uluslararası kuruluş$metin$, $metin$Ankara$metin$, $metin$U.S. Commercial Service, ABD Ticaret Bakanlığı'nın ticari hizmetler birimidir. Türkiye'de Ankara ve İzmir ofisleri üniversite öğrencilerine zorunlu staj imkânı sunuyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'us-commercial-service-turkiye');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Karadeniz Ekonomik İşbirliği Örgütü (KEİ)$metin$, 'kei-bsec', 'https://bsec-organization.org', $metin$Uluslararası kuruluş$metin$, $metin$İstanbul$metin$, $metin$Karadeniz Ekonomik İşbirliği Örgütü (KEİ/BSEC), merkezi İstanbul'da bulunan bölgesel ekonomik işbirliği örgütüdür. Daimi Uluslararası Sekretarya dönemlik stajyer kabul ediyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'kei-bsec');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$İstanbul Politikalar Merkezi (IPC)$metin$, 'istanbul-politikalar-merkezi', 'https://ipc.sabanciuniv.edu', $metin$Araştırma ve düşünce kuruluşu$metin$, $metin$İstanbul$metin$, $metin$İstanbul Politikalar Merkezi, Sabancı Üniversitesi bünyesinde çalışan bağımsız bir politika araştırma merkezidir. Araştırma ve idari işler için dönemlik stajyer kabul ediyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'istanbul-politikalar-merkezi');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Goethe-Institut Ankara$metin$, 'goethe-institut-ankara', 'https://www.goethe.de/ins/tr/de/sta/ank.html', $metin$Kültür ve eğitim$metin$, $metin$Ankara$metin$, $metin$Goethe-Institut, Almanya'nın uluslararası kültür ve dil enstitüsüdür. Ankara şubesi Almanca bilen üniversite öğrencilerine zorunlu staj imkânı veriyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'goethe-institut-ankara');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$Alman-Türk Ticaret ve Sanayi Odası (AHK Türkiye)$metin$, 'ahk-turkiye', 'https://turkiye.ahk.de', $metin$Ticaret odası$metin$, $metin$İstanbul$metin$, $metin$Alman-Türk Ticaret ve Sanayi Odası (AHK Türkiye), Alman ve Türk şirketleri arasındaki ticari ilişkileri destekleyen ikili ticaret odasıdır. Departmanlarında 3-6 aylık stajlar için yıl boyu başvuru alıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'ahk-turkiye');

insert into public.companies (name, slug, website_url, industry, location, description, origin)
select $metin$BMC Otomotiv$metin$, 'bmc-otomotiv', 'https://bmc.com.tr', $metin$Otomotiv ve savunma$metin$, $metin$İzmir$metin$, $metin$BMC, ticari ve askeri araçlar üreten Türk otomotiv ve savunma sanayii şirketidir. Zorunlu stajını yapacak üniversite öğrencilerine yaz döneminde kısa süreli staj imkânı tanıyor.$metin$, 'manual'
where not exists (select 1 from public.companies where slug = 'bmc-otomotiv');

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$İş Geliştirme Uzun Dönem Stajyeri (Dermatolojik Güzellik)$metin$, $metin$Business Development WINtern, Dermatological Beauty$metin$, $metin$L'Oréal Türkiye, Dermatolojik Güzellik bölümünde iş geliştirme ekibine destek olacak uzun dönem stajyer arıyor. Bu bölüm, eczane ve dermokozmetik kanalında satılan markaları kapsıyor; stajyer pazar ve satış verilerinin takibi, müşteri ve kanal analizleri ile ekip projelerinde görev alıyor.

Program WINtern adıyla yürütülüyor ve en az altı ay sürüyor. Okul döneminde haftada en az iki buçuk gün çalışılıyor, hibrit düzen uygulanıyor ve staj ücretli.

Başvurular L'Oréal'in kariyer sitesinden yapılıyor; ilan 1 Aralık 2026'da yayımlandı ve sabit bir son başvuru tarihi belirtilmedi.$metin$,
  array[$metin$Lisans 3. veya 4. sınıf ya da yüksek lisans 1. sınıf öğrencisi olmak$metin$, $metin$En erken Ocak 2028'de mezun olacak olmak$metin$, $metin$Çok iyi düzeyde İngilizce$metin$, $metin$Haftada en az 2,5 gün çalışabilmek$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'Hybrid', $metin$En az 6 ay, haftada en az 2,5 gün$metin$, true, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://careers.loreal.com/en/job/istanbul/business-development-wintern-dermatological-beauty/3456/47284758400$metin$, $metin$https://careers.loreal.com/en/job/istanbul/business-development-wintern-dermatological-beauty/3456/47284758400$metin$, $metin$https://careers.loreal.com/en/job/istanbul/business-development-wintern-dermatological-beauty/3456/47284758400$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://careers.loreal.com/en/job/istanbul/business-development-wintern-dermatological-beauty/3456/47284758400", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'loreal'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$İş Geliştirme Uzun Dönem Stajyeri (Dermatolojik Güzellik)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Perakende Medya Uzun Dönem Stajyeri (Retail Media)$metin$, $metin$Retail Media WINtern$metin$, $metin$L'Oréal Türkiye, e-ticaret ve perakende platformlarındaki reklam ve medya çalışmalarını yürüten Retail Media ekibine uzun dönem stajyer alıyor. Stajyer kampanya planlaması, performans raporları ve perakendecilerle yürütülen ortak projelerde ekibe destek veriyor.

WINtern programı en az altı ay sürüyor; okul döneminde haftada en az iki buçuk gün, hibrit düzende çalışılıyor ve staj ücretli. İleri düzey MS Office bilgisi bekleniyor.

Başvuru L'Oréal'in kariyer sitesinden yapılıyor; ilan 18 Aralık 2026'da yayımlandı ve son başvuru tarihi belirtilmedi.$metin$,
  array[$metin$Lisans 3. veya 4. sınıf ya da yüksek lisans 1. sınıf öğrencisi olmak$metin$, $metin$En erken Ocak 2028'de mezun olacak olmak$metin$, $metin$Çok iyi düzeyde İngilizce$metin$, $metin$İleri düzey MS Office$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'Hybrid', $metin$En az 6 ay, haftada en az 2,5 gün$metin$, true, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://careers.loreal.com/es/trabajo/estambul/retail-media-wintern/3456/47872557056$metin$, $metin$https://careers.loreal.com/es/trabajo/estambul/retail-media-wintern/3456/47872557056$metin$, $metin$https://careers.loreal.com/es/trabajo/estambul/retail-media-wintern/3456/47872557056$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://careers.loreal.com/es/trabajo/estambul/retail-media-wintern/3456/47872557056", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'loreal'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Perakende Medya Uzun Dönem Stajyeri (Retail Media)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Sağlık Ekonomisi ve Pazar Erişimi (HEMAR) Stajyeri$metin$, $metin$HEMAR / Market Access Intern$metin$, $metin$Johnson & Johnson Innovative Medicine Türkiye, sağlık ekonomisi, pazar erişimi ve geri ödeme (HEMAR) ekibinde bir yıl sürecek staj için iki stajyer arıyor. Stajyerler ilaç fiyatlarının ve geri ödeme kararlarının takibi, sağlık politikası araştırmaları ve kurumlara sunulacak dosyaların hazırlanmasında ekibe destek oluyor.

Staj İstanbul ofisinde, tam zamanlı ve 12 ay sürüyor. Staj boyunca öğrenci statüsünün devam etmesi gerekiyor.

Başvurular J&J'nin kariyer sitesinden (ilan kodu R-114755) yapılıyor; ilanda son başvuru tarihi yok.$metin$,
  array[$metin$Eczacılık, kimya, mühendislik, iktisat veya ilgili bölümlerde en az 3. sınıf öğrencisi olmak$metin$, $metin$Staj süresince öğrenciliğin devam etmesi$metin$, $metin$İyi düzeyde İngilizce$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$12 ay, tam zamanlı$metin$, null, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://www.careers.jnj.com/en/jobs/r-114755/hemar-intern/$metin$, $metin$https://www.careers.jnj.com/en/jobs/r-114755/hemar-intern/$metin$, $metin$https://www.careers.jnj.com/en/jobs/r-114755/hemar-intern/$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://www.careers.jnj.com/en/jobs/r-114755/hemar-intern/", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'johnson-johnson'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Sağlık Ekonomisi ve Pazar Erişimi (HEMAR) Stajyeri$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Hukuk Stajyeri$metin$, $metin$Legal Intern$metin$, $metin$Yatırım uygulaması Midas, hukuk ve uyum ekibinde çalışacak bir hukuk stajyeri arıyor. Stajyer sözleşmelerin incelenmesi, sermaye piyasası mevzuatına dair araştırmalar ve hukuki belgelerin hazırlanmasında ekibe yardım ediyor; dava ve icra takibi süreçlerine de destek veriyor.

Ekip hukuk teknolojisi ve yapay zekâ araçlarıyla iş akışlarını iyileştirmeye önem veriyor. Staj İstanbul'da hibrit düzende yürütülüyor.

Başvuru Midas'ın Lever üzerindeki kariyer sayfasından yapılıyor; ilanda son başvuru tarihi belirtilmemiş.$metin$,
  array[$metin$Hukuk fakültesi öğrencisi ya da yeni mezun olmak$metin$, $metin$Hukuk bürosu, şirket hukuk birimi ya da finans kurumunda yaz stajı deneyimi$metin$, $metin$Güçlü yazılı ve sözlü İngilizce$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'Hybrid', null, null, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://jobs.lever.co/getmidas/cd140d31-c956-4de9-836c-ba1540567df2$metin$, $metin$https://jobs.lever.co/getmidas/cd140d31-c956-4de9-836c-ba1540567df2$metin$, $metin$https://jobs.lever.co/getmidas/cd140d31-c956-4de9-836c-ba1540567df2$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://jobs.lever.co/getmidas/cd140d31-c956-4de9-836c-ba1540567df2", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'midas'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Hukuk Stajyeri$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Cevher Sensin Yarı Zamanlı Öğrenci Programı 2027$metin$, $metin$Cevher Sensin Part-Time Programı$metin$, $metin$OYAK Maden Metalürji grubu (Erdemir, İsdemir, Ersem ve Erdemir Mühendislik), son sınıf ve yüksek lisans öğrencilerini okula devam ederken yarı zamanlı çalıştıracağı Cevher Sensin programına davet ediyor. Katılımcılar grup şirketlerinin projelerinde görev alıyor, gelir elde ediyor ve başarılı olanlara kariyer fırsatı sunuluyor.

Program Mart ile Haziran 2027 arasında yürütülüyor. Çalışma yerleri İstanbul (Ataşehir), Karadeniz Ereğli, İskenderun ve Gebze.

Başvurular 8 Aralık 2026'da açıldı ve 3 Ocak 2027'de kapanıyor. Başvuru grubun staj başvuru sistemi üzerinden yapılıyor.$metin$,
  array[$metin$Lisans 4. sınıf ya da yüksek lisans öğrencisi olmak$metin$, $metin$İyi düzeyde İngilizce$metin$, $metin$Mart–Haziran 2027 arasında yarı zamanlı çalışabilmek$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$Mart–Haziran 2027, yarı zamanlı$metin$, true, null, 'uzun_donem', 'general',
  date '2027-01-03', 'published', 'manual', 'external',
  $metin$https://ommstaj.erdemir.com.tr/giris-yap$metin$, $metin$https://ommkariyer.erdemir.com.tr/uzun-donem-staj-detaylari$metin$, $metin$https://ommkariyer.erdemir.com.tr/uzun-donem-staj-detaylari$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://ommkariyer.erdemir.com.tr/uzun-donem-staj-detaylari", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'oyak-maden-metalurji'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Cevher Sensin Yarı Zamanlı Öğrenci Programı 2027$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Dan'Able Staj Programı (Engelli Öğrencilere Özel)$metin$, $metin$Dan'Able Internship Program for Students with Disabilities$metin$, $metin$Danone Türkiye, engelli üniversite öğrencilerine özel Dan'Able staj programıyla İstanbul genel müdürlüğünde staj imkânı sunuyor. Adaylar ilgi alanlarına göre farklı departmanlara yerleştirilmek üzere değerlendiriliyor ve gerçek projelerde deneyim kazanıyor.

Staj hibrit düzende ve yarı zamanlı; haftada en az üç iş günü çalışılması bekleniyor.

Başvurular Danone'nin kariyer sitesinden yapılıyor. İlan 25 Kasım 2026'da yayımlandı, son başvuru tarihi belirtilmedi.$metin$,
  array[$metin$Üniversite 2., 3. veya 4. sınıf öğrencisi olmak$metin$, $metin$İŞKUR'a engelli kaydı bulunmak$metin$, $metin$Haftada en az 3 gün çalışabilmek$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'Hybrid', $metin$Yarı zamanlı, haftada en az 3 gün$metin$, null, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://careers.danone.com/sea/en/jobs/danable-internship-program-for-students-with-disabilities-15209-en-us.html$metin$, $metin$https://careers.danone.com/sea/en/jobs/danable-internship-program-for-students-with-disabilities-15209-en-us.html$metin$, $metin$https://careers.danone.com/sea/en/jobs/danable-internship-program-for-students-with-disabilities-15209-en-us.html$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://careers.danone.com/sea/en/jobs/danable-internship-program-for-students-with-disabilities-15209-en-us.html", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'danone'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Dan'Able Staj Programı (Engelli Öğrencilere Özel)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Müşteri Destek Stajyeri (Ücretli, Yarı Zamanlı)$metin$, $metin$Customer Support - Paid Internship$metin$, $metin$Alfa Laval'ın İstanbul ofisi, müşteri destek ekibinde yarı zamanlı ve ücretli çalışacak bir stajyer arıyor. Stajyer müşteri siparişlerinin sisteme girilmesi, e-posta ve telefonla gelen soruların yanıtlanması ve teslimat sorunlarının lojistik ekipleriyle çözülmesinde ekibe destek veriyor.

Sipariş durumlarının takibi ve müşteri kayıtlarının düzenli tutulması da işin parçası. Çalışma ofiste ve yarı zamanlı.

Başvuru Alfa Laval'ın kariyer sitesinden yapılıyor; ilanda son başvuru tarihi belirtilmemiş.$metin$,
  array[$metin$İşletme, iletişim, tedarik zinciri, mühendislik veya ilgili bölümlerde öğrenci olmak$metin$, $metin$İyi düzeyde İngilizce$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$Yarı zamanlı$metin$, true, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://career.alfalaval.com/jobs/customer-support-paid-internship-istanbul-istanbul-turkiye-393bdf9f-2fae-4d49-b453-6b97207b4115$metin$, $metin$https://career.alfalaval.com/jobs/customer-support-paid-internship-istanbul-istanbul-turkiye-393bdf9f-2fae-4d49-b453-6b97207b4115$metin$, $metin$https://career.alfalaval.com/jobs/customer-support-paid-internship-istanbul-istanbul-turkiye-393bdf9f-2fae-4d49-b453-6b97207b4115$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://career.alfalaval.com/jobs/customer-support-paid-internship-istanbul-istanbul-turkiye-393bdf9f-2fae-4d49-b453-6b97207b4115", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'alfa-laval'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Müşteri Destek Stajyeri (Ücretli, Yarı Zamanlı)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$İç Satış Stajyeri (Yarı Zamanlı)$metin$, $metin$Inside Sales - Internship$metin$, $metin$Alfa Laval, İstanbul'daki iç satış ekibine yarı zamanlı bir stajyer alıyor. Stajyer satış ekibine ürün seçiminde teknik ve ticari bilgi desteği veriyor, CRM sistemi üzerinden teklif hazırlanmasına ve müşteri yazışmalarına yardım ediyor.

Satış verilerinin ve dokümantasyonun güncel tutulması da görevler arasında. Teknik ya da ticari bir bölümde okuyan öğrencilere uygun bir pozisyon.

Başvuru Alfa Laval'ın kariyer sitesinden yapılıyor; ilanda son başvuru tarihi belirtilmemiş.$metin$,
  array[$metin$Mühendislik, kimya, gıda teknolojisi, biyoteknoloji gibi teknik ya da ticari bölümlerde öğrenci veya yeni mezun olmak$metin$, $metin$İyi düzeyde İngilizce$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$Yarı zamanlı$metin$, null, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://career.alfalaval.com/jobs/inside-sales-internship-istanbul-istanbul-turkiye$metin$, $metin$https://career.alfalaval.com/jobs/inside-sales-internship-istanbul-istanbul-turkiye$metin$, $metin$https://career.alfalaval.com/jobs/inside-sales-internship-istanbul-istanbul-turkiye$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://career.alfalaval.com/jobs/inside-sales-internship-istanbul-istanbul-turkiye", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'alfa-laval'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$İç Satış Stajyeri (Yarı Zamanlı)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Dijital Pazarlama Stajyeri (Ücretli, Yarı Zamanlı)$metin$, $metin$Junior Digital Marketing Specialist (Paid Internship)$metin$, $metin$Alfa Laval, Türkiye pazarındaki dijital pazarlama çalışmalarına destek olacak yarı zamanlı ve ücretli bir stajyer arıyor. Stajyer web sitesinin arama motoru optimizasyonu (SEO), anahtar kelime analizi ve sayfa içi iyileştirmeler üzerinde çalışıyor.

Performans takibi Adobe Analytics ve SEMrush gibi araçlarla yapılıyor. Çalışma İstanbul ofisinde, yarı zamanlı ve saatlik ücretli.

Başvuru Alfa Laval'ın kariyer sitesinden yapılıyor; ilanda son başvuru tarihi belirtilmemiş.$metin$,
  array[$metin$Dijital pazarlama veya ilgili alanda lisans 3. sınıf ya da yüksek lisans öğrencisi olmak$metin$, $metin$İyi düzeyde İngilizce ve Türkçe$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$Yarı zamanlı$metin$, true, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://career.alfalaval.com/jobs/junior-digital-marketing-specialist-paid-internship-istanbul-istanbul-turkiye-b69705d4-30f3-4413-91c6-38aa4b1f1feb$metin$, $metin$https://career.alfalaval.com/jobs/junior-digital-marketing-specialist-paid-internship-istanbul-istanbul-turkiye-b69705d4-30f3-4413-91c6-38aa4b1f1feb$metin$, $metin$https://career.alfalaval.com/jobs/junior-digital-marketing-specialist-paid-internship-istanbul-istanbul-turkiye-b69705d4-30f3-4413-91c6-38aa4b1f1feb$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://career.alfalaval.com/jobs/junior-digital-marketing-specialist-paid-internship-istanbul-istanbul-turkiye-b69705d4-30f3-4413-91c6-38aa4b1f1feb", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'alfa-laval'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Dijital Pazarlama Stajyeri (Ücretli, Yarı Zamanlı)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Gelir Kampanyaları Stajyeri (TikTok LIVE) — 2027 Başlangıçlı$metin$, $metin$Revenue Campaign Intern (TikTok LIVE) - 2027 Start$metin$, $metin$TikTok LIVE'ın İstanbul ekibi, yayıncılara yönelik gelir kampanyalarının planlanması ve takibine destek olacak bir stajyer arıyor. Stajyer kampanya verilerini analiz ediyor ve iç ekipler ile paydaşlar arasındaki koordinasyonda görev alıyor.

Staj Ocak 2027'de başlıyor, altı ay sürüyor ve tam zamanlı. Canlı yayın ya da oyun sektöründe büyüme deneyimi ve oyunlara ilgi aranan özellikler arasında.

Başvurular TikTok'un kariyer sitesinden alınıyor ve geldikçe değerlendiriliyor.$metin$,
  array[$metin$İşletme, pazarlama, medya, iletişim ya da veriyle ilgili bir bölümde lisans öğrencisi olmak$metin$, $metin$Akıcı Türkçe ve İngilizce$metin$, $metin$Veri analizi ve iletişim becerisi$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$6 ay, tam zamanlı (Ocak 2027 başlangıç)$metin$, null, null, 'uzun_donem', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://lifeattiktok.com/search/7677545104091924741$metin$, $metin$https://lifeattiktok.com/search/7677545104091924741$metin$, $metin$https://lifeattiktok.com/search/7677545104091924741$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://lifeattiktok.com/search/7677545104091924741", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'tiktok'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Gelir Kampanyaları Stajyeri (TikTok LIVE) — 2027 Başlangıçlı$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$2027 Kış Dönemi Staj Programı$metin$, $metin$2027 Kış Dönemi UTMK Staj Programı$metin$, $metin$UNESCO Türkiye Millî Komisyonu; eğitim, doğa bilimleri, sosyal ve beşeri bilimler, kültür ile iletişim ve enformasyon alanlarında kısa süreli bir kış stajı açtı. Stajyerler Komisyonun Ankara'daki merkezinde ilgili ihtisas birimlerinin çalışmalarına katılıyor.

Staj 18 Ocak 2027'de başlıyor ve 20 iş günü sürüyor. Ön elemeyi geçen adaylar 11 Ocak 2027'de çevrim içi mülakata çağrılıyor.

Başvurular Komisyonun duyurusundaki çevrim içi form üzerinden 4 Ocak 2027'ye kadar yapılıyor.$metin$,
  array[$metin$T.C. vatandaşı olmak$metin$, $metin$En az 2. sınıfı bitirmiş, mezuniyet döneminde olmayan lisans öğrencisi olmak$metin$, $metin$Not ortalaması en az 2,72/4 (70/100)$metin$, $metin$UNESCO dillerinden birinde YDS veya dengi sınavdan en az 50 puan ya da hazırlık/dil dersinden en az 70$metin$]::text[],
  $metin$Ankara$metin$, 'TR', 'On-site', $metin$20 iş günü (18 Ocak 2027 başlangıç)$metin$, null, null, 'staj', 'public_sector',
  date '2027-01-04', 'published', 'manual', 'external',
  $metin$https://forms.gle/5yDUXabRjW2qPrdT8$metin$, $metin$https://www.unesco.org.tr/Home/AnnouncementDetail/6846$metin$, $metin$https://www.unesco.org.tr/Home/AnnouncementDetail/6846$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://www.unesco.org.tr/Home/AnnouncementDetail/6846", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'unesco-turkiye-milli-komisyonu'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$2027 Kış Dönemi Staj Programı$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Staj Programı (Sürekli Aday Havuzu)$metin$, $metin$Internships at UNHCR Türkiye$metin$, $metin$UNHCR Türkiye, stajyer adaylarını sürekli açık bir aday havuzunda topluyor ve profilleri ihtiyaç duyan birimlerle paylaşıyor. Stajyerler mülteci korumasına yönelik programlar, iletişim, idari işler ve operasyon gibi alanlarda ofis çalışmalarına katılabiliyor.

Staj iki ile altı ay arasında sürüyor; tam zamanlı stajlarda sekiz, yarı zamanlı stajlarda on iki aya kadar uzatılabiliyor. Dış finansmanı olmayan stajyerlere yaşam giderlerine katkı amaçlı harçlık veriliyor.

Başvuru, motivasyon mektubu, özgeçmiş ve P11 formunun UNHCR Türkiye'nin staj sayfasında belirtilen adrese e-postayla gönderilmesiyle yapılıyor.$metin$,
  array[$metin$Lisans veya lisansüstü öğrencisi ya da son iki yıl içinde mezun olmak$metin$, $metin$İlgili alanda en az iki yıl lisans eğitimi almış olmak$metin$, $metin$Birinci derece yakınının UNHCR'de çalışmıyor olması$metin$]::text[],
  $metin$Ankara$metin$, 'TR', 'On-site', $metin$2–6 ay$metin$, null, null, 'staj', 'global',
  null, 'published', 'manual', 'external',
  $metin$https://www.unhcr.org/tr/en/internships-unhcr$metin$, $metin$https://www.unhcr.org/tr/en/internships-unhcr$metin$, $metin$https://www.unhcr.org/tr/en/internships-unhcr$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://www.unhcr.org/tr/en/internships-unhcr", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'unhcr-turkiye'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Staj Programı (Sürekli Aday Havuzu)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Zorunlu Staj Programı (Ankara ve İzmir)$metin$, $metin$U.S. Commercial Service Türkiye Internship$metin$, $metin$ABD Ticaret Bakanlığı'na bağlı U.S. Commercial Service, Türkiye'deki Ankara ve İzmir ofislerinde işletme, ekonomi, hukuk, uluslararası ilişkiler ve dil bölümlerindeki öğrencilere yıl boyunca zorunlu staj imkânı sunuyor. Stajyerler ABD ile Türkiye arasındaki ticari ilişkilere yönelik pazar araştırmaları ve etkinlik hazırlıklarına destek veriyor.

Yaz döneminde haftada 40 saat, okul döneminde haftada en az üç tam gün çalışılıyor. Staj ücretsiz; tamamlayanlara resmî referans mektubu veriliyor. Adayların ABD hükümeti güvenlik kontrolünden geçmesi gerekiyor.

Başvuru, ön yazı ve fotoğraflı özgeçmişin Ankara ya da İzmir ofisine e-postayla gönderilmesiyle yapılıyor; sabit bir son tarih yok.$metin$,
  array[$metin$Üniversitede kayıtlı öğrenci olmak ve stajın okulca zorunlu tutulması$metin$, $metin$SGK işlemlerinin üniversite tarafından yapılması$metin$, $metin$Akıcı Türkçe ve İngilizce$metin$]::text[],
  $metin$Ankara$metin$, 'TR', 'On-site', $metin$Yazın haftada 40 saat, dönem içinde haftada en az 3 gün$metin$, false, true, 'staj', 'global',
  null, 'published', 'manual', 'external',
  $metin$https://trade.gov/internship-turkiye$metin$, $metin$https://trade.gov/internship-turkiye$metin$, $metin$https://trade.gov/internship-turkiye$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://trade.gov/internship-turkiye", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'us-commercial-service-turkiye'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Zorunlu Staj Programı (Ankara ve İzmir)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Sekretarya Staj Programı$metin$, $metin$BSEC PERMIS Internship$metin$, $metin$Merkezi İstanbul'da bulunan Karadeniz Ekonomik İşbirliği Örgütü, Daimi Uluslararası Sekretaryasında dönem başına bir stajyere yer veriyor. Stajyerler bölgesel ekonomik işbirliği, ticaret, enerji ve ulaştırma gibi çalışma alanlarında sekretaryanın araştırma ve toplantı hazırlıklarına destek oluyor.

Staj iki ile dört ay sürüyor ve altı aya kadar uzatılabiliyor. Dönemler Ocak ortası–Temmuz ortası ve Eylül ortası–Aralık ortası arasında. Staj ücretsiz; konaklama ve vize desteği verilmiyor.

Başvuru, istenen başlangıç tarihinden en az üç ay önce ön yazı, başvuru formu ve İngilizce özgeçmişle e-postayla yapılıyor.$metin$,
  array[$metin$KEİ üyesi ülke (Türkiye dahil) vatandaşı olmak$metin$, $metin$Lisans 3-4. sınıf, yüksek lisans ya da doktora öğrencisi veya son bir yılda mezun olmak$metin$, $metin$İyi düzeyde İngilizce$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$2–4 ay$metin$, false, null, 'staj', 'global',
  null, 'published', 'manual', 'external',
  $metin$https://bsec-organization.org/internship$metin$, $metin$https://bsec-organization.org/internship$metin$, $metin$https://bsec-organization.org/internship$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://bsec-organization.org/internship", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'kei-bsec'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Sekretarya Staj Programı$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Araştırma ve İdari Staj Programı$metin$, $metin$IPC Internship Programme$metin$, $metin$Sabancı Üniversitesi bünyesindeki İstanbul Politikalar Merkezi (IPC), araştırma, idari işler ve etkinlik organizasyonunda görev alacak stajyerler kabul ediyor. Stajyerler politika araştırmalarına, raporların hazırlanmasına ve merkezin düzenlediği etkinliklere destek veriyor.

Staj en az iki ay sürüyor ve haftada en az üç gün yarı zamanlı yürütülüyor. Güz, bahar ve yaz dönemlerinde stajyer alınıyor; staj ücretsiz ve gönüllülük esasına dayanıyor.

Sabit bir son başvuru tarihi yok. Ön yazı ve özgeçmiş merkezin kariyer sayfasında belirtilen adrese e-postayla gönderiliyor; kontenjan sınırlı.$metin$,
  array[$metin$Lisans son sınıf ya da yüksek lisans öğrencisi olmak$metin$, $metin$Haftada en az 3 gün çalışabilmek$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$En az 2 ay, haftada en az 3 gün$metin$, false, null, 'staj', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://ipc.sabanciuniv.edu/en/jobs-and-internships$metin$, $metin$https://ipc.sabanciuniv.edu/en/jobs-and-internships$metin$, $metin$https://ipc.sabanciuniv.edu/en/jobs-and-internships$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://ipc.sabanciuniv.edu/en/jobs-and-internships", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'istanbul-politikalar-merkezi'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Araştırma ve İdari Staj Programı$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Zorunlu Staj (Praktikum)$metin$, $metin$Praktikum am Goethe-Institut Ankara$metin$, $metin$Goethe-Institut Ankara, Almanca bilen üniversite öğrencilerine kültür programları, dil kursları ve kütüphane gibi birimlerde zorunlu staj imkânı veriyor. Stajyerler enstitünün günlük çalışmalarına ve etkinliklerine katılıyor, staj sonunda bir rapor yazıyor.

Staj dört hafta ile üç ay arasında sürüyor ve yıl boyunca yapılabiliyor.

Başvuru enstitünün sayfasındaki Almanca çevrim içi formla yapılıyor; sabit bir son tarih yok. Not: Goethe-Institut İstanbul şu an stajyer kabul etmiyor.$metin$,
  array[$metin$Türkiye'de üniversite öğrencisi olmak ve en az dört yarıyılı tamamlamış olmak$metin$, $metin$18-30 yaş arasında olmak$metin$, $metin$Almanca ve Türkçede en az B1 düzeyi$metin$, $metin$Okuldan zorunlu staj yazısı getirebilmek$metin$]::text[],
  $metin$Ankara$metin$, 'TR', 'On-site', $metin$4 hafta – 3 ay$metin$, null, true, 'staj', 'global',
  null, 'published', 'manual', 'external',
  $metin$https://www.goethe.de/ins/tr/de/sta/ank/ueb/kar/pra.html$metin$, $metin$https://www.goethe.de/ins/tr/de/sta/ank/ueb/kar/pra.html$metin$, $metin$https://www.goethe.de/ins/tr/de/sta/ank/ueb/kar/pra.html$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://www.goethe.de/ins/tr/de/sta/ank/ueb/kar/pra.html", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'goethe-institut-ankara'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Zorunlu Staj (Praktikum)$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Staj Programı$metin$, $metin$Internship at the AHK Türkiye$metin$, $metin$Alman-Türk Ticaret ve Sanayi Odası (AHK Türkiye), farklı departmanlarında üç ile altı ay sürecek stajlar için yıl boyunca çevrim içi başvuru alıyor. Stajyerler fuar ve etkinlik organizasyonu, pazar araştırması, üyelik hizmetleri ve mesleki eğitim projeleri gibi alanlarda çalışabiliyor.

Zorunlu staj yapan öğrenciler ve hukuk stajyerleri de kabul ediliyor. Başvurunun, staj yapılmak istenen dönemden yaklaşık altı ay önce yapılması öneriliyor.

Başvuru AHK Türkiye'nin staj sayfasındaki çevrim içi başvuru bağlantısından yapılıyor; sabit bir son tarih yok.$metin$,
  array[$metin$İyi düzeyde Türkçe ve Almanca$metin$, $metin$Ekonomi veya ilgili bir bölümde en az 5. yarıyılda olmak$metin$]::text[],
  $metin$İstanbul$metin$, 'TR', 'On-site', $metin$3–6 ay$metin$, null, true, 'staj', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://turkiye.ahk.de/en/about-us/internship-at-the-ahk-tuerkiye$metin$, $metin$https://turkiye.ahk.de/en/about-us/internship-at-the-ahk-tuerkiye$metin$, $metin$https://turkiye.ahk.de/en/about-us/internship-at-the-ahk-tuerkiye$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://turkiye.ahk.de/en/about-us/internship-at-the-ahk-tuerkiye", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'ahk-turkiye'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Staj Programı$metin$);

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, duration, is_paid, mandatory_staj_accepted, ilan_tipi, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id, $metin$Kısa Dönem Üniversite Stajı (Yaz 2027)$metin$, $metin$Short-Term University Internship$metin$, $metin$Ticari ve askeri araç üreticisi BMC, zorunlu stajını yapacak lisans öğrencilerine yaz döneminde kısa süreli staj imkânı tanıyor. Stajyerler üretim, mühendislik ve destek birimlerinde şirketin çalışmalarını yakından tanıma fırsatı buluyor.

Staj yaz döneminde yapılıyor; şehir ve kontenjan başvurulara göre belirleniyor. BMC'nin üretim tesisleri İzmir ve Sakarya'da bulunuyor.

Başvuru, özgeçmişin BMC'nin insan kaynakları sayfasında belirtilen e-posta adresine gönderilmesiyle yapılıyor; sabit bir son tarih yok.$metin$,
  array[$metin$Zorunlu yaz stajını yapacak lisans öğrencisi olmak$metin$]::text[],
  $metin$İzmir$metin$, 'TR', 'On-site', $metin$Yaz dönemi, kısa süreli$metin$, null, true, 'staj', 'general',
  null, 'published', 'manual', 'external',
  $metin$https://bmc.com.tr/en/corporate/hr$metin$, $metin$https://bmc.com.tr/en/corporate/hr$metin$, $metin$https://bmc.com.tr/en/corporate/hr$metin$,
  now(), now(), now(), now(), now(), 'acik', $metin${"ekleme": "elle — kullanıcı onayı 25 Aralık 2026 (yeni fırsat araştırması)", "kaynak": "https://bmc.com.tr/en/corporate/hr", "country_code": "TR"}$metin$::jsonb
from public.companies c
where c.slug = 'bmc-otomotiv'
  and not exists (select 1 from public.listings l where l.company_id = c.id and l.title = $metin$Kısa Dönem Üniversite Stajı (Yaz 2027)$metin$);
