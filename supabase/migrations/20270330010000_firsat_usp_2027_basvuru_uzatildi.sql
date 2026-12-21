-- FIRSAT: ULUSAL STAJ PROGRAMI 2027 BAŞVURUSU UZATILDI (20 Aralık 2026)
--
-- Kaynak: İŞKUR, 13 Aralık 2026 tarihli "2027 Ulusal Staj Programı
-- Başvuruları Uzatıldı!" duyurusu
-- (https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/).
-- Son başvuru 14 Aralık 2026'dan 11 Ocak 2027 saat 23.59'a uzatıldı.
--
-- Kayıt 14 Aralık'ta süresi doldu diye 'expired' olmuştu; başvurular
-- hâlâ açık olduğu için yeniden yayına alınıyor. Tarih kuralı Türkiye
-- takvim günü: 11 Ocak 23.59.59 TR = 20.59.59 UTC.
--
-- Tekrar çalıştırılabilir: yalnız eski tarihi taşıyan kayda dokunuyor.

update public.opportunities
set application_deadline = '2027-01-11 20:59:59+00',
    status = 'published',
    verified_at = now(),
    last_checked_at = now()
where slug = 'ulusal-staj-programi-2027'
  and application_deadline = '2026-12-14 20:59:59+00';
