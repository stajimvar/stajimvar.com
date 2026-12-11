/*
  BİR SAAT OKUNMAMIŞ MESAJ E-POSTASI (11 Aralık 2026, mobil A6, 8 Aralık kararı)

  KURALLAR
    · Normal mesaj (yeni_mesaj) bir saat okunmamış kalırsa TEK e-posta.
    · Mesaj isteği (mesaj_istegi) e-postaya HİÇ girmiyor.
    · Okunmuşsa (read_at dolu) ya da tercih (mesaj_eposta) kapalıysa gitmiyor.
    · Bekleme sırasında engel konduysa ya da sohbet silindiyse gitmiyor.
    · Aynı okunmamış seri tek bildirim satırı (A5 tekilleştirmesi), satır
      başına en çok bir e-posta (eposta_gonderildi_at bir kez doluyor).
    · E-postada mesaj metni YOK: satırda zaten yok, şablon da yalnız
      başlığı ("[Ad] sana mesaj gönderdi.") kullanıyor.
    · Yeni tablo yok. Var olan e-posta kuyruğu sütunları kullanılıyor.

  BU GÖÇ
    1. bildirim_tercihleri.mesaj_eposta (varsayılan açık).
    2. mesaj_eposta_zamanla: yeni_mesaj satırı yazılırken eposta_sonraki_at
       bir saat sonraya kuruluyor. A5 işlevine dokunulmuyor. Hata verirse
       satır yine yazılıyor (bildirim ve push etkilenmiyor).
    3. Bu göçten ÖNCE yazılmış yeni_mesaj satırları gönderilmiş sayılıyor
       (geçmiş yağmuru yok).
    4. bildirim_eposta_kuyruktan_al: var olan gövde AYNEN, yalnız üç ek.
       Tür listesine yeni_mesaj, tercih düşürmesine mesaj_eposta, okunmuş
       yeni_mesaj satırının 'okundu', engelli ya da silinmiş sohbetin
       'engel-ya-da-sohbet-yok' notuyla düşürülmesi.
       Canlı tanımın yedeği ve geri alma: supabase/geri-al/20270308010000_mesaj_epostasi.sql
       (canlı md5 7768155aed67414400d559574c705dc8, 11 Aralık 2026).
    5. pg_cron 'mesaj-epostasi' (5 dakikada bir): zamanı gelmiş okunmamış
       mesaj e-postası varsa eposta_tetik_cagir(). Anında e-posta tetiği
       (eposta_tetikle_bildirim) DEĞİŞMİYOR, GitHub yedek işi de aynı kuyruğu
       aynı Idempotency-Key ile işliyor. Çift e-posta yok.
*/

-- 1) Tercih -------------------------------------------------------------------
alter table public.bildirim_tercihleri
  add column if not exists mesaj_eposta boolean not null default true;

-- 2) Bir saat sonrası ------------------------------------------------------------
create or replace function public.mesaj_eposta_zamanla()
returns trigger
language plpgsql security definer
set search_path to 'public'
as $$
begin
  new.eposta_sonraki_at := now() + interval '1 hour';
  return new;
exception when others then
  /* Zaman kurulamadıysa e-posta erken gitmesin: hiç gitmesin (zil ve push sürer). */
  raise warning 'mesaj_eposta_zamanla: %', sqlerrm;
  new.eposta_gonderildi_at := now();
  new.eposta_son_hata := 'zamanlama-hatasi';
  return new;
end;
$$;
revoke all on function public.mesaj_eposta_zamanla() from public, anon, authenticated;

drop trigger if exists mesaj_eposta_zamanla on public.notifications;
create trigger mesaj_eposta_zamanla
  before insert on public.notifications
  for each row when (new.type = 'yeni_mesaj')
  execute function public.mesaj_eposta_zamanla();

-- 3) Geçmiş yağmuru yok ------------------------------------------------------------
update public.notifications
   set eposta_gonderildi_at = now(), eposta_son_hata = 'a6-oncesi'
 where type = 'yeni_mesaj' and eposta_gonderildi_at is null;

-- 4) Kuyruk: var olan gövde + üç ek -------------------------------------------------
create or replace function public.bildirim_eposta_kuyruktan_al(p_adet integer default 20, p_kilit_dakika integer default 10)
returns table (id uuid, alici text, tur text, baslik text, govde text, hedef text, created_at timestamptz)
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  /* Tercihi kapalı alıcının bekleyenleri kuyruktan düşüyor (zil bildirimi duruyor). */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'tercih-kapali'
   where n.eposta_gonderildi_at is null
     and n.type in ('yeni_basvuru', 'takip_ilan', 'haftalik_ozet', 'yeni_mesaj')
     and exists (select 1 from public.bildirim_tercihleri t
                  where t.user_id = n.recipient_id
                    and ((n.type = 'yeni_basvuru' and not t.yeni_basvuru_eposta)
                      or (n.type = 'takip_ilan' and not t.takip_ilan_eposta)
                      or (n.type = 'haftalik_ozet' and not t.haftalik_ozet_eposta)
                      or (n.type = 'yeni_mesaj' and not t.mesaj_eposta)));

  /* Mesaj okunduysa (sohbet açıldı, A5 okundu yaptı) e-posta gitmiyor. */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'okundu'
   where n.eposta_gonderildi_at is null
     and n.type = 'yeni_mesaj'
     and n.read_at is not null;

  /*
    Bir saat içinde engel konduysa ya da sohbet silindiyse e-posta gitmiyor.
    Sohbet kimliği tekilleştirme anahtarında (A5, mesaj:<sohbet>:<mesaj>).
  */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'engel-ya-da-sohbet-yok'
   where n.eposta_gonderildi_at is null
     and n.type = 'yeni_mesaj'
     and not exists (
       select 1 from public.sohbetler s
        where s.id::text = split_part(n.dedupe_key, ':', 2)
          and not exists (select 1 from public.blocks b
                           where (b.blocker_id = s.kisi_a and b.blocked_id = s.kisi_b)
                              or (b.blocker_id = s.kisi_b and b.blocked_id = s.kisi_a)));

  return query
  with alinan as (
    select n.id
      from public.notifications n
     where n.eposta_gonderildi_at is null
       and n.type = any (array['yeni_basvuru', 'takip_ilan', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'haftalik_ozet', 'yeni_mesaj'])
       and (n.type <> 'yeni_mesaj' or n.read_at is null)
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
$$;

-- 5) Zamanlayıcı -----------------------------------------------------------------------
create or replace function public.mesaj_epostasi_bekliyor_mu()
returns boolean
language sql stable security definer
set search_path to 'public'
as $$
  select exists (select 1 from public.notifications n
                  where n.type = 'yeni_mesaj'
                    and n.eposta_gonderildi_at is null
                    and n.read_at is null
                    and n.eposta_denemeleri < 8
                    and n.eposta_sonraki_at <= now());
$$;
revoke all on function public.mesaj_epostasi_bekliyor_mu() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'mesaj-epostasi') then
    perform cron.unschedule('mesaj-epostasi');
  end if;
  perform cron.schedule(
    'mesaj-epostasi',
    '*/5 * * * *',
    'select public.eposta_tetik_cagir() where public.mesaj_epostasi_bekliyor_mu()');
end $$;
