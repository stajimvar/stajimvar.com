/*
  EŞLEŞME E-POSTASINI GÜÇLENDİRME (14 Aralık 2026, kullanıcı isteği)

  "Öğrenci ilan maili kuralım" — kariyer.net'in aday e-postaları örnek
  gösterildi ("X şirketi seni arıyor", tek çağrı, ayrı gönderim alt alan
  adı, tek tıkla çıkış). Mevcut e-posta (20270305010000) güçlendiriliyor,
  yenisi kurulmuyor.

  ÖLÇÜLDÜ (14 Aralık 2026, üretim, salt okuma)
    - 11–14 Aralık: 51 e-posta, 49 öğrenci, hata yok. 11 Aralık'ta öğrenci
      başına ortalama 18 ilan eşleşti; e-posta 10'unu gösterdi.
    - 14 Aralık koşusu İstanbul saatiyle 00:28'de kaydedildi: GitHub
      zamanlaması saatlerce gecikti, e-posta gece yarısı gitti.
    - eposta_riza_kayitlari BOŞ: kayıt formundaki kutu
      (marketing_consent + marketing_consent_metin_surumu) handle_new_user'da
      yalnız profiles'a yazılıyor, rıza defterine düşmüyor.
    - Şirketin doğrudan açtığı (employer_posted) yayındaki 17 ilan, son 30
      günde 7 yeni. Konu satırında şirket adı yok.

  KARARLAR
    1. ANLIK E-POSTA: şirketin StajımVar'da kendisi açtığı ilan, alanı
       eşleşen izinli öğrenciye tek ilanlı e-postayla gidiyor. Aday kümesi
       eslesme_adaylari() ile AYNI (izin, doğrulanmış e-posta, başvurmamış,
       daha önce gönderilmemiş). Öğrenci başına günde en çok bir anlık
       e-posta (kişi + gün birincil anahtar). Giden ilan teslim defterine
       yazılıyor; günlük özette tekrar çıkmıyor. Pencere 24 saat; daha eski
       ilan günlük özete kalıyor.
    2. GECE GÖNDERİM YOK: iki kuyruk da yalnız İstanbul saatiyle 08:00–20:59
       arasında satır veriyor. Gece hazırlanan e-posta sabah gidiyor.
    3. GÜNLÜK ÖZET EN ÇOK 5 İLAN (önceki 10). Şirketin doğrudan açtığı ilan
       listede başa geçiyor. Kalemlere şirket adı ve staj işareti ekleniyor;
       konu satırı şirket adıyla başlıyor (scripts/eslesme-epostasi.mjs).
    4. KAYIT ANINDAKİ İZİN rıza defterine 'kayit' kaynağıyla, metin
       sürümüyle yazılıyor. Sürümsüz (eski istemci) izin deftere yazılmıyor;
       tablonun kuralı sürümsüz açılışı reddediyor.
    5. ABONELİKTEN ÇIKMA bekleyen anlık e-postayı da iptal ediyor.

  BU GÖÇ YAZMIYOR / DEĞİŞTİRMİYOR
    Mevcut satırların hiçbiri. eslesme_adaylari aynen. Zil bildirimleri
    aynen. handle_new_user'ın profil ve öğrenci profili ekleme kısmı aynen.

  GERİ ALMA
    drop function if exists public.eslesme_anlik_isaretle(uuid, date, boolean, text);
    drop function if exists public.eslesme_anlik_kuyruktan_al(integer, integer);
    drop function if exists public.eslesme_anlik_hazirla(boolean);
    drop table if exists public.eslesme_anlik_epostalari;
    -- eslesme_epostalarini_hazirla, eslesme_eposta_kuyruktan_al,
    -- eslesme_epostasi_kapat_servis ve handle_new_user için
    -- 20270305010000 ve 20260826050000'deki tanımları yeniden çalıştır.
    drop function if exists public.eslesme_gonderim_saati_mi(timestamptz);
    alter table public.eposta_riza_kayitlari drop constraint if exists eposta_riza_kayitlari_kaynak_check;
    alter table public.eposta_riza_kayitlari add constraint eposta_riza_kayitlari_kaynak_check
      check (kaynak in ('ayarlar', 'abonelikten-cik'));
*/

-- 1) KAYIT ANINDAKİ İZİN RIZA DEFTERİNE -----------------------------------------

alter table public.eposta_riza_kayitlari drop constraint if exists eposta_riza_kayitlari_kaynak_check;
alter table public.eposta_riza_kayitlari add constraint eposta_riza_kayitlari_kaynak_check
  check (kaynak in ('ayarlar', 'abonelikten-cik', 'kayit'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  meta      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  consented boolean := coalesce((meta->>'kvkk_consent')::boolean, false);
  izin      boolean := coalesce((meta->>'marketing_consent')::boolean, false);
  izin_metni text := nullif(meta->>'marketing_consent_metin_surumu', '');
  ad        text := nullif(trim(coalesce(
                      meta->>'full_name',
                      meta->>'name',
                      meta->>'preferred_username',
                      ''
                    )), '');
begin
  insert into public.profiles (
    id, email, full_name, role,
    kvkk_consent_at, kvkk_consent_version, marketing_consent
  )
  values (
    new.id,
    new.email,
    coalesce(ad, ''),
    -- DAIMA 'student'. Yetki yukseltme kayit formundan yapilamaz.
    'student',
    case when consented then now() else null end,
    nullif(meta->>'kvkk_consent_version', ''),
    izin
  );

  insert into public.student_profiles (id) values (new.id)
  on conflict (id) do nothing;

  /* Rızanın ispatı: kayıt formundaki kutu, hangi metin sürümüne. */
  if izin and izin_metni ~ '^[0-9]{1,6}$' then
    insert into public.eposta_riza_kayitlari (user_id, acik, kaynak, metin_surumu)
    values (new.id, true, 'kayit', izin_metni::integer);
  end if;

  return new;
end;
$$;

-- 2) GÖNDERİM SAATİ ---------------------------------------------------------------

create or replace function public.eslesme_gonderim_saati_mi(p_an timestamptz default now())
returns boolean language sql stable set search_path to pg_catalog
as $$
  select extract(hour from (p_an at time zone 'Europe/Istanbul')) between 8 and 20
$$;

comment on function public.eslesme_gonderim_saati_mi(timestamptz) is
  'Öğrenci e-postaları yalnız İstanbul saatiyle 08:00–20:59 arasında gönderiliyor.';

-- 3) GÜNLÜK ÖZET: EN ÇOK 5 İLAN, ŞİRKET ADI, DOĞRUDAN İLAN BAŞTA ------------------

create or replace function public.eslesme_epostalarini_hazirla(p_kuru boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  ogrenci_sayisi int := 0;
  ilan_sayisi int := 0;
  burs_sayisi int := 0;
begin
  create temporary table if not exists _eslesme_aday on commit drop as
    select * from public.eslesme_adaylari() limit 0;
  truncate _eslesme_aday;
  insert into _eslesme_aday
    select a.* from public.eslesme_adaylari() a
     where not exists (select 1 from public.eslesme_eposta_kosulari k
                        where k.student_id = a.student_id and k.gun = bugun);

  if p_kuru then
    select count(distinct student_id),
           count(*) filter (where kalem_turu = 'ilan'),
           count(*) filter (where kalem_turu = 'burs')
      into ogrenci_sayisi, ilan_sayisi, burs_sayisi
      from _eslesme_aday;
    return jsonb_build_object('kuru', true, 'ogrenci', ogrenci_sayisi, 'ilan', ilan_sayisi, 'burs', burs_sayisi);
  end if;

  with zengin as (
    select a.*,
           nullif(trim(c.name), '') as sirket,
           coalesce(l.origin::text = 'employer_posted', false) as dogrudan,
           (l.ilan_tipi in ('staj', 'uzun_donem')
             or coalesce(l.title, '') ~* '(staj|stajyer|intern|trainee)') as staj
      from _eslesme_aday a
      left join public.listings l on a.kalem_turu = 'ilan' and l.id = a.kalem_id
      left join public.companies c on c.id = l.company_id
  ), sirali as (
    select z.*,
           row_number() over (partition by z.student_id, z.kalem_turu
                              order by z.dogrudan desc, z.uygun desc, z.zaman desc, z.baslik) as sira
      from zengin z
  ), ozet as (
    select student_id,
           coalesce(jsonb_agg(jsonb_build_object('id', kalem_id, 'baslik', baslik, 'alt', alt_satir, 'yol', yol,
                                                 'sirket', sirket, 'staj', coalesce(staj, false))
                              order by sira) filter (where kalem_turu = 'ilan' and sira <= 5), '[]'::jsonb) as ilanlar,
           coalesce(jsonb_agg(jsonb_build_object('id', kalem_id, 'baslik', baslik, 'alt', alt_satir, 'yol', yol, 'uygun', uygun)
                              order by sira) filter (where kalem_turu = 'burs' and sira <= 5), '[]'::jsonb) as burslar,
           count(*) filter (where kalem_turu = 'ilan') as ilan_toplam,
           count(*) filter (where kalem_turu = 'burs') as burs_toplam
      from sirali
     group by student_id
  ), yazilan as (
    insert into public.eslesme_eposta_kosulari (student_id, gun, ilanlar, burslar, ilan_toplam, burs_toplam)
    select student_id, bugun, ilanlar, burslar, ilan_toplam, burs_toplam from ozet
    on conflict (student_id, gun) do nothing
    returning student_id, ilan_toplam, burs_toplam
  ), defter as (
    insert into public.eslesme_teslimleri (student_id, kalem_turu, kalem_id, gun)
    select a.student_id, a.kalem_turu, a.kalem_id, bugun
      from _eslesme_aday a
      join yazilan y on y.student_id = a.student_id
    on conflict do nothing
    returning 1
  )
  select (select count(*) from yazilan),
         (select coalesce(sum(ilan_toplam), 0) from yazilan),
         (select coalesce(sum(burs_toplam), 0) from yazilan)
    into ogrenci_sayisi, ilan_sayisi, burs_sayisi;

  insert into public.zamanlanmis_is_kayitlari (is_adi, islenen, ayrinti)
  values ('eslesme_epostasi', ogrenci_sayisi,
          jsonb_build_object('ilan', ilan_sayisi, 'burs', burs_sayisi));

  return jsonb_build_object('ogrenci', ogrenci_sayisi, 'ilan', ilan_sayisi, 'burs', burs_sayisi);
end;
$$;

-- 4) GÜNLÜK ÖZET KUYRUĞU: GECE SATIR YOK ----------------------------------------

create or replace function public.eslesme_eposta_kuyruktan_al(
  p_adet integer default 50,
  p_kilit_dakika integer default 10
)
returns table (
  student_id uuid, gun date, run_id uuid, alici text, ad text,
  ilanlar jsonb, burslar jsonb, ilan_toplam integer, burs_toplam integer
)
language plpgsql security definer set search_path to pg_catalog, public
as $$
begin
  /* İzni geri alınmış ya da iki günden eski bekleyen e-posta gitmiyor. */
  update public.eslesme_eposta_kosulari k
     set iptal_neden = case
           when not exists (select 1 from public.profiles p where p.id = k.student_id and p.marketing_consent)
             then 'riza-geri-alindi'
           else 'bayat' end
   where k.sent_at is null and k.iptal_neden is null
     and (k.gun < (now() at time zone 'Europe/Istanbul')::date - 1
          or not exists (select 1 from public.profiles p where p.id = k.student_id and p.marketing_consent));

  /* Gece gönderim yok: koşu gecikse de e-posta sabahı bekliyor. */
  if not public.eslesme_gonderim_saati_mi() then
    return;
  end if;

  return query
  with alinan as (
    select k.student_id, k.gun
      from public.eslesme_eposta_kosulari k
     where k.sent_at is null
       and k.iptal_neden is null
       and k.attempts < 6
       and k.next_attempt_at <= now()
     order by k.created_at
     limit greatest(1, least(p_adet, 200))
       for update skip locked
  ), kilit as (
    update public.eslesme_eposta_kosulari g
       set next_attempt_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
      from alinan a
     where g.student_id = a.student_id and g.gun = a.gun
    returning g.*
  )
  select k.student_id, k.gun, k.run_id, u.email::text,
         nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), ''),
         k.ilanlar, k.burslar, k.ilan_toplam, k.burs_toplam
    from kilit k
    join auth.users u on u.id = k.student_id and u.email_confirmed_at is not null
    join public.profiles p on p.id = k.student_id;
end;
$$;

-- 5) ANLIK E-POSTA: ŞİRKETİN DOĞRUDAN AÇTIĞI İLAN --------------------------------

create table if not exists public.eslesme_anlik_epostalari (
  student_id      uuid not null references auth.users(id) on delete cascade,
  gun             date not null,
  listing_id      uuid not null references public.listings(id) on delete cascade,
  run_id          uuid not null default gen_random_uuid(),
  ilan            jsonb not null,
  sent_at         timestamptz,
  iptal_neden     text,
  attempts        integer not null default 0,
  last_error      text,
  next_attempt_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  primary key (student_id, gun)
);
create index if not exists eslesme_anlik_epostalari_kuyruk
  on public.eslesme_anlik_epostalari (next_attempt_at)
  where sent_at is null and iptal_neden is null;

alter table public.eslesme_anlik_epostalari enable row level security;
revoke all on public.eslesme_anlik_epostalari from anon, authenticated;
drop policy if exists "yonetici anlik eslesme epostalarini okur" on public.eslesme_anlik_epostalari;
create policy "yonetici anlik eslesme epostalarini okur" on public.eslesme_anlik_epostalari
  for select to authenticated using (public.is_admin());
grant select on public.eslesme_anlik_epostalari to authenticated;

comment on table public.eslesme_anlik_epostalari is
  'Şirketin doğrudan açtığı ilan için öğrenciye tek ilanlı e-posta. Kişi + Türkiye günü başına en çok bir. Yazma yalnız servis anahtarıyla.';

create or replace function public.eslesme_anlik_hazirla(p_kuru boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  ogrenci_sayisi int := 0;
  ilan_sayisi int := 0;
begin
  create temporary table if not exists _anlik_aday on commit drop as
    select null::uuid as student_id, null::uuid as listing_id, null::jsonb as ilan, 0::bigint as sira
     limit 0;
  truncate _anlik_aday;

  insert into _anlik_aday
  select a.student_id, a.kalem_id,
         jsonb_build_object(
           'baslik', a.baslik,
           'sirket', nullif(trim(c.name), ''),
           'yol', a.yol,
           'sehir', case when l.uzaktan then 'Uzaktan' else nullif(trim(coalesce(l.il, l.city)), '') end,
           'son_basvuru', l.application_deadline,
           'ucretli', l.is_paid,
           'staj', (l.ilan_tipi in ('staj', 'uzun_donem')
                     or coalesce(l.title, '') ~* '(staj|stajyer|intern|trainee)')),
         row_number() over (partition by a.student_id order by a.zaman desc, a.kalem_id)
    from public.eslesme_adaylari(interval '24 hours') a
    join public.listings l on l.id = a.kalem_id and l.origin::text = 'employer_posted'
    left join public.companies c on c.id = l.company_id
   where a.kalem_turu = 'ilan'
     and not exists (select 1 from public.eslesme_anlik_epostalari e
                      where e.student_id = a.student_id and e.gun = bugun);

  if p_kuru then
    select count(distinct student_id), count(distinct listing_id)
      into ogrenci_sayisi, ilan_sayisi
      from _anlik_aday;
    return jsonb_build_object('kuru', true, 'ogrenci', ogrenci_sayisi, 'ilan', ilan_sayisi);
  end if;

  with yazilan as (
    insert into public.eslesme_anlik_epostalari (student_id, gun, listing_id, ilan)
    select student_id, bugun, listing_id, ilan from _anlik_aday where sira = 1
    on conflict (student_id, gun) do nothing
    returning student_id, listing_id
  ), defter as (
    /* Günlük özette aynı ilan tekrar çıkmasın. */
    insert into public.eslesme_teslimleri (student_id, kalem_turu, kalem_id, gun)
    select y.student_id, 'ilan', y.listing_id, bugun from yazilan y
    on conflict do nothing
    returning 1
  )
  select (select count(*) from yazilan), (select count(distinct listing_id) from yazilan)
    into ogrenci_sayisi, ilan_sayisi;

  if ogrenci_sayisi > 0 then
    insert into public.zamanlanmis_is_kayitlari (is_adi, islenen, ayrinti)
    values ('eslesme_anlik_epostasi', ogrenci_sayisi, jsonb_build_object('ilan', ilan_sayisi));
  end if;

  return jsonb_build_object('ogrenci', ogrenci_sayisi, 'ilan', ilan_sayisi);
end;
$$;

create or replace function public.eslesme_anlik_kuyruktan_al(
  p_adet integer default 50,
  p_kilit_dakika integer default 10
)
returns table (
  student_id uuid, gun date, run_id uuid, alici text, ad text, bolum text, ilan jsonb
)
language plpgsql security definer set search_path to pg_catalog, public
as $$
begin
  /* İzni geri alınmış ya da bugünden eski anlık e-posta gitmiyor. */
  update public.eslesme_anlik_epostalari e
     set iptal_neden = case
           when not exists (select 1 from public.profiles p where p.id = e.student_id and p.marketing_consent)
             then 'riza-geri-alindi'
           else 'bayat' end
   where e.sent_at is null and e.iptal_neden is null
     and (e.gun < (now() at time zone 'Europe/Istanbul')::date
          or not exists (select 1 from public.profiles p where p.id = e.student_id and p.marketing_consent));

  /* Kapanmış ya da yayından kalkmış ilan gitmiyor. */
  update public.eslesme_anlik_epostalari e
     set iptal_neden = 'ilan-yayinda-degil'
   where e.sent_at is null and e.iptal_neden is null
     and not exists (select 1 from public.listings l where l.id = e.listing_id and l.status = 'published');

  if not public.eslesme_gonderim_saati_mi() then
    return;
  end if;

  return query
  with alinan as (
    select e.student_id, e.gun
      from public.eslesme_anlik_epostalari e
     where e.sent_at is null
       and e.iptal_neden is null
       and e.attempts < 6
       and e.next_attempt_at <= now()
     order by e.created_at
     limit greatest(1, least(p_adet, 200))
       for update skip locked
  ), kilit as (
    update public.eslesme_anlik_epostalari g
       set next_attempt_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
      from alinan a
     where g.student_id = a.student_id and g.gun = a.gun
    returning g.*
  )
  select k.student_id, k.gun, k.run_id, u.email::text,
         nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), ''),
         nullif(trim(sp.department), ''),
         k.ilan
    from kilit k
    join auth.users u on u.id = k.student_id and u.email_confirmed_at is not null
    join public.profiles p on p.id = k.student_id
    left join public.student_profiles sp on sp.id = k.student_id;
end;
$$;

create or replace function public.eslesme_anlik_isaretle(
  p_student uuid,
  p_gun date,
  p_basarili boolean,
  p_hata text default null
)
returns void language plpgsql security definer set search_path to pg_catalog, public
as $$
begin
  update public.eslesme_anlik_epostalari
     set attempts = attempts + 1,
         sent_at = case when p_basarili then now() else sent_at end,
         last_error = case when p_basarili then null else left(p_hata, 500) end,
         next_attempt_at = case
           when p_basarili then next_attempt_at
           else now() + make_interval(mins => power(2, least(attempts + 1, 6))::int)
         end
   where student_id = p_student and gun = p_gun and sent_at is null;
end;
$$;

-- 6) ABONELİKTEN ÇIKMA BEKLEYEN ANLIK E-POSTAYI DA İPTAL EDİYOR -------------------

create or replace function public.eslesme_epostasi_kapat_servis(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update public.profiles set marketing_consent = false, updated_at = now()
   where id = p_user and marketing_consent;
  if found then
    insert into public.eposta_riza_kayitlari (user_id, acik, kaynak) values (p_user, false, 'abonelikten-cik');
  end if;
  update public.eslesme_eposta_kosulari
     set iptal_neden = 'riza-geri-alindi'
   where student_id = p_user and sent_at is null and iptal_neden is null;
  update public.eslesme_anlik_epostalari
     set iptal_neden = 'riza-geri-alindi'
   where student_id = p_user and sent_at is null and iptal_neden is null;
  return true;
end;
$$;

-- 7) YETKİLER -------------------------------------------------------------------

revoke all on function public.eslesme_gonderim_saati_mi(timestamptz) from public, anon, authenticated;
grant execute on function public.eslesme_gonderim_saati_mi(timestamptz) to service_role;

revoke all on function public.eslesme_epostalarini_hazirla(boolean) from public, anon, authenticated;
grant execute on function public.eslesme_epostalarini_hazirla(boolean) to service_role;

revoke all on function public.eslesme_eposta_kuyruktan_al(integer, integer) from public, anon, authenticated;
grant execute on function public.eslesme_eposta_kuyruktan_al(integer, integer) to service_role;

revoke all on function public.eslesme_epostasi_kapat_servis(uuid) from public, anon, authenticated;
grant execute on function public.eslesme_epostasi_kapat_servis(uuid) to service_role;

revoke all on function public.eslesme_anlik_hazirla(boolean) from public, anon, authenticated;
grant execute on function public.eslesme_anlik_hazirla(boolean) to service_role;

revoke all on function public.eslesme_anlik_kuyruktan_al(integer, integer) from public, anon, authenticated;
grant execute on function public.eslesme_anlik_kuyruktan_al(integer, integer) to service_role;

revoke all on function public.eslesme_anlik_isaretle(uuid, date, boolean, text) from public, anon, authenticated;
grant execute on function public.eslesme_anlik_isaretle(uuid, date, boolean, text) to service_role;
