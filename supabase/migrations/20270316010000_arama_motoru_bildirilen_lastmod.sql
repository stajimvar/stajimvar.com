/*
  ARAMA MOTORU BİLDİRİMİ — GÜNCELLENEN İLAN (17 Aralık 2026)

  scripts/arama-motoru-bildirimi.mjs artık içeriği değişen açık ilanı da
  Google'a yeniden bildiriyor. Karşılaştırma için son bildirilen site
  haritası `lastmod` günü (YYYY-AA-GG) burada tutuluyor. Eski kayıtlarda
  boş: betik o zaman Google'a gidiş gününe bakıyor.

  Tablo istemciye kapalı kalıyor (RLS açık, politika yok).
*/

alter table public.arama_motoru_bildirimleri
  add column if not exists bildirilen_lastmod text;

comment on column public.arama_motoru_bildirimleri.bildirilen_lastmod is
  'Google''a son bildirilen site haritası lastmod günü (YYYY-AA-GG). Daha yeni lastmod → URL_UPDATED yeniden.';
