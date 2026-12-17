-- GERİ ALMA: 20270315010000_eslesme_zamanlayici.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- Kuyruklara dokunmuyor: bekleyen e-postalar GitHub'daki iş akışları elle
-- (kuru: false) çalıştırılınca gider. Zamanlamayı GitHub'a geri vermek için
-- .github/workflows/eslesme-epostasi.yml ve eslesme-anlik.yml'deki `schedule`
-- satırları da geri eklenmeli.
begin;

select cron.unschedule('eslesme-epostasi') where exists (select 1 from cron.job where jobname = 'eslesme-epostasi');
select cron.unschedule('eslesme-ozeti') where exists (select 1 from cron.job where jobname = 'eslesme-ozeti');

drop function if exists public.eslesme_zamanla();
drop function if exists public.eslesme_ozet_zamanla();
drop function if exists public.eslesme_bekleyen_turler();
drop function if exists public.eslesme_tetik_cagir(text[]);

commit;
