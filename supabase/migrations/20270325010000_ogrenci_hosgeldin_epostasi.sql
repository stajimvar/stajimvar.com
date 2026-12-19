/*
  ÖĞRENCİ HOŞ GELDİN E-POSTASI (19 Aralık 2026, kullanıcı isteği: "Evet, ekle")

  NEDEN
    Öğrenciye kayıttan sonra yalnız "e-postanı doğrula" e-postası gidiyordu.
    Yeni tasarım (Gmail'de Birincil'e düşen şablon, _shared/ogrenci-sablon.mjs)
    e-postasını doğrulayan her yeni öğrenciye BİR KEZ hoş geldin e-postası
    olarak gidiyor.

  KURALLAR
    · Yalnız bu göçten SONRA e-postası doğrulanan hesaplar (eskilere yağmur yok).
    · Hesap başına en çok bir e-posta (birincil anahtar user_id, gonderildi_at
      bir kez doluyor Idempotency-Key ogrenci-hosgeldin-<id>).
    · Yalnız öğrenci: gönderim anında profiles.role = 'student' ve kayıt
      formunda şirket niyeti (kayit_niyeti) yok. Değilse 'ogrenci-degil' notuyla düşüyor.
    · Hesap e-postası: pazarlama izni gerektirmiyor, içerikte ilan yok.
    · Doğrulamadan iki dakika sonra gidiyor (OAuth kaydında profil ve rol
      yazılsın diye) pg_cron 5 dakikada bir yalnız bekleyen varsa eposta-tetik'i çağırıyor.
    · Tetikleyici hata verirse kayıt/doğrulama YİNE sürüyor (yalnız uyarı).

  GERİ ALMA
    select cron.unschedule('ogrenci-hosgeldin-epostasi')
    drop trigger if exists ogrenci_hosgeldin_kuyrukla on auth.users
    drop function if exists public.ogrenci_hosgeldin_kuyrukla(), public.ogrenci_hosgeldin_bekliyor_mu(),
      public.ogrenci_hosgeldin_kuyruktan_al(integer, integer), public.ogrenci_hosgeldin_isaretle(uuid, boolean, text)
    drop table if exists public.ogrenci_hosgeldin_epostalari
*/

-- 1) Kuyruk ----------------------------------------------------------------------
create table if not exists public.ogrenci_hosgeldin_epostalari (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  created_at     timestamptz not null default now(),
  sonraki_at     timestamptz not null default now() + interval '2 minutes',
  denemeler      integer not null default 0,
  gonderildi_at  timestamptz,
  son_hata       text
);
alter table public.ogrenci_hosgeldin_epostalari enable row level security;
revoke all on public.ogrenci_hosgeldin_epostalari from public, anon, authenticated;

-- 2) Doğrulanınca kuyruğa --------------------------------------------------------
create or replace function public.ogrenci_hosgeldin_kuyrukla()
returns trigger
language plpgsql security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  if new.email_confirmed_at is not null
     and (tg_op = 'INSERT' or old.email_confirmed_at is null)
     and nullif(new.raw_user_meta_data->>'kayit_niyeti', '') is null then
    insert into public.ogrenci_hosgeldin_epostalari (user_id) values (new.id)
    on conflict (user_id) do nothing;
  end if;
  return new;
exception when others then
  raise warning 'ogrenci_hosgeldin_kuyrukla: %', sqlerrm;
  return new;
end;
$$;
revoke all on function public.ogrenci_hosgeldin_kuyrukla() from public, anon, authenticated;

drop trigger if exists ogrenci_hosgeldin_kuyrukla on auth.users;
create trigger ogrenci_hosgeldin_kuyrukla
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.ogrenci_hosgeldin_kuyrukla();

-- 3) Kuyruktan al / işaretle (yalnız service_role) -----------------------------------
create or replace function public.ogrenci_hosgeldin_kuyruktan_al(p_adet integer default 20, p_kilit_dakika integer default 10)
returns table (id uuid, alici text, ad text)
language plpgsql security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  /* Öğrenci olmayan (şirket niyeti ya da rolü değişmiş) hesap düşüyor. */
  update public.ogrenci_hosgeldin_epostalari h
     set gonderildi_at = now(), son_hata = 'ogrenci-degil'
   where h.gonderildi_at is null
     and h.sonraki_at <= now()
     and not exists (
       select 1 from public.profiles p join auth.users u on u.id = p.id
        where p.id = h.user_id and p.role = 'student'
          and nullif(u.raw_user_meta_data->>'kayit_niyeti', '') is null);

  return query
  with alinan as (
    select h.user_id
      from public.ogrenci_hosgeldin_epostalari h
     where h.gonderildi_at is null
       and h.denemeler < 8
       and h.sonraki_at <= now()
     order by h.created_at
     limit greatest(1, least(p_adet, 100))
       for update skip locked
  ), kilit as (
    update public.ogrenci_hosgeldin_epostalari g
       set sonraki_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
     where g.user_id in (select a.user_id from alinan a)
    returning g.user_id
  )
  select k.user_id, u.email::text,
         nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), '')
    from kilit k
    join auth.users u on u.id = k.user_id and u.email_confirmed_at is not null
    join public.profiles p on p.id = k.user_id;
end;
$$;

create or replace function public.ogrenci_hosgeldin_isaretle(p_id uuid, p_basarili boolean, p_hata text default null)
returns void
language sql security definer
set search_path to 'pg_catalog', 'public'
as $$
  update public.ogrenci_hosgeldin_epostalari
     set denemeler = denemeler + 1,
         gonderildi_at = case when p_basarili then now() else gonderildi_at end,
         son_hata = case when p_basarili then null else left(p_hata, 500) end,
         sonraki_at = case
           when p_basarili then sonraki_at
           else now() + make_interval(mins => power(2, least(denemeler + 1, 7))::int)
         end
   where user_id = p_id;
$$;

create or replace function public.ogrenci_hosgeldin_bekliyor_mu()
returns boolean
language sql stable security definer
set search_path to 'pg_catalog', 'public'
as $$
  select exists (select 1 from public.ogrenci_hosgeldin_epostalari
                  where gonderildi_at is null and denemeler < 8 and sonraki_at <= now());
$$;

revoke all on function public.ogrenci_hosgeldin_kuyruktan_al(integer, integer) from public, anon, authenticated;
revoke all on function public.ogrenci_hosgeldin_isaretle(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.ogrenci_hosgeldin_bekliyor_mu() from public, anon, authenticated;
grant execute on function public.ogrenci_hosgeldin_kuyruktan_al(integer, integer) to service_role;
grant execute on function public.ogrenci_hosgeldin_isaretle(uuid, boolean, text) to service_role;

-- 4) Zamanlama: yalnız bekleyen varsa ------------------------------------------------
select cron.unschedule('ogrenci-hosgeldin-epostasi')
 where exists (select 1 from cron.job where jobname = 'ogrenci-hosgeldin-epostasi');
select cron.schedule('ogrenci-hosgeldin-epostasi', '*/5 * * * *',
  'select public.eposta_tetik_cagir() where public.ogrenci_hosgeldin_bekliyor_mu()');
