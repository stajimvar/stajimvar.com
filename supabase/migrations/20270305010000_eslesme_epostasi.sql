/*
  BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI (11 Aralık 2026, kullanıcı isteği)

  "Öğrencilere siteye yeni ilan eklendi ya da onun bölümüyle alakalı bir
  staj ilanı, iş ilanı veyahut ona uygun burs veya yeni burs ilanı siteye
  yüklendiğinde mail gitmesi."

  ÖLÇÜLDÜ (11 Aralık 2026, üretim, salt okuma)
    - Kayıt formunda isteğe bağlı kutu var: "Yeni staj ilanı ve burs
      duyurularını e-posta ile almak istiyorum" → profiles.marketing_consent.
      144 öğrencinin 57'si işaretlemiş; 52'sinin e-postası doğrulanmış.
      Bu izin bugüne kadar HİÇBİR gönderimde kullanılmadı.
    - Bölüme uygun yeni ilan yalnız zile düşüyor (ogrenci_ilan_bildirimleri,
      'uygun_yeni_ilan'); e-postası yok.
    - Yeni burs için hiçbir bildirim yok.
    - Yayındaki 71 fırsatın hiçbirinde bölüm/seviye/şehir doğrulama damgası
      yok (src/lib/burs-uygunluk.mjs: bilinmeyen ≠ kısıtsız).
    - GitHub zamanlaması saatlerce gecikiyor (06:00 yerine 14:00–21:47 UTC)
      ve 7 Aralık'ta hiç çalışmadı: "son 24 saat" penceresi ilan kaçırıyor.

  KARARLAR
    1. ALICI: yalnız izin vermiş öğrenci (profiles.marketing_consent) ve
       doğrulanmış e-posta. İzin kayıt formundaki kutudan ya da Bildirim
       ayarlarından geliyor; her değişiklik eposta_riza_kayitlari'na düşüyor.
    2. GÜNDE EN ÇOK BİR E-POSTA: ilanlar ve burslar aynı e-postada.
       Kişi + Türkiye günü birincil anahtar (eslesme_eposta_kosulari).
    3. AYNI KALEM BİR KEZ: teslim defteri (eslesme_teslimleri), kişi + tür +
       kalem. İlan yeniden yayına çıksa da ikinci kez gitmiyor.
    4. PENCERE 72 SAAT + DEFTER: geciken ya da atlanan bir gün ilan
       kaçırmıyor; defter tekrarı önlüyor. İzni yeni açan öğrenciye en çok
       son 3 günün kalemleri gidiyor, geçmiş yağmuru yok.
    5. İLAN EŞLEŞMESİ sitenin bugünkü kuralı (ogrenci_ilan_bildirimleri ile
       aynı): bölüm (ad ya da onaylı takma ad) → department_sectors →
       ilanın BİRİNCİL alanı. Staj ve iş ilanı ayrımı yok, ikisi de giriyor.
       Başvurduğu ve son başvurusu geçmiş ilan girmiyor.
    6. BURS: yeni yayımlanan burs türü fırsat (burs, KYK, öğrenci desteği,
       yurt dışı). "Sana uygun" etiketi YALNIZ üç boyutu (bölüm, seviye,
       şehir) doğrulanmış ve öğrenciye uyan bursta. Doğrulanmış bir boyutta
       öğrenciye UYMAYAN burs hiç gitmiyor. Doğrulanmamış burs "yeni burs"
       olarak gidiyor, uygunluk iddiası yok.
    7. E-POSTADA EN ÇOK 10 İLAN + 5 BURS; fazlası "ve N ilan daha" bağlantısı.
       Sınırın dışında kalanlar da defterde: ertesi gün yeniden gelmiyor.
    8. İÇERİK GÖNDERİMDEN ÖNCE SABİT (koşu satırındaki jsonb): yeniden
       denemede aynı e-posta, aynı Idempotency-Key.

  BU GÖÇ YAZMIYOR / DEĞİŞTİRMİYOR
    Mevcut hiçbir fonksiyon, tablo ya da politika. Zil bildirimleri
    (uygun_yeni_ilan) aynen. profiles.marketing_consent yalnız iki yeni
    RPC'den yazılıyor (kişinin kendisi ya da abonelikten çıkma bağlantısı).

  GERİ ALMA
    drop function if exists public.eslesme_eposta_isaretle(uuid, date, boolean, text);
    drop function if exists public.eslesme_eposta_kuyruktan_al(integer, integer);
    drop function if exists public.eslesme_epostalarini_hazirla(boolean);
    drop function if exists public.eslesme_adaylari(interval);
    drop function if exists public.eslesme_epostasi_kapat_servis(uuid);
    drop function if exists public.eslesme_epostasi_ayarla(boolean, integer);
    drop function if exists public.eslesme_epostasi_durumu();
    drop function if exists public.egitim_duzeyi_anahtari(text);
    drop table if exists public.eslesme_eposta_kosulari;
    drop table if exists public.eslesme_teslimleri;
    drop table if exists public.eposta_riza_kayitlari;
*/

-- 1) RIZA KAYDI -----------------------------------------------------------------

/*
  Kim, ne zaman, hangi metne izin verdi ya da izni geri aldı. Yalnız
  ekleniyor; istemci yazamıyor (yazan iki security definer RPC).
*/
create table if not exists public.eposta_riza_kayitlari (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  acik         boolean not null,
  kaynak       text not null check (kaynak in ('ayarlar', 'abonelikten-cik')),
  metin_surumu integer,
  created_at   timestamptz not null default now(),
  constraint eposta_riza_acilis_surumu check (not acik or metin_surumu is not null)
);
create index if not exists eposta_riza_kayitlari_kisi on public.eposta_riza_kayitlari (user_id, created_at desc);

alter table public.eposta_riza_kayitlari enable row level security;
revoke all on public.eposta_riza_kayitlari from anon, authenticated;
grant select on public.eposta_riza_kayitlari to authenticated;
drop policy if exists "kendi riza kaydini gorur" on public.eposta_riza_kayitlari;
create policy "kendi riza kaydini gorur" on public.eposta_riza_kayitlari
  for select to authenticated using (user_id = auth.uid());

comment on table public.eposta_riza_kayitlari is
  'Eşleşme e-postası (profiles.marketing_consent) izninin açılış/kapanış kaydı. Yazma yalnız RPC.';

-- 2) TESLİM DEFTERİ VE KOŞULAR --------------------------------------------------

create table if not exists public.eslesme_teslimleri (
  student_id  uuid not null references auth.users(id) on delete cascade,
  kalem_turu  text not null check (kalem_turu in ('ilan', 'burs')),
  kalem_id    uuid not null,
  gun         date not null,
  created_at  timestamptz not null default now(),
  primary key (student_id, kalem_turu, kalem_id)
);

create table if not exists public.eslesme_eposta_kosulari (
  student_id      uuid not null references auth.users(id) on delete cascade,
  gun             date not null,
  run_id          uuid not null default gen_random_uuid(),
  ilanlar         jsonb not null default '[]'::jsonb,
  burslar         jsonb not null default '[]'::jsonb,
  ilan_toplam     integer not null default 0,
  burs_toplam     integer not null default 0,
  sent_at         timestamptz,
  iptal_neden     text,
  attempts        integer not null default 0,
  last_error      text,
  next_attempt_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  primary key (student_id, gun)
);
create index if not exists eslesme_eposta_kosulari_kuyruk
  on public.eslesme_eposta_kosulari (next_attempt_at)
  where sent_at is null and iptal_neden is null;

/* İki tablo da yalnız servis anahtarıyla; istemci okumuyor, yazmıyor. */
alter table public.eslesme_teslimleri enable row level security;
alter table public.eslesme_eposta_kosulari enable row level security;
revoke all on public.eslesme_teslimleri, public.eslesme_eposta_kosulari from anon, authenticated;

drop policy if exists "yonetici eslesme kosularini okur" on public.eslesme_eposta_kosulari;
create policy "yonetici eslesme kosularini okur" on public.eslesme_eposta_kosulari
  for select to authenticated using (public.is_admin());
grant select on public.eslesme_eposta_kosulari to authenticated;

-- 3) YARDIMCI: EĞİTİM DÜZEYİ ANAHTARI ------------------------------------------

/*
  Öğrenci 'on_lisans' / 'yuksek_lisans' yazıyor, fırsat 'Ön lisans' /
  'Yüksek Lisans'. İkisi de aynı anahtara iniyor.
*/
create or replace function public.egitim_duzeyi_anahtari(p text)
returns text language sql immutable set search_path to 'pg_catalog'
as $$
  select nullif(regexp_replace(
           lower(translate(trim(coalesce(p, '')), 'ÖöÜüİIıŞşĞğÇç', 'oouuiiissggcc')),
           '[\s-]+', '_', 'g'), '')
$$;

-- 4) İZİN: DURUM, AÇ/KAPA, ABONELİKTEN ÇIK --------------------------------------

create or replace function public.eslesme_epostasi_durumu()
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select p.marketing_consent from public.profiles p where p.id = auth.uid()), false)
$$;

/*
  Kişinin kendisi açıp kapatıyor. Açarken gösterilen metnin sürümü ŞART
  (20261003020000 ile aynı ilke: damga var ama neye onay verildiği yoksa
  rıza kaydı eksik).
*/
create or replace function public.eslesme_epostasi_ayarla(p_acik boolean, p_metin_surumu integer default null)
returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare
  kisi uuid := auth.uid();
begin
  if kisi is null then
    raise exception 'Oturum gerekiyor.' using errcode = '42501';
  end if;
  if p_acik is null then
    raise exception 'Tercih boş olamaz.' using errcode = '22023';
  end if;
  if p_acik and p_metin_surumu is null then
    raise exception 'E-posta açmak için rıza metni sürümü gerekiyor.'
      using errcode = '23514', detail = 'riza-surumu-yok';
  end if;

  update public.profiles set marketing_consent = p_acik, updated_at = now()
   where id = kisi and marketing_consent is distinct from p_acik;
  if found then
    insert into public.eposta_riza_kayitlari (user_id, acik, kaynak, metin_surumu)
    values (kisi, p_acik, 'ayarlar', case when p_acik then p_metin_surumu end);
  end if;
  return p_acik;
end;
$$;

/* Abonelikten çıkma bağlantısı (functions/api/eslesme-aboneligi.ts). Yalnız kapatır. */
create or replace function public.eslesme_epostasi_kapat_servis(p_user uuid)
returns boolean language plpgsql security definer set search_path to 'public'
as $$
begin
  update public.profiles set marketing_consent = false, updated_at = now()
   where id = p_user and marketing_consent;
  if found then
    insert into public.eposta_riza_kayitlari (user_id, acik, kaynak) values (p_user, false, 'abonelikten-cik');
  end if;
  /* Bekleyen bugünkü e-posta da gitmesin. */
  update public.eslesme_eposta_kosulari
     set iptal_neden = 'riza-geri-alindi'
   where student_id = p_user and sent_at is null and iptal_neden is null;
  return true;
end;
$$;

-- 5) ADAYLAR --------------------------------------------------------------------

/*
  İzinli + doğrulanmış e-postalı öğrenciler için, defterde olmayan aday
  kalemler. Yan etkisiz: önizleme (kuru) de bunu kullanıyor.
*/
create or replace function public.eslesme_adaylari(p_pencere interval default interval '72 hours')
returns table (
  student_id uuid,
  kalem_turu text,
  kalem_id uuid,
  baslik text,
  alt_satir text,
  yol text,
  uygun boolean,
  zaman timestamptz
)
language sql stable security definer set search_path to 'public'
as $$
  with ogrenci as (
    select sp.id, sp.department, sp.education_level, sp.city
      from public.student_profiles sp
      join public.profiles p on p.id = sp.id and p.role = 'student' and p.marketing_consent
      join auth.users u on u.id = sp.id and u.email_confirmed_at is not null
  ), ogrenci_alan as (
    select distinct o.id as ogrenci, ds.sector_id as alan
      from ogrenci o
      join public.departments d
        on lower(d.ad) = lower(trim(o.department))
        or exists (select 1 from public.department_aliases da
                    where da.department_id = d.id and lower(da.takma_ad) = lower(trim(o.department)))
      join public.department_sectors ds on ds.department_id = d.id
     where coalesce(trim(o.department), '') <> ''
  ), ilan as (
    select oa.ogrenci, l.id, l.title, c.name as sirket, l.city,
           greatest(l.posted_at, l.created_at) as zaman
      from ogrenci_alan oa
      join public.listings l
        on l.status = 'published'
       and cardinality(l.alan_idleri) > 0
       and l.alan_idleri[1] = oa.alan
       and greatest(l.posted_at, l.created_at) > now() - p_pencere
       and (l.application_deadline is null
            or l.application_deadline >= (now() at time zone 'Europe/Istanbul')::date)
      left join public.companies c on c.id = l.company_id
     where not exists (select 1 from public.applications a
                        where a.listing_id = l.id and a.student_id = oa.ogrenci)
       and not exists (select 1 from public.eslesme_teslimleri t
                        where t.student_id = oa.ogrenci and t.kalem_turu = 'ilan' and t.kalem_id = l.id)
  ), firsat as (
    select f.*,
           f.departments_verified_at is not null as bolum_dogru,
           f.education_levels_verified_at is not null as seviye_dogru,
           (f.cities_verified_at is not null
             or (f.event_mode = 'online' and cardinality(f.cities) = 0)) as sehir_dogru
      from public.opportunities f
     where f.status = 'published'
       and f.opportunity_type in ('scholarship', 'kyk', 'student_support', 'international')
       and coalesce(f.published_at, f.created_at) > now() - p_pencere
       and (f.application_deadline is null or f.application_deadline >= now())
  ), burs as (
    select o.id as ogrenci, f.id, f.title, f.organization_name, f.slug,
           coalesce(f.published_at, f.created_at) as zaman,
           /* Her boyut: kısıtsız mı, öğrenciye uyuyor mu (yalnız doğrulanmışsa anlamlı). */
           (cardinality(f.eligible_departments) = 0
             or exists (select 1 from unnest(f.eligible_departments) b
                         where lower(trim(b)) = lower(trim(o.department)))) as bolum_uyar,
           (cardinality(f.education_levels) = 0
             or exists (select 1 from unnest(f.education_levels) s
                         where public.egitim_duzeyi_anahtari(s) = public.egitim_duzeyi_anahtari(o.education_level))) as seviye_uyar,
           (cardinality(f.cities) = 0
             or exists (select 1 from unnest(f.cities) s
                         where lower(trim(s)) = lower(trim(o.city)))) as sehir_uyar,
           f.bolum_dogru, f.seviye_dogru, f.sehir_dogru,
           coalesce(trim(o.department), '') <> '' as bolum_bilinir,
           coalesce(trim(o.education_level), '') <> '' as seviye_bilinir,
           coalesce(trim(o.city), '') <> '' as sehir_bilinir
      from ogrenci o
      cross join firsat f
     where not exists (select 1 from public.eslesme_teslimleri t
                        where t.student_id = o.id and t.kalem_turu = 'burs' and t.kalem_id = f.id)
  )
  select i.ogrenci, 'ilan', i.id, i.title,
         nullif(concat_ws(' · ', nullif(trim(i.sirket), ''), nullif(trim(i.city), '')), ''),
         public.ilan_bildirim_yolu(i.id, i.title), true, i.zaman
    from ilan i
  union all
  select b.ogrenci, 'burs', b.id, b.title, nullif(trim(b.organization_name), ''),
         '/firsatlar/' || b.slug,
         /* "Sana uygun" yalnız üç boyut da doğrulanmış ve uyuyorsa. */
         (b.bolum_dogru and b.seviye_dogru and b.sehir_dogru
           and b.bolum_uyar and b.seviye_uyar and b.sehir_uyar),
         b.zaman
    from burs b
   /* Doğrulanmış ve kısıtlı bir boyutta öğrencinin bilinen değeri uymuyorsa gönderme. */
   where not (b.bolum_dogru and b.bolum_bilinir and not b.bolum_uyar)
     and not (b.seviye_dogru and b.seviye_bilinir and not b.seviye_uyar)
     and not (b.sehir_dogru and b.sehir_bilinir and not b.sehir_uyar)
$$;

-- 6) GÜNLÜK HAZIRLIK ------------------------------------------------------------

/*
  Her öğrenci için bugünün koşusunu (varsa aday) yazar ve kalemleri deftere
  işler. Aynı gün ikinci çağrı yalnız bugün henüz koşusu OLMAYAN öğrenciye
  yazar: günde en çok bir e-posta. p_kuru: hiçbir şey yazmadan say.
*/
create or replace function public.eslesme_epostalarini_hazirla(p_kuru boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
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

  with sirali as (
    select a.*,
           row_number() over (partition by a.student_id, a.kalem_turu
                              order by a.uygun desc, a.zaman desc, a.baslik) as sira
      from _eslesme_aday a
  ), ozet as (
    select student_id,
           coalesce(jsonb_agg(jsonb_build_object('id', kalem_id, 'baslik', baslik, 'alt', alt_satir, 'yol', yol)
                              order by sira) filter (where kalem_turu = 'ilan' and sira <= 10), '[]'::jsonb) as ilanlar,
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

-- 7) GÖNDERİM KUYRUĞU -----------------------------------------------------------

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

create or replace function public.eslesme_eposta_isaretle(
  p_student uuid,
  p_gun date,
  p_basarili boolean,
  p_hata text default null
)
returns void language plpgsql security definer set search_path to pg_catalog, public
as $$
begin
  update public.eslesme_eposta_kosulari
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

-- 8) YETKİLER -------------------------------------------------------------------

revoke all on function public.egitim_duzeyi_anahtari(text) from public, anon;
grant execute on function public.egitim_duzeyi_anahtari(text) to authenticated, service_role;

revoke all on function public.eslesme_epostasi_durumu() from public, anon;
grant execute on function public.eslesme_epostasi_durumu() to authenticated;

revoke all on function public.eslesme_epostasi_ayarla(boolean, integer) from public, anon;
grant execute on function public.eslesme_epostasi_ayarla(boolean, integer) to authenticated;

revoke all on function public.eslesme_epostasi_kapat_servis(uuid) from public, anon, authenticated;
grant execute on function public.eslesme_epostasi_kapat_servis(uuid) to service_role;

revoke all on function public.eslesme_adaylari(interval) from public, anon, authenticated;
grant execute on function public.eslesme_adaylari(interval) to service_role;

revoke all on function public.eslesme_epostalarini_hazirla(boolean) from public, anon, authenticated;
grant execute on function public.eslesme_epostalarini_hazirla(boolean) to service_role;

revoke all on function public.eslesme_eposta_kuyruktan_al(integer, integer) from public, anon, authenticated;
grant execute on function public.eslesme_eposta_kuyruktan_al(integer, integer) to service_role;

revoke all on function public.eslesme_eposta_isaretle(uuid, date, boolean, text) from public, anon, authenticated;
grant execute on function public.eslesme_eposta_isaretle(uuid, date, boolean, text) to service_role;
