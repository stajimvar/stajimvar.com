/*
  CONTROL CENTER — SİSTEM MODÜLLERİ (6 Aralık 2026)

  Yalnız yöneticiye açık, SALT OKUMA uçları. Hiçbiri veri değiştirmiyor.

    arama_motoru_mu(kaynak)   ziyaret kaynağı arama motoru mu (tek tanım)
    yonetim_otomasyonlar()    zamanlanmış işlerin veritabanındaki son izi
    yonetim_seo(p_gun)        aramadan gelen ziyaret, giriş sayfaları,
                              arama motoru bildirimleri
    yonetim_guvenlik()        satır güvenliği kapalı tablolar, anonime açık
                              yetkili işlevler, yönetici sayısı, son işlemler
    yonetim_veritabani()      tablo boyutları ve son uygulanan göç

  OTOMASYON İZİ NEDEN VERİTABANINDAN
  GitHub Actions koşu durumuna panelden erişim yok (anahtar tarayıcıya
  konmaz). Her iş veritabanına bir iz bırakıyor (koşu satırı, kontrol
  damgası). "Son çalışma" o izden okunuyor. İzi olmayan iş listede yok,
  uydurma bir durum gösterilmiyor. Beklenen aralık iş takviminden
  (.github/workflows cron) ve gecikme eşiği aralığın 1,5 katı artı 1 saat.

  ARAMA MOTORU TANIMI
  Kontrol Merkezi Gmail uygulamasını (com.google.android.gm) ve
  accounts.google.com adresini de aramadan gelen sayıyordu. Tanım artık
  burada ve istemcide (src/lib/arama-motoru.mjs) aynı kuralla.

  GERİ ALMA
    drop function if exists public.yonetim_veritabani(), public.yonetim_guvenlik(),
      public.yonetim_seo(integer), public.yonetim_otomasyonlar(), public.arama_motoru_mu(text)
*/

create or replace function public.arama_motoru_mu(p_kaynak text)
returns boolean
language sql immutable
set search_path = public, pg_temp
as $$
  select case
    when p_kaynak is null then false
    when lower(p_kaynak) = 'com.google.android.googlequicksearchbox' then true
    when lower(p_kaynak) like 'com.%' then false
    when lower(p_kaynak) ~ '^(accounts|mail|gemini|docs|drive|play|support|myaccount|translate)\.' then false
    else lower(p_kaynak) ~ '(^|\.)(google|bing|yandex|duckduckgo|ecosia|baidu|startpage|qwant)\.[a-z.]+$'
      or lower(p_kaynak) ~ '(^|\.)search\.(yahoo|brave)\.[a-z.]+$'
  end;
$$;

grant execute on function public.arama_motoru_mu(text) to authenticated;

/* ---------------------------------------------------------- otomasyon */

create or replace function public.yonetim_otomasyonlar()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  with isler(kimlik, ad, aciklama, aralik_saat, son, kosu_24s, basarisiz_24s, islenen_24s) as (
    select 'kaynak_taramasi', 'Kaynak taraması', 'Şirket kariyer kaynaklarından ilan çekme (saatlik)', 1::numeric,
           (select max(started_at) from public.import_runs),
           (select count(*) from public.import_runs where started_at > now() - interval '24 hours'),
           (select count(*) from public.import_runs where started_at > now() - interval '24 hours' and status::text = 'failed'),
           (select coalesce(sum(created_count), 0) from public.import_runs where started_at > now() - interval '24 hours')
    union all
    select 'ilan_baglanti_kontrolu', 'İlan bağlantı kontrolü', 'Yayındaki ilanların başvuru bağlantısı (günlük)', 24,
           (select max(source_checked_at) from public.listings), null, null,
           (select count(*) from public.listings where source_checked_at > now() - interval '24 hours')
    union all
    select 'isveren_kariyer_kontrolu', 'İşveren kariyer kontrolü', 'Şirket kariyer sayfası ve staj programı (günlük)', 24,
           (select max(url_denendi_at) from public.employer_career_checks), null, null,
           (select count(*) from public.employer_career_checks where url_denendi_at > now() - interval '24 hours')
    union all
    select 'arama_motoru_bildirimi', 'Arama motoru bildirimi', 'Açılan ve kapanan ilan adreslerini Google ve IndexNow''a bildirme (günlük)', 24,
           (select max(guncellendi_at) from public.arama_motoru_bildirimleri), null,
           (select count(*) from public.arama_motoru_bildirimleri where son_hata is not null),
           (select count(*) from public.arama_motoru_bildirimleri where guncellendi_at > now() - interval '24 hours')
    union all
    select 'ilan_kontrol_yeniden_dene', 'İlan kontrolü yeniden deneme', 'Kontrolü tamamlanamayan şirket ilanları (15 dakikada bir)', 0.25,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene'),
           (select count(*) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene' and calisti_at > now() - interval '24 hours'),
           null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'ilan_kontrollerini_yeniden_dene' and calisti_at > now() - interval '24 hours')
    union all
    select 'ogrenci_ilan_bildirimleri', 'Öğrenci ilan bildirimleri', 'Öğrencilere uygun yeni ilan bildirimi (günlük)', 24,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'ogrenci_ilan_bildirimleri'), null, null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'ogrenci_ilan_bildirimleri' and calisti_at > now() - interval '24 hours')
    union all
    select 'gunluk_bildirimler', 'Günlük bildirimler', 'Uygulama içi günlük bildirimler (günlük)', 24,
           (select max(calisti_at) from public.zamanlanmis_is_kayitlari where is_adi = 'gunluk_bildirimler'), null, null,
           (select coalesce(sum(islenen), 0) from public.zamanlanmis_is_kayitlari where is_adi = 'gunluk_bildirimler' and calisti_at > now() - interval '24 hours')
    union all
    select 'eslesme_ozeti', 'Günlük eşleşme özeti', 'Öğrencilere eşleşen ilan e-postası (günlük)', 24,
           (select max(coalesce(sent_at, created_at)) from public.digest_runs), null,
           (select count(*) from public.digest_runs where last_error is not null and created_at > now() - interval '24 hours'),
           (select count(*) from public.digest_runs where sent_at > now() - interval '24 hours')
    union all
    select 'kampus_verisi', 'Kampüs verisi', 'Üniversite menüleri ve duyuruları (günde iki kez)', 12,
           greatest((select max(cekildi_at) from public.universite_duyurulari), (select max(cekildi_at) from public.kampus_menuleri)), null, null,
           (select count(*) from public.universite_duyurulari where cekildi_at > now() - interval '24 hours')
    union all
    select 'kesif_radari', 'Keşif radarı', 'Resmî kaynak doğrulamalı ilan sinyalleri (günlük)', 24,
           (select max(last_seen_at) from public.job_discovery_signals), null, null,
           (select count(*) from public.job_discovery_signals where last_seen_at > now() - interval '24 hours')
    union all
    select 'firsat_kaynak_kontrolu', 'Fırsat kaynak kontrolü', 'Burs ve fırsatların resmî kaynağı (3 günde bir)', 72,
           (select max(source_checked_at) from public.opportunities), null, null,
           (select count(*) from public.opportunities where source_checked_at > now() - interval '24 hours')
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'kimlik', kimlik, 'ad', ad, 'aciklama', aciklama, 'aralikSaat', aralik_saat,
           'son', son, 'kosu24s', kosu_24s, 'basarisiz24s', basarisiz_24s, 'islenen24s', islenen_24s,
           'durum', case
             when son is null then 'iz_yok'
             when now() - son > make_interval(secs => (aralik_saat * 1.5 + 1) * 3600) then 'gecikmis'
             else 'zamaninda'
           end
         ) order by kimlik), '[]'::jsonb)
    into sonuc
  from isler;
  return sonuc;
end;
$$;

/* ---------------------------------------------------------------- seo */

create or replace function public.yonetim_seo(p_gun integer default 30)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  gun integer := least(greatest(coalesce(p_gun, 30), 1), 90);
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  with olay as (
    select * from public.site_olaylari where olustu_at > now() - make_interval(days => gun)
  ),
  oturum as (
    select o.oturum, min(o.olustu_at) as basladi, max(o.kaynak) as kaynak,
           (array_agg(o.yol order by o.olustu_at) filter (where o.tur in ('girdi', 'sayfa')))[1] as giris
    from olay o group by o.oturum
  ),
  organik as (select * from oturum where public.arama_motoru_mu(kaynak))
  select jsonb_build_object(
    'gun', gun,
    'toplamOturum', (select count(*) from oturum),
    'organikOturum', (select count(*) from organik),
    'gunluk', coalesce((
      select jsonb_agg(jsonb_build_object('tarih', g::date, 'organik', coalesce(x.o, 0), 'toplam', coalesce(x.t, 0)) order by g)
      from generate_series((now() at time zone 'Europe/Istanbul')::date - (gun - 1), (now() at time zone 'Europe/Istanbul')::date, interval '1 day') g
      left join (
        select (basladi at time zone 'Europe/Istanbul')::date as d,
               count(*) filter (where public.arama_motoru_mu(kaynak)) as o, count(*) as t
        from oturum group by 1
      ) x on x.d = g::date
    ), '[]'::jsonb),
    'motorlar', coalesce((
      select jsonb_agg(jsonb_build_object('ad', kaynak, 'adet', n) order by n desc)
      from (select kaynak, count(*) as n from organik group by 1) m
    ), '[]'::jsonb),
    'girisSayfalari', coalesce((
      select jsonb_agg(jsonb_build_object('ad', giris, 'adet', n) order by n desc)
      from (select giris, count(*) as n from organik where giris is not null group by 1 order by 2 desc limit 15) s
    ), '[]'::jsonb),
    'rehber', jsonb_build_object(
      'bakis', (select count(*) from olay where tur in ('girdi', 'sayfa') and yol like '/rehber%'),
      'organikGiris', (select count(*) from organik where giris like '/rehber%')
    ),
    'bildirim', jsonb_build_object(
      'acik', (select count(*) from public.arama_motoru_bildirimleri where durum = 'acik'),
      'kapali', (select count(*) from public.arama_motoru_bildirimleri where durum = 'kapali'),
      'hatali', (select count(*) from public.arama_motoru_bildirimleri where son_hata is not null),
      'son', (select max(guncellendi_at) from public.arama_motoru_bildirimleri)
    )
  ) into sonuc;
  return sonuc;
end;
$$;

/* ----------------------------------------------------------- güvenlik */

create or replace function public.yonetim_guvenlik()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'tabloSayisi', (
      select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
    ),
    'rlsKapali', coalesce((
      select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
    ), '[]'::jsonb),
    'politikasizRls', coalesce((
      select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
        and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
    ), '[]'::jsonb),
    'anonimYetkili', coalesce((
      select jsonb_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')
    ), '[]'::jsonb),
    'yoneticiSayisi', (select count(*) from public.profiles where role::text = 'admin'),
    'sonIslemler', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tarih', k.created_at, 'islem', k.islem, 'hedefTur', k.hedef_tur, 'not', k.notu,
        'yonetici', coalesce(p.full_name, 'yönetici')
      ) order by k.created_at desc)
      from (select * from public.yonetim_islem_kayitlari order by created_at desc limit 30) k
      left join public.profiles p on p.id = k.yonetici_id
    ), '[]'::jsonb)
  ) into sonuc;
  return sonuc;
end;
$$;

/* --------------------------------------------------------- veritabanı */

create or replace function public.yonetim_veritabani()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  son_goc text;
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;

  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select max(version)::text from supabase_migrations.schema_migrations' into son_goc;
  end if;

  select jsonb_build_object(
    'toplamBoyut', pg_database_size(current_database()),
    'sonGoc', son_goc,
    'tablolar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'ad', c.relname,
        'satir', coalesce(s.n_live_tup, greatest(c.reltuples, 0)::bigint),
        'boyut', pg_total_relation_size(c.oid),
        'rls', c.relrowsecurity
      ) order by pg_total_relation_size(c.oid) desc)
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      left join pg_stat_user_tables s on s.relid = c.oid
      where n.nspname = 'public' and c.relkind = 'r'
    ), '[]'::jsonb)
  ) into sonuc;
  return sonuc;
end;
$$;

revoke all on function public.yonetim_otomasyonlar() from public, anon;
revoke all on function public.yonetim_seo(integer) from public, anon;
revoke all on function public.yonetim_guvenlik() from public, anon;
revoke all on function public.yonetim_veritabani() from public, anon;
grant execute on function public.yonetim_otomasyonlar() to authenticated;
grant execute on function public.yonetim_seo(integer) to authenticated;
grant execute on function public.yonetim_guvenlik() to authenticated;
grant execute on function public.yonetim_veritabani() to authenticated;

/* Huni (20270210010000) içeride yönetici kapısından geçiyordu ama anonime de açıktı. */
revoke all on function public.yonetim_huni(integer) from public, anon;
grant execute on function public.yonetim_huni(integer) to authenticated;
