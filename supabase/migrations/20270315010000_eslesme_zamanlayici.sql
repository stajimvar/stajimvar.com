/*
  EŞLEŞME E-POSTASI ZAMANLAYICISI SUPABASE'DE (20270315010000)

  NEDEN
  GitHub bu depodaki zamanlı işleri günde bir iki kez, rastgele saatlerde
  çalıştırıyor (#633: 10 dakikalık iş 2,5 günde 3 kez çalıştı). Şirketin
  açtığı ilanın anlık e-postası (20270314010000) bu yüzden saatlerce
  gecikebiliyordu. Zamanlamayı pg_cron yapıyor, gönderimi `eslesme-tetik`
  Edge işlevi (supabase/functions/eslesme-tetik).

  NE YAPIYOR
    1. eslesme_tetik_cagir(turler): pg_net ile eslesme-tetik'i çağırıyor.
       Yetki eposta-tetik ile aynı Vault anahtarı (eposta_tetik_anahtari).
    2. eslesme_bekleyen_turler(): gönderilecek satırı olan kuyruklar.
    3. eslesme_zamanla() — pg_cron 'eslesme-epostasi', 5 dakikada bir:
       gönderim saatindeyse (İstanbul 08:00–20:59) anlık kuyruğu hazırlıyor;
       anlık ya da özet kuyruğunda bekleyen varsa işlevi çağırıyor. Yani
       şirket ilanı yayına girdikten en geç ~5 dakika sonra e-posta yolda;
       yarım kalan özet de 5 dakika içinde tamamlanıyor.
    4. eslesme_ozet_zamanla() — pg_cron 'eslesme-ozeti', 06:15/09:15/12:15/
       15:15 UTC = 09:15/12:15/15:15/18:15 İstanbul (GitHub'daki saatlerin
       aynısı): günlük özeti hazırlıyor, bekleyen varsa işlevi çağırıyor.
       Hazırlık gün başına bir koşu yazıyor; sonraki saatler yeni izin
       verenleri topluyor (20270305010000'deki gibi).

  DEĞİŞMEYENLER
    · Kuyruk, hazırlık ve işaret fonksiyonları (20270305010000, 20270314010000).
    · Gece gönderim yok: hazırlık yalnız gönderim saatinde çağrılıyor,
      kuyruktan_al gece zaten boş dönüyor.
    · GitHub iş akışları elle çalıştırılan yedek olarak duruyor (zamanlamaları
      kaldırıldı). Aynı kuyruk + aynı Idempotency-Key: çift e-posta yok.

  GERİ ALMA: supabase/geri-al/20270315010000_eslesme_zamanlayici.sql
*/

-- 1) İşlevi çağır ----------------------------------------------------------------
create or replace function public.eslesme_tetik_cagir(p_turler text[])
returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  anahtar text;
begin
  if coalesce(array_length(p_turler, 1), 0) = 0 then return; end if;
  select s.decrypted_secret into anahtar from vault.decrypted_secrets s where s.name = 'eposta_tetik_anahtari';
  if anahtar is null then return; end if;
  perform net.http_post(
    url := 'https://gdumgdgwlfnohkaucfow.supabase.co/functions/v1/eslesme-tetik',
    body := jsonb_build_object('turler', to_jsonb(p_turler)),
    headers := jsonb_build_object('content-type', 'application/json', 'x-eposta-tetik', anahtar),
    timeout_milliseconds := 10000);
exception when others then
  raise warning 'eslesme_tetik_cagir: %', sqlerrm;
end;
$$;

-- 2) Bekleyen var mı -------------------------------------------------------------
create or replace function public.eslesme_bekleyen_turler()
returns text[] language sql stable security definer set search_path to 'public'
as $$
  select array_remove(array[
    case when exists (select 1 from public.eslesme_anlik_epostalari e
                       where e.sent_at is null and e.iptal_neden is null
                         and e.attempts < 6 and e.next_attempt_at <= now())
         then 'anlik' end,
    case when exists (select 1 from public.eslesme_eposta_kosulari k
                       where k.sent_at is null and k.iptal_neden is null
                         and k.attempts < 6 and k.next_attempt_at <= now())
         then 'ozet' end
  ], null)
$$;

-- 3) 5 dakikalık iş: anlık hazırlık + bekleyeni gönder ------------------------------
create or replace function public.eslesme_zamanla()
returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.eslesme_gonderim_saati_mi() then
    return;
  end if;
  perform public.eslesme_anlik_hazirla(false);
  perform public.eslesme_tetik_cagir(public.eslesme_bekleyen_turler());
end;
$$;

-- 4) Günlük özet: hazırla + gönder ---------------------------------------------------
create or replace function public.eslesme_ozet_zamanla()
returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.eslesme_gonderim_saati_mi() then
    return;
  end if;
  perform public.eslesme_epostalarini_hazirla(false);
  perform public.eslesme_tetik_cagir(public.eslesme_bekleyen_turler());
end;
$$;

-- 5) Yetkiler: yalnız pg_cron (postgres) ve servis -----------------------------------
revoke all on function public.eslesme_tetik_cagir(text[]) from public, anon, authenticated;
revoke all on function public.eslesme_bekleyen_turler() from public, anon, authenticated;
revoke all on function public.eslesme_zamanla() from public, anon, authenticated;
revoke all on function public.eslesme_ozet_zamanla() from public, anon, authenticated;
grant execute on function public.eslesme_bekleyen_turler() to service_role;

-- 6) pg_cron ------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from cron.job where jobname = 'eslesme-epostasi') then
    perform cron.unschedule('eslesme-epostasi');
  end if;
  perform cron.schedule('eslesme-epostasi', '*/5 * * * *', 'select public.eslesme_zamanla()');

  if exists (select 1 from cron.job where jobname = 'eslesme-ozeti') then
    perform cron.unschedule('eslesme-ozeti');
  end if;
  perform cron.schedule('eslesme-ozeti', '15 6,9,12,15 * * *', 'select public.eslesme_ozet_zamanla()');
end $$;
