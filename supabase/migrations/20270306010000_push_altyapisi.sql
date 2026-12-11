/*
  TELEFON BİLDİRİMİ (PUSH) ALTYAPISI (11 Aralık 2026, mobil uygulama A4)

  NEDEN
    Mobil uygulama başvuru durumu, mesaj ve bölüme uygun ilan bildirimlerini
    telefona gönderecek. Bildirimin kaynağı DEĞİŞMİYOR: web zili ne
    görüyorsa telefon da onu alıyor (public.notifications). Bu göç yalnız
    o satırları telefona taşıyan yolu kuruyor.

  BU GÖÇ
    1. push_cihazlari: Expo push adresi (token) başına bir satır. Kullanıcı
       yalnız KENDİ cihazını görür ve siler. Ekleme yalnız
       push_cihazi_kaydet RPC'siyle: aynı telefonda hesap değişince adres
       yeni hesaba geçiyor, öteki hesabın satırına dokunulamıyor.
    2. bildirim_tercihleri: push_basvuru, push_mesaj, push_uygun_ilan
       (varsayılan açık, satır yoksa açık sayılıyor, e-posta tercihleriyle aynı).
    3. notifications: push kuyruk sütunları. VAR OLAN BÜTÜN SATIRLAR
       GÖNDERİLMİŞ SAYILIYOR: geçmiş bildirimler telefona yağmaz.
    4. Kuyruk işlevleri (yalnız service_role) ve push-tetik Edge işlevinin
       çağrısı. eposta-tetik ile aynı desen: Vault anahtarı, pg_net, deyim
       düzeyinde tetikleyici. İstek atılamazsa asıl işlem DURMUYOR.
    5. pg_cron (5 dakikada bir): yalnız zamanı gelmiş bekleyen push satırı
       varsa çağrı. Tetikleyicinin kaçırdığını ya da yeniden denenecek
       satırı alıyor. ÇİFT GÖNDERİM YOK: satırlar `for update skip locked`
       ile alınıp kilit süresi boyunca başka çağrıya verilmiyor, gönderilen
       satır bir daha kuyruğa girmiyor.
    Uygulama yayınlanana kadar push_cihazlari boş: her satır "cihaz yok"
    diye gönderilmiş sayılıyor ve dışarıya hiçbir istek gitmiyor.
    Var olan e-posta tetiği ve GitHub yedek işi DEĞİŞMİYOR.

  PUSH'A GİDEN TÜRLER (başkası zilde kalır)
    Başvuru durumu: src/lib/bildirim-basvurusu.mjs OGRENCI_BASVURU_TURLERI
    (tests/push-tetik.test.mjs iki listeyi karşılaştırıyor) → push_basvuru
    Mesaj: yeni_mesaj, mesaj_istegi (satırları A5 yazacak) → push_mesaj
    Bölüme uygun ilan: uygun_yeni_ilan → push_uygun_ilan

  GERİ ALMA (yeni bir göç olarak, bu sırayla)
    select cron.unschedule('push-kuyrugu') where exists (select 1 from cron.job where jobname = 'push-kuyrugu')
    drop trigger if exists push_tetik_bildirim on public.notifications
    drop trigger if exists push_satir_hazirla on public.notifications
    drop function if exists public.push_satir_hazirla()
    drop function if exists public.push_tetikle_bildirim()
    drop function if exists public.push_tetik_cagir()
    drop function if exists public.push_bekleyen_var_mi()
    drop function if exists public.push_kuyruktan_al(integer, integer)
    drop function if exists public.push_isaretle(uuid, boolean, text)
    drop function if exists public.push_cihazi_sil(text)
    drop function if exists public.push_cihazi_kaydet(text, text)
    drop function if exists public.push_tetik_dogrula(text)
    drop function if exists public.push_turu_mu(text)
    drop index if exists public.notifications_push_kuyrugu_idx
    alter table public.notifications drop column if exists push_gonderildi_at, drop column if exists push_denemeleri, drop column if exists push_sonraki_at, drop column if exists push_son_hata
    alter table public.bildirim_tercihleri drop column if exists push_basvuru, drop column if exists push_mesaj, drop column if exists push_uygun_ilan
    drop table if exists public.push_cihazlari
    delete from vault.secrets where name = 'push_tetik_anahtari'
    (pg_cron eklentisi bırakılabilir, A6 da kullanacak.)
*/

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- 1) Cihazlar -----------------------------------------------------------
create table if not exists public.push_cihazlari (
  token       text primary key check (token ~ '^Expo(nent)?PushToken\[[^\]]{1,200}\]$'),
  user_id     uuid not null references auth.users(id) on delete cascade,
  platform    text not null check (platform in ('android', 'ios')),
  son_gorulme timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
create index if not exists push_cihazlari_kullanici_idx on public.push_cihazlari (user_id);

alter table public.push_cihazlari enable row level security;
drop policy if exists "kendi cihazini gorur" on public.push_cihazlari;
create policy "kendi cihazini gorur" on public.push_cihazlari
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "kendi cihazini siler" on public.push_cihazlari;
create policy "kendi cihazini siler" on public.push_cihazlari
  for delete to authenticated using (user_id = auth.uid());
revoke all on public.push_cihazlari from anon, authenticated;
grant select, delete on public.push_cihazlari to authenticated;

/*
  Kayıt yalnız bu RPC'yle. Aynı telefonda başka hesapla giriş yapılırsa
  adres yeni hesaba geçiyor: bildirim, telefonu o an kullanan hesaba gitmeli.
  Adresi bilmeyen biri başkasının satırını göremez (SELECT politikası).
*/
create or replace function public.push_cihazi_kaydet(p_token text, p_platform text)
returns void
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then
    raise exception 'oturum-yok' using errcode = '42501';
  end if;
  insert into public.push_cihazlari (token, user_id, platform)
  values (p_token, auth.uid(), p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, son_gorulme = now();
end;
$$;
revoke all on function public.push_cihazi_kaydet(text, text) from public, anon;
grant execute on function public.push_cihazi_kaydet(text, text) to authenticated;

-- 2) Tercihler ------------------------------------------------------------
alter table public.bildirim_tercihleri
  add column if not exists push_basvuru    boolean not null default true,
  add column if not exists push_mesaj      boolean not null default true,
  add column if not exists push_uygun_ilan boolean not null default true;

-- 3) Kuyruk sütunları; geçmiş satırlar gönderilmiş ---------------------
alter table public.notifications
  add column if not exists push_gonderildi_at timestamptz,
  add column if not exists push_denemeleri    integer not null default 0,
  add column if not exists push_sonraki_at    timestamptz not null default now(),
  add column if not exists push_son_hata      text;

update public.notifications
   set push_gonderildi_at = now(), push_son_hata = 'gecmis'
 where push_gonderildi_at is null;

create index if not exists notifications_push_kuyrugu_idx
  on public.notifications (push_sonraki_at)
  where push_gonderildi_at is null;

-- 4) Tür listesi tek yerde -------------------------------------------------
create or replace function public.push_turu_mu(p_tur text)
returns boolean
language sql immutable
set search_path to 'public'
as $$
  select p_tur = any (array[
    'inceleniyor', 'degerlendirme', 'gorusme_daveti', 'gorusme_guncellendi',
    'teklif', 'olumsuz', 'basvuru_goruntulendi', 'basvuru_yanit_bekliyor',
    'yeni_mesaj', 'mesaj_istegi',
    'uygun_yeni_ilan'
  ]);
$$;

-- Vault anahtarı ve doğrulama (eposta-tetik ile aynı) --------------------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'push_tetik_anahtari') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'push_tetik_anahtari',
      'push-tetik Edge işlevinin çağrı anahtarı (20270306010000)');
  end if;
end $$;

create or replace function public.push_tetik_dogrula(p_anahtar text)
returns boolean
language sql stable security definer
set search_path to 'public'
as $$
  select coalesce(p_anahtar, '') <> ''
     and exists (select 1 from vault.decrypted_secrets s
                  where s.name = 'push_tetik_anahtari' and s.decrypted_secret = p_anahtar);
$$;

-- Kuyruktan alma --------------------------------------------------------
create or replace function public.push_kuyruktan_al(p_adet integer default 50, p_kilit_dakika integer default 5)
returns table (id uuid, alici uuid, tur text, baslik text, hedef text, tokenlar text[])
language plpgsql security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  /* Push'a gitmeyen türler kuyrukta beklemesin. */
  update public.notifications n
     set push_gonderildi_at = now(), push_son_hata = 'tur-disi'
   where n.push_gonderildi_at is null and not public.push_turu_mu(n.type);

  /* Tercihi kapalı alıcı: zil bildirimi duruyor, yalnız telefona gitmiyor. */
  update public.notifications n
     set push_gonderildi_at = now(), push_son_hata = 'tercih-kapali'
   where n.push_gonderildi_at is null
     and exists (select 1 from public.bildirim_tercihleri t
                  where t.user_id = n.recipient_id
                    and ((n.type in ('yeni_mesaj', 'mesaj_istegi') and not t.push_mesaj)
                      or (n.type = 'uygun_yeni_ilan' and not t.push_uygun_ilan)
                      or (n.type not in ('yeni_mesaj', 'mesaj_istegi', 'uygun_yeni_ilan') and not t.push_basvuru)));

  /* Cihazı olmayan alıcı (uygulama yüklü değil): kuyruk büyümesin. */
  update public.notifications n
     set push_gonderildi_at = now(), push_son_hata = 'cihaz-yok'
   where n.push_gonderildi_at is null
     and not exists (select 1 from public.push_cihazlari c where c.user_id = n.recipient_id);

  return query
  with alinan as (
    select n.id
      from public.notifications n
     where n.push_gonderildi_at is null
       and n.push_denemeleri < 8
       and n.push_sonraki_at <= now()
     order by n.created_at
     limit greatest(1, least(p_adet, 200))
       for update skip locked
  ), kilit as (
    update public.notifications g
       set push_sonraki_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
     where g.id in (select a.id from alinan a)
    returning g.*
  )
  select k.id, k.recipient_id, k.type, k.title, k.target_url,
         (select array_agg(c.token order by c.son_gorulme desc)
            from public.push_cihazlari c where c.user_id = k.recipient_id)
    from kilit k;
end;
$$;

create or replace function public.push_isaretle(p_id uuid, p_basarili boolean, p_hata text default null)
returns void
language sql security definer
set search_path to 'pg_catalog', 'public'
as $$
  update public.notifications
     set push_denemeleri = push_denemeleri + 1,
         push_gonderildi_at = case when p_basarili then now() else push_gonderildi_at end,
         push_son_hata = case when p_basarili then null else left(p_hata, 500) end,
         push_sonraki_at = case
           when p_basarili then push_sonraki_at
           else now() + make_interval(mins => power(2, least(push_denemeleri + 1, 7))::int)
         end
   where id = p_id;
$$;

create or replace function public.push_cihazi_sil(p_token text)
returns void
language sql security definer
set search_path to 'public'
as $$
  delete from public.push_cihazlari where token = p_token;
$$;

/* Zamanlayıcının "çağırmaya değer mi" sorusu: boşsa istek atılmıyor. */
create or replace function public.push_bekleyen_var_mi()
returns boolean
language sql stable security definer
set search_path to 'public'
as $$
  select exists (select 1 from public.notifications n
                  where n.push_gonderildi_at is null
                    and n.push_denemeleri < 8
                    and n.push_sonraki_at <= now());
$$;

/*
  Satır yazılırken karar: push'a gitmeyen tür ya da cihazı olmayan alıcı
  hemen "gönderilmiş" sayılıyor. Böylece kuyrukta yalnız gerçekten
  telefona gidecek satırlar kalıyor ve zamanlayıcı boşuna çağrı yapmıyor.
  Bu işlev hata verirse satır yine yazılıyor (kuyruk işlevi sonra eler).
*/
create or replace function public.push_satir_hazirla()
returns trigger
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if not public.push_turu_mu(new.type) then
    new.push_gonderildi_at := now();
    new.push_son_hata := 'tur-disi';
  elsif not exists (select 1 from public.push_cihazlari c where c.user_id = new.recipient_id) then
    new.push_gonderildi_at := now();
    new.push_son_hata := 'cihaz-yok';
  end if;
  return new;
exception when others then
  raise warning 'push_satir_hazirla: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists push_satir_hazirla on public.notifications;
create trigger push_satir_hazirla
  before insert on public.notifications
  for each row execute function public.push_satir_hazirla();

-- Çağrı ve tetikleyici ------------------------------------------------------
create or replace function public.push_tetik_cagir()
returns void
language plpgsql security definer
set search_path to 'public'
as $$
declare
  anahtar text;
begin
  select s.decrypted_secret into anahtar from vault.decrypted_secrets s where s.name = 'push_tetik_anahtari';
  if anahtar is null then return; end if;
  perform net.http_post(
    url := 'https://gdumgdgwlfnohkaucfow.supabase.co/functions/v1/push-tetik',
    body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-push-tetik', anahtar),
    timeout_milliseconds := 10000);
exception when others then
  raise warning 'push_tetik_cagir: %', sqlerrm;
end;
$$;

/* Yalnız telefona gidecek satır geldiyse çağır (push_satir_hazirla eledi). */
create or replace function public.push_tetikle_bildirim()
returns trigger
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if exists (select 1 from yeni_satirlar y where y.push_gonderildi_at is null) then
    perform public.push_tetik_cagir();
  end if;
  return null;
exception when others then
  raise warning 'push_tetikle_bildirim: %', sqlerrm;
  return null;
end;
$$;

drop trigger if exists push_tetik_bildirim on public.notifications;
create trigger push_tetik_bildirim
  after insert on public.notifications
  referencing new table as yeni_satirlar
  for each statement execute function public.push_tetikle_bildirim();

-- Yetkiler: kuyruk yalnız service_role ------------------------------------
revoke all on function public.push_tetik_dogrula(text) from public, anon, authenticated;
revoke all on function public.push_kuyruktan_al(integer, integer) from public, anon, authenticated;
revoke all on function public.push_isaretle(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.push_cihazi_sil(text) from public, anon, authenticated;
revoke all on function public.push_bekleyen_var_mi() from public, anon, authenticated;
revoke all on function public.push_tetik_cagir() from public, anon, authenticated;
revoke all on function public.push_tetikle_bildirim() from public, anon, authenticated;
revoke all on function public.push_satir_hazirla() from public, anon, authenticated;
grant execute on function public.push_tetik_dogrula(text) to service_role;
grant execute on function public.push_kuyruktan_al(integer, integer) to service_role;
grant execute on function public.push_isaretle(uuid, boolean, text) to service_role;
grant execute on function public.push_cihazi_sil(text) to service_role;

-- 5) Zamanlayıcı -------------------------------------------------------------
do $$
begin
  if exists (select 1 from cron.job where jobname = 'push-kuyrugu') then
    perform cron.unschedule('push-kuyrugu');
  end if;
  perform cron.schedule(
    'push-kuyrugu',
    '*/5 * * * *',
    'select public.push_tetik_cagir() where public.push_bekleyen_var_mi()');
end $$;
