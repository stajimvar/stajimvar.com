-- GERİ ALMA: 20270322010000_kapanan_ilan_hedefi.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- Yalnız yeni bir fonksiyon eklenmişti; tablo ve veri değişikliği yok.
-- Kenar kodu (src/lib/seo/kenar-ilan.mjs) fonksiyon yokken de çalışır:
-- okuma düşer ve kapanan ilan eskisi gibi 410 döner.
drop function if exists public.kapanan_ilan_hedefi(text);
