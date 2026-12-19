-- GERİ ALMA: 20270320010000_paylasim_turu.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- Kolon silinince girilmiş tür etiketleri kaybolur (paylaşımın kendisi kalır).
begin;
revoke update (tur) on public.posts from authenticated;
alter table public.posts drop constraint if exists posts_tur_gecerli;
alter table public.posts drop column if exists tur;
commit;
