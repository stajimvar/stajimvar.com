-- GERİ ALMA: 20270321010000_kurucu_uye_rozeti.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- Tablo silinince verilmiş rozetler kaybolur (üyelikler kalır).
begin;
drop function if exists public.kurucu_durumum();
drop trigger if exists community_members_kurucu_rozeti on public.community_members;
drop function if exists sosyal_gizli.kurucu_rozeti_ver();
drop table if exists public.kurucu_uyeler;
commit;
