-- P&G GEBZE İLANI — ÜLKE BOŞ KALMIŞTI (3 Aralık 2026)
--
-- "Summer Internship 2027: Manufacturing | Gebze Plant" ilanının konumu
-- kaynakta "1 GEBZE". Şehirden ülke çıkarılamadı, country_code boş kaldı
-- ve ilan varsayılan Türkiye listesine hiç girmedi (kullanıcı sitede
-- bulamadı). P&G sayfası ülkeyi yapısal olarak "Türkiye" veriyor. Kod
-- tarafı aynı PR'da düzeltildi (scraper.official_jsonld), bu satır mevcut
-- kaydı onarıyor.

update public.listings
   set country_code = 'TR', updated_at = now()
 where canonical_url like 'https://www.pgcareers.com/global/en/job/R000160922%'
   and country_code is null;
