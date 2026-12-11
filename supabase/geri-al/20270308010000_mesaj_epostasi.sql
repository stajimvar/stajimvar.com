-- GERİ ALMA: 20270308010000_mesaj_epostasi.sql (mobil A6)
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- bildirim_eposta_kuyruktan_al'ın aşağıdaki tanımı CANLIDAN alındı (11 Aralık 2026,
-- md5 7768155aed67414400d559574c705dc8). Geri yüklenince beş eski tür aynen çalışır.
-- mesaj_eposta sütunu bırakılıyor (zararsız, web ayarı okuyor).
-- Bekleyen mesaj e-postaları gönderilmiş sayılıyor: geri alma sonrası kuyrukta kalmasın.
begin;

select cron.unschedule('mesaj-epostasi') where exists (select 1 from cron.job where jobname = 'mesaj-epostasi');
drop trigger if exists mesaj_eposta_zamanla on public.notifications;
drop function if exists public.mesaj_eposta_zamanla();
drop function if exists public.mesaj_epostasi_bekliyor_mu();

update public.notifications
   set eposta_gonderildi_at = now(), eposta_son_hata = 'a6-geri-alindi'
 where type = 'yeni_mesaj' and eposta_gonderildi_at is null;

CREATE OR REPLACE FUNCTION public.bildirim_eposta_kuyruktan_al(p_adet integer DEFAULT 20, p_kilit_dakika integer DEFAULT 10)
 RETURNS TABLE(id uuid, alici text, tur text, baslik text, govde text, hedef text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
  /* Tercihi kapalı alıcının bekleyenleri kuyruktan düşüyor (zil bildirimi duruyor). */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'tercih-kapali'
   where n.eposta_gonderildi_at is null
     and n.type in ('yeni_basvuru', 'takip_ilan', 'haftalik_ozet')
     and exists (select 1 from public.bildirim_tercihleri t
                  where t.user_id = n.recipient_id
                    and ((n.type = 'yeni_basvuru' and not t.yeni_basvuru_eposta)
                      or (n.type = 'takip_ilan' and not t.takip_ilan_eposta)
                      or (n.type = 'haftalik_ozet' and not t.haftalik_ozet_eposta)));

  return query
  with alinan as (
    select n.id
      from public.notifications n
     where n.eposta_gonderildi_at is null
       and n.type = any (array['yeni_basvuru', 'takip_ilan', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'haftalik_ozet'])
       and n.eposta_denemeleri < 8
       and n.eposta_sonraki_at <= now()
       and exists (select 1 from auth.users u
                    where u.id = n.recipient_id and u.email_confirmed_at is not null)
     order by n.created_at
     limit greatest(1, least(p_adet, 100))
       for update skip locked
  ), kilit as (
    update public.notifications g
       set eposta_sonraki_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
     where g.id in (select a.id from alinan a)
    returning g.*
  )
  select k.id, u.email::text, k.type, k.title, k.body, k.target_url, k.created_at
    from kilit k
    join auth.users u on u.id = k.recipient_id and u.email_confirmed_at is not null;
end;
$function$;

commit;
