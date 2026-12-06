/*
  ULUSAL STAJ PROGRAMI 2027 — İLAN (6 Aralık 2026, yönetici isteği)

  Yönetici programın ilan olarak eklenmesini ve başvurunun resmî siteye
  yönlendirilmesini istedi. Program sitede yalnız fırsat olarak vardı
  (opportunities 08501aec, son başvuru tarihi boş).

  KAYNAK
    Program, kriterler, başvuru adresi  ulusalstajprogrami.iskur.gov.tr
      (6 Aralık 2026'da açıldı: 2027 dönemi kriterleri yayında, yaş sınırı
      01.01.2027'ye göre). Program Cumhurbaşkanlığı himayelerinde, İŞKUR
      koordinasyonunda yürütülüyor.
    Son başvuru 14 Aralık 2026  Çalışma ve Sosyal Güvenlik Bakanı'nın
      5 Aralık 2026 açıklaması (Anadolu Ajansı). Resmî sitenin kendisi
      tarih yazmıyor.

  YAPILANLAR
    1. Türkiye İş Kurumu (İŞKUR) şirket kaydı, resmî siteden alınan logoyla
       (public/isveren-logolari/iskur.png). Varsa yeniden eklenmiyor.
    2. İlan: dış başvuru, resmî siteye yönlendirme, son başvuru 14 Aralık
       2026. Aynı şirkette aynı başlık varsa eklenmiyor. Son gün geçince
       ilan kalite kontrolünde görünür ve bağlantı kontrolü kapatır.
    3. Fırsat kaydına aynı son başvuru tarihi (boşsa).

  YAYIN KAPISI (ilan_yayin_kapisi): ilan yalnız otomasyon, yönetici ya da
  otomatik kontrol kararıyla yayına çıkabiliyor. Kimlik set_config ile
  YALNIZ bu işlem için veriliyor ve işlem bitince düşüyor.

  GERİ ALMA
    update public.listings set status = 'closed' where title = 'Ulusal Staj Programı 2027'
    and company_id = (select id from public.companies where slug = 'iskur')
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.companies (name, slug, logo_url, website_url, industry, location, description, origin)
select 'Türkiye İş Kurumu (İŞKUR)', 'iskur', '/isveren-logolari/iskur.png', 'https://www.iskur.gov.tr',
       'Kamu', 'Ankara',
       $metin$Türkiye İş Kurumu (İŞKUR), Çalışma ve Sosyal Güvenlik Bakanlığı'na bağlı kamu kurumudur. Ulusal Staj Programı İŞKUR koordinasyonunda yürütülüyor.$metin$,
       'manual'
where not exists (select 1 from public.companies where slug = 'iskur');

insert into public.listings (company_id, title, source_title, description, required_skills, city, country_code, work_type, category,
  application_deadline, status, origin, application_method, apply_url, source_url, canonical_url,
  posted_at, imported_at, first_seen_at, last_seen_at, source_verified_at, source_status, raw)
select c.id,
  'Ulusal Staj Programı 2027',
  'Ulusal Staj Programı',
  $metin$Ulusal Staj Programı, gençlerin kamu kurumları ve özel sektör kuruluşlarının sunduğu staj ve kariyer olanaklarından fırsat eşitliği ve liyakat esasıyla yararlanması için Cumhurbaşkanlığı himayelerinde, Çalışma ve Sosyal Güvenlik Bakanlığı desteğiyle ve İŞKUR koordinasyonunda yürütülen erken dönem kariyer programıdır.

Başvurular akademik/mesleki, sanatsal/sosyal ve sportif yeterlilik puanlarıyla değerlendirilir. İşverenler staj tekliflerini, öğrencilerin kimlik ve üniversite bilgilerini görmeden bu puanlara göre iletir.

Başvuru aşamaları:
1. Ulusal Staj Programı'na e-Devlet ile giriş yap.
2. e-Devlet aşamasında gelen bilgileri kontrol edip onayla.
3. Başvuru formunu her sorudaki kriterlere göre doldur.
4. Başvuru süreci kapandıktan sonra işverenlerden gelen teklifleri programın sitesinden takip et ve istediğini kabul et.

Başvuru ve ayrıntılar: ulusalstajprogrami.iskur.gov.tr$metin$,
  array[
    $metin$01.01.2027 itibarıyla 35 yaşını doldurmamış olmak (01.01.1992 ve sonrası doğumlu)$metin$,
    $metin$Genel not ortalaması 4 üzerinden en az 2 (ön lisans 1. sınıf, yüksek lisans ve doktora öğrencilerinde aranmıyor)$metin$,
    $metin$Türkiye ve KKTC'de örgün ön lisans 1. veya 2. sınıf ya da lisans 2., 3. veya 4. sınıf öğrencisi olmak (tıp, öğretmenlik ve diş hekimliği hariç)$metin$,
    $metin$Yurt dışındaki üniversitelerde okuyan Türk vatandaşı ya da Mavi Kart sahibi öğrenciler aynı sınıf koşullarıyla başvurabilir; yüksek lisans ve doktora öğrencileri de başvurabilir$metin$
  ]::text[],
  'Türkiye geneli', 'TR', 'On-site', 'general',
  date '2026-12-14', 'published', 'manual', 'external',
  'https://ulusalstajprogrami.iskur.gov.tr', 'https://ulusalstajprogrami.iskur.gov.tr', 'https://ulusalstajprogrami.iskur.gov.tr',
  now(), now(), now(), now(), now(), 'acik',
  '{"ekleme": "elle — yönetici isteği 6 Aralık 2026", "kaynak": "ulusalstajprogrami.iskur.gov.tr", "son_tarih_kaynagi": "ÇSGB Bakanı açıklaması, Anadolu Ajansı 5 Aralık 2026", "country_code": "TR"}'::jsonb
from public.companies c
where c.slug = 'iskur'
  and not exists (
    select 1 from public.listings l
    where l.company_id = c.id and l.title = 'Ulusal Staj Programı 2027'
  );

update public.opportunities
   set application_deadline = timestamptz '2026-12-14 23:59:59+03'
 where id = '08501aec-8c9b-4e89-9476-f84ceccae92f'
   and application_deadline is null;
