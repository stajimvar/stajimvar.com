/*
  DOĞRULANAN STAJ İLANLARI (14 Aralık 2026, yönetici isteği)

  Yönetici, Gemini ile derlenmiş 58 kayıtlık bir aday listesi verdi
  (stajimvar_claude_import_paketi.md). Liste YALNIZ KEŞİF olarak
  kullanıldı; her kayıt şirketin kendi kariyer sayfasında ya da resmî
  ATS'sinde arandı. Resmî kaynakta belirli ve açık ilanı bulunan, yönetici
  tarafından seçilen beş ilan elle ve logolarıyla ekleniyor. Aracı
  sitelerde kalanlar, genel başvuru formları, kapananlar ve resmî sayfası
  tutarsız olan PulseDataLab eklenmedi.

  KAYNAK (14 Aralık 2026'da resmî sayfalardan okundu)
    AstraZeneca  astrazeneca.wd3.myworkdayjobs.com, R-265214 — Human
      Resources Intern, İstanbul, tam zamanlı (haftada en az 3 gün);
      3./4. sınıf lisans ya da 1. sınıf yüksek lisans. Yayın 27 Kasım,
      ilan Workday'de 31 Aralık'ta kalkıyor; son gün temkinli 30 Aralık.
    CERN  jobs.smartrecruiters.com/CERN — Summer Student Programme 2027
      ve openlab Summer Student Programme 2027; Cenevre, 2 ay (Haziran-
      Eylül 2027); tüm uyruklara açık; günlük 94 CHF; son başvuru
      21 Ocak 2027 23:59 (Cenevre).
    UNFPA Türkiye  turkiye.unfpa.org/en/vacancies/resource-mobilization-
      partnerships-intern-0 — Ankara, tam zamanlı, 2 ay (24 haftaya kadar
      uzayabilir); sayfadaki tarih 18 Aralık 2026; başvuru Oracle HCM
      (job/38426).
    EF Education First  ef.com.tr/local-campaign/tr/salesandmarketinginternship
      — EF İstanbul ofisi satış ya da pazarlama stajı; başvuru sayfadaki
      formla. Resmî sayfada son tarih yok.

  LOGOLAR: şirketlerin kendi alan adlarındaki simge logolardan 128x128
  PNG (public/isveren-logolari/cern.png, unfpa-turkiye.png,
  ef-education-first.png). AstraZeneca'nın logosu zaten var.

  YAYIN KAPISI: kimlik set_config ile YALNIZ bu işlem için veriliyor.
  Aynı şirkette aynı başlık varsa ilan eklenmiyor; şirket slug'ı varsa
  şirket eklenmiyor.

  GERİ ALMA
    update public.listings set status = 'closed'
     where origin = 'manual'
       and raw->>'ekleme' like 'elle — yönetici isteği 14 Aralık 2026%'
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'CERN', 'cern', '/isveren-logolari/cern.png', 'https://home.cern',
       'Araştırma', 'Cenevre, İsviçre',
       $metin$Avrupa Nükleer Araştırma Merkezi (CERN), Cenevre'de parçacık fiziği alanında çalışan uluslararası araştırma kuruluşudur. Lisans ve yüksek lisans öğrencilerine yönelik yaz öğrenci programları düzenliyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'cern');

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'UNFPA Türkiye', 'unfpa-turkiye', '/isveren-logolari/unfpa-turkiye.png', 'https://turkiye.unfpa.org',
       'Uluslararası Kuruluş', 'Ankara',
       $metin$Birleşmiş Milletler Nüfus Fonu (UNFPA) Türkiye ülke ofisi, cinsel sağlık ve üreme sağlığı, toplumsal cinsiyet eşitliği ve gençlik alanlarında çalışıyor. Staj ilanlarını kendi sitesinin iş ilanları bölümünde yayımlıyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'unfpa-turkiye');

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'EF Education First', 'ef-education-first', '/isveren-logolari/ef-education-first.png', 'https://www.ef.com.tr',
       'Eğitim', 'İstanbul',
       $metin$EF Education First, yurt dışı dil eğitimi ve eğitim programları sunan uluslararası bir eğitim şirketidir. İstanbul ofisinde satış ve pazarlama stajı imkânı sunuyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'ef-education-first');

-- AstraZeneca: Human Resources Intern
insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url, original_language,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'İnsan Kaynakları Stajyeri (AstraZeneca Staj Programı)',
  'AZ201 – AstraZeneca Internship Program - Human Resources Intern',
  $metin$AstraZeneca Türkiye, staj programı kapsamında İstanbul ofisindeki İnsan Kaynakları ekibine stajyer arıyor.

Stajyer; İK ekibine idari destek veriyor, özgeçmişleri ön elemeden geçiriyor, mülakatları planlıyor, aday listelerini ve iç veri tabanlarını güncel tutuyor. Çalışan deneyimi çalışmalarına, üniversite iş birlikleri, kampüs etkinlikleri ve kariyer fuarları gibi işveren markası ve erken kariyer projelerine de katkı veriyor.

Haftada en az 3 gün çalışabilmek gerekiyor; staj süresince İstanbul'da bulunmak şart.

Başvuru AstraZeneca'nın kariyer sayfasından (Workday, ilan no R-265214).$metin$,
  array[
    $metin$Üniversitede lisans 3. ya da 4. sınıf veya yüksek lisans 1. sınıf öğrencisi olmak$metin$,
    $metin$Haftada en az 3 gün çalışabilmek$metin$,
    $metin$İleri düzey yazılı ve sözlü İngilizce$metin$,
    $metin$MS Office (Word, Excel, PowerPoint)$metin$
  ]::text[],
  'İstanbul', 'TR', 'On-site', 'general',
  date '2026-12-30', 'published', 'manual', 'external',
  'https://astrazeneca.wd3.myworkdayjobs.com/Careers/job/Turkey---Istanbul/AZ201---AstraZeneca-Internship-Program---Human-Resources-Intern_R-265214',
  'https://astrazeneca.wd3.myworkdayjobs.com/Careers/job/Turkey---Istanbul/AZ201---AstraZeneca-Internship-Program---Human-Resources-Intern_R-265214',
  'https://astrazeneca.wd3.myworkdayjobs.com/Careers/job/Turkey---Istanbul/AZ201---AstraZeneca-Internship-Program---Human-Resources-Intern_R-265214',
  'en',
  timestamptz '2026-11-27 00:00:00+03', now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 14 Aralık 2026 (Gemini aday listesi, resmî kaynakta doğrulandı)", "kaynak": "AstraZeneca Workday R-265214", "son_tarih_kaynagi": "Workday: ilan 27 Kasım 2026 yayında, 31 Aralık 2026 tarihinde kalkıyor; son gün temkinli 30 Aralık", "country_code": "TR"}'::jsonb
from public.companies c
where c.name = 'AstraZeneca'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.source_title = 'AZ201 – AstraZeneca Internship Program - Human Resources Intern'
  );

-- CERN: Summer Student Programme 2027
insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url, original_language,
  international_applicants, is_paid, stipend_text, duration,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'CERN Summer Student Programme 2027',
  'CERN Summer Student Programme 2027 (Member and Non-Member State)',
  $metin$CERN'in yaz öğrenci programı, fizik, mühendislik ve bilgisayar bilimi alanlarındaki lisans ve yüksek lisans öğrencilerini Cenevre'de iki aylık bir araştırma deneyimine davet ediyor. Program Haziran-Eylül 2027 arasında yapılıyor; öğrenciler bir CERN ekibinde proje üzerinde çalışıyor.

Tüm uyruklardan adaylar başvurabiliyor. Katılımcılara günlük 94 CHF ödenek veriliyor ve sağlık sigortası sağlanıyor.

Son başvuru: 21 Ocak 2027, 23:59 (Cenevre saati). Başvuru CERN'in SmartRecruiters sayfasından.$metin$,
  array[
    $metin$Lisans ya da yüksek lisans öğrencisi olmak (doktora öğrencileri başvuramıyor)$metin$,
    $metin$En az 6 dönem (3 yıl) üniversite eğitimini tamamlamış olmak$metin$,
    $metin$Fizik, mühendislik, bilgisayar bilimi ya da ilgili bir alanda okumak$metin$,
    $metin$İngilizce ya da Fransızca$metin$
  ]::text[],
  'Cenevre', 'CH', 'On-site', 'global',
  date '2027-01-21', 'published', 'manual', 'external',
  'https://jobs.smartrecruiters.com/CERN/744000159603499-cern-summer-student-programme-2027-member-and-non-member-state-',
  'https://jobs.smartrecruiters.com/CERN/744000159603499-cern-summer-student-programme-2027-member-and-non-member-state-',
  'https://jobs.smartrecruiters.com/CERN/744000159603499-cern-summer-student-programme-2027-member-and-non-member-state-',
  'en', true, true, 'Günlük 94 CHF ödenek', '2 ay',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 14 Aralık 2026 (Gemini aday listesi, resmî kaynakta doğrulandı)", "kaynak": "CERN SmartRecruiters 744000159603499", "son_tarih_kaynagi": "ilan: 21/01/27 23:59 Cenevre saati", "country_code": "CH"}'::jsonb
from public.companies c
where c.slug = 'cern'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'CERN Summer Student Programme 2027'
  );

-- CERN: openlab Summer Student Programme 2027
insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url, original_language,
  international_applicants, is_paid, stipend_text, duration,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'CERN openlab Summer Student Programme 2027',
  'CERN openlab Summer Student Programme 2027',
  $metin$CERN openlab yaz öğrenci programı, bilgisayar bilimi ve bilişim teknolojileri alanındaki öğrencilere CERN'de iki aylık bir yaz dönemi sunuyor. Program Haziran-Eylül 2027 arasında Cenevre'de yapılıyor.

Tüm uyruklardan adaylar başvurabiliyor. Katılımcılara günlük 94 CHF ödenek, sağlık sigortası ve yol giderleri sağlanıyor.

Başvuruda özgeçmiş, akademik referans mektubu, not dökümü ve öğrenci belgesi isteniyor. Son başvuru: 21 Ocak 2027, 23:59 (Cenevre saati). Başvuru CERN'in SmartRecruiters sayfasından.$metin$,
  array[
    $metin$Lisans ya da yüksek lisans öğrencisi olmak (doktora öğrencileri başvuramıyor)$metin$,
    $metin$En az 6 dönem (3 yıl) üniversite eğitimini tamamlamış olmak$metin$,
    $metin$Bilgisayar bilimi, bilişim teknolojileri ya da ilgili bir alanda okumak$metin$,
    $metin$İngilizce ya da Fransızca$metin$
  ]::text[],
  'Cenevre', 'CH', 'On-site', 'global',
  date '2027-01-21', 'published', 'manual', 'external',
  'https://jobs.smartrecruiters.com/CERN/744000159596524-cern-openlab-summer-student-programme-2027',
  'https://jobs.smartrecruiters.com/CERN/744000159596524-cern-openlab-summer-student-programme-2027',
  'https://jobs.smartrecruiters.com/CERN/744000159596524-cern-openlab-summer-student-programme-2027',
  'en', true, true, 'Günlük 94 CHF ödenek', '2 ay',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 14 Aralık 2026 (Gemini aday listesi, resmî kaynakta doğrulandı)", "kaynak": "CERN SmartRecruiters 744000159596524", "son_tarih_kaynagi": "ilan: 21/01/27 23:59 Cenevre saati", "country_code": "CH"}'::jsonb
from public.companies c
where c.slug = 'cern'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'CERN openlab Summer Student Programme 2027'
  );

-- UNFPA Türkiye: Resource Mobilization & Partnerships Intern
insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url, original_language,
  is_paid, duration,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'Kaynak Geliştirme ve Ortaklıklar Stajyeri',
  'Resource Mobilization & Partnerships Intern',
  $metin$UNFPA Türkiye, Ankara'daki ülke ofisinde kaynak geliştirme ve ortaklıklar alanında stajyer arıyor.

Stajyer; kaynak geliştirme verilerini analiz ediyor, bağışçı ve fon kaynaklarını araştırıyor, kavram notları ve proje önerilerinin hazırlanmasına destek oluyor, bağışçılarla yazışma arşivini düzenliyor ve bağışçı raporlarına katkı veriyor.

Staj tam zamanlı (haftada yaklaşık 40 saat) ve iki ay sürüyor; 24 haftaya kadar uzatılabiliyor. Maaş ödenmiyor; başka bir kurumdan destek almayan stajyerlere temel giderler için yardım verilebiliyor. Sağlık sigortası stajyerin sorumluluğunda.

Başvuru UNFPA'nın iş ilanı sayfasındaki bağlantıdan (Oracle başvuru sistemi).$metin$,
  array[
    $metin$En az bir yılını tamamlamış lisans öğrencisi, yüksek lisans öğrencisi ya da son bir yıl içinde mezun olmak$metin$,
    $metin$Akıcı İngilizce ve Türkçe$metin$
  ]::text[],
  'Ankara', 'TR', 'On-site', 'general',
  date '2026-12-18', 'published', 'manual', 'external',
  'https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/job/38426',
  'https://turkiye.unfpa.org/en/vacancies/resource-mobilization-partnerships-intern-0',
  'https://turkiye.unfpa.org/en/vacancies/resource-mobilization-partnerships-intern-0',
  'en', false, '2 ay (24 haftaya kadar uzayabilir)',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 14 Aralık 2026 (Gemini aday listesi, resmî kaynakta doğrulandı)", "kaynak": "turkiye.unfpa.org/en/vacancies/resource-mobilization-partnerships-intern-0", "son_tarih_kaynagi": "UNFPA ilan sayfasındaki tarih: 18 December 2026", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'unfpa-turkiye'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.source_title = 'Resource Mobilization & Partnerships Intern'
  );

-- EF Education First: Satış ve Pazarlama Stajı (İstanbul)
insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url, original_language,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'Satış ve Pazarlama Stajı (İstanbul)',
  'EF İstanbul Sales / Marketing stajı',
  $metin$EF Education First, İstanbul ofisinde satış ya da pazarlama ekiplerinde staj imkânı sunuyor. Stajyerler gerçek projelerde sorumluluk alıyor, haftalık mentorluk görüşmeleri yapıyor ve kuruluşun uluslararası çalışma biçimini yakından tanıyor.

Başvuru EF'in staj sayfasındaki formla yapılıyor. Resmî sayfada son başvuru tarihi, staj süresi ve çalışma düzeni belirtilmemiş.$metin$,
  array[]::text[],
  'İstanbul', 'TR', 'On-site', 'general',
  null, 'published', 'manual', 'external',
  'https://www.ef.com.tr/local-campaign/tr/salesandmarketinginternship/',
  'https://www.ef.com.tr/local-campaign/tr/salesandmarketinginternship/',
  'https://www.ef.com.tr/local-campaign/tr/salesandmarketinginternship/',
  'tr',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 14 Aralık 2026 (Gemini aday listesi, resmî kaynakta doğrulandı)", "kaynak": "ef.com.tr/local-campaign/tr/salesandmarketinginternship", "son_tarih_kaynagi": "resmî sayfada son tarih yok", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'ef-education-first'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'Satış ve Pazarlama Stajı (İstanbul)'
  );
