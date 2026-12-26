-- PAYLAŞIM TÜRÜ (19 Aralık 2026, kullanıcı kararı)
--
-- Topluluk akışında Deneyimler / Sorular / Projeler / Etkinlikler
-- süzgeci için paylaşıma isteğe bağlı bir tür etiketi. Fotoğraf zorunluluğu
-- değişmiyor (kullanıcı kararı: tür yalnız etiket); sosyal_paylasim_*
-- fonksiyonlarının imzası da değişmiyor.
--
--   · Kolon boş olabilir: mevcut paylaşımlar türsüz kalıyor ve yalnız
--     "Tümü"nde görünüyor. Veri tahmin edilip doldurulmuyor.
--   · Değer kümesi sabit; başka değer CHECK ile reddediliyor.
--   · Yazar türü, mevcut "kendi paylasimini yonetir" politikası altında
--     yalnız kendi satırına yazabiliyor (kolon düzeyinde update izni).
--     Okuma kuralı değişmiyor: tür, paylaşımı görebilen herkese görünür.

alter table public.posts add column if not exists tur text;

alter table public.posts drop constraint if exists posts_tur_gecerli;
alter table public.posts
  add constraint posts_tur_gecerli
  check (tur is null or tur in ('deneyim', 'soru', 'proje', 'etkinlik'));

grant update (tur) on public.posts to authenticated;

comment on column public.posts.tur is
  'Paylaşım türü etiketi (deneyim | soru | proje | etkinlik); boş = türsüz. Topluluk akışı süzgeci.';
