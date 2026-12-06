/*
  KAYNAK SAĞLIĞI MERKEZİ (6 Aralık 2026, yönetim paneli 2. aşama)

  Denetim bulgusu: saatlik taramada 177 kaynağın 51'i hatalıyken koşu
  yeşil görünüyordu, alarm yoktu, hata türleri ayrılmıyordu, kaynak
  panelden duraklatılamıyordu (sources.is_enabled her koşuda
  sources.json'dan yeniden yazılıyor).

  TEK KAYNAK: durum makinesi, hata sınıfı ve bekleme süresi YALNIZ burada.
  Otomasyon (kaynak_tarama_plani), panel (yonetim_kaynak_sagligi) ve
  uyarı üretimi (kaynak_uyarilarini_uret) aynı kaynak_saglik_tablosu()
  işlevini okuyor.

  HATA SINIFI (import_runs.error_text'ten)
    oran_siniri    429 ya da WorkdayKesici          geçici
    erisim_engeli  403                              geçici
    sunucu_hatasi  5xx                              geçici
    zaman_asimi    timeout                          geçici
    dns            ad çözümleme                     geçici
    baglanti       bağlantı/SSL                     geçici
    sifir_sonuc    ANOMALY_ZERO_RESULT              geçici
    bulunamadi     404                              KALICI
    kaldirildi     410                              KALICI
    ayristirma     JSON/ayrıştırma/bilinmeyen tip   KALICI
    diger          tanınmayan                       geçici

  DURUM (öncelik sırasıyla)
    duraklatildi   yönetici duraklattı ya da yapılandırmada kapalı
    yetersiz_veri  toplam 3 taramadan az
    hatali         üst üste 6+ başarısız ve son hata KALICI
    erisilemiyor   üst üste 6+ başarısız ve son hata geçici
    uyarili        1-5 ardışık hata, son 7 gün başarı %90 altı ya da son tarama kısmi
    saglikli       diğer
  "Başarısız" yalnız status='failed'. 'partial' (tarandı ama sağlıksız)
  başarılı sayılıyor, uyarı üretiyor.

  BEKLEME (otomatik yeniden deneme, kaynak kapatılmıyor)
    ardışık 0-2           her saatlik koşu
    geçici, 3-11          3 saatte bir
    geçici, 12+           12 saatte bir
    kalıcı, 3-23          6 saatte bir
    kalıcı, 24+           24 saatte bir
  Kaynak HİÇBİR ZAMAN otomatik duraklatılmıyor. Duraklatma yalnız
  yönetici işlemiyle ve işlem kaydıyla.

  İLANLARA ETKİ YOK: kaynak hatası ilan kapatmıyor (discover.py yalnız
  sağlıklı taramada kayıp sayıyor, bağlantı kontrolü 403/429/5xx/zaman
  aşımında kapatmıyor). Bu göç ilan tablosuna yazmıyor.

  BİLDİRİM: hatali/erisilemiyor + yayında ilanı olan + duraklatılmamış
  kaynak için yöneticilere bir zil bildirimi, hata SERİSİ başına bir kez
  (anahtar = serinin ilk başarısız koşusu). Tür e-posta kuyruğunda değil.

  GERİ ALMA
    drop function'lar, drop table public.yonetim_islem_kayitlari,
    alter table public.sources drop column yonetici_duraklatti_at, ...
*/

/* ------------------------------------------------- sources: yönetici alanları */

alter table public.sources
  add column if not exists yonetici_duraklatti_at timestamptz,
  add column if not exists duraklatma_notu text,
  add column if not exists duraklatan uuid references auth.users(id) on delete set null,
  add column if not exists manuel_tarama_istendi_at timestamptz,
  add column if not exists manuel_tarama_isteyen uuid references auth.users(id) on delete set null;

/* --------------------------------------------------------- işlem kaydı */

create table if not exists public.yonetim_islem_kayitlari (
  id          uuid primary key default gen_random_uuid(),
  yonetici_id uuid default auth.uid() references auth.users(id) on delete set null,
  islem       text not null,
  hedef_tur   text not null,
  hedef_id    uuid,
  notu        text,
  ayrinti     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  constraint yonetim_islem_kayitlari_not check (notu is null or char_length(notu) <= 500)
);

create index if not exists yonetim_islem_kayitlari_hedef on public.yonetim_islem_kayitlari (hedef_tur, hedef_id, created_at desc);

alter table public.yonetim_islem_kayitlari enable row level security;

drop policy if exists "yonetici islem kayitlarini okur" on public.yonetim_islem_kayitlari;
create policy "yonetici islem kayitlarini okur"
  on public.yonetim_islem_kayitlari for select to authenticated
  using (public.is_admin());

/* Yazma yalnız aşağıdaki SECURITY DEFINER işlevlerden. */
revoke all on public.yonetim_islem_kayitlari from anon, authenticated;
grant select on public.yonetim_islem_kayitlari to authenticated;

/* ------------------------------------------------------- hata sınıfı */

create or replace function public.kaynak_hata_sinifi(p_hata text)
returns text
language sql immutable
set search_path = pg_catalog
as $$
  select case
    when p_hata is null or btrim(p_hata) = '' then null
    when p_hata ~* 'WorkdayKesici|\m429\M|too many requests' then 'oran_siniri'
    when p_hata ~* '\m403\M|forbidden' then 'erisim_engeli'
    when p_hata ~* '\m410\M|client error: gone' then 'kaldirildi'
    when p_hata ~* '\m404\M|not found' then 'bulunamadi'
    when p_hata ~* '\m5[0-9][0-9]\M server error' then 'sunucu_hatasi'
    when p_hata ~* 'timeout|timed out' then 'zaman_asimi'
    when p_hata ~* 'nameresolution|getaddrinfo|name or service not known|nodename nor servname' then 'dns'
    when p_hata ~* 'connectionerror|sslerror|connection (reset|refused|aborted)' then 'baglanti'
    when p_hata ~* 'ANOMALY_ZERO_RESULT' then 'sifir_sonuc'
    when p_hata ~* 'jsondecodeerror|valueerror|keyerror|typeerror|attributeerror|indexerror|bilinmeyen kaynak tipi' then 'ayristirma'
    else 'diger'
  end;
$$;

create or replace function public.kaynak_hatasi_kalici_mi(p_sinif text)
returns boolean
language sql immutable
set search_path = pg_catalog
as $$
  select coalesce(p_sinif in ('bulunamadi', 'kaldirildi', 'ayristirma'), false);
$$;

/* Saat cinsinden bekleme, 0 = her koşuda dene. */
create or replace function public.kaynak_bekleme_saati(p_ardisik integer, p_sinif text)
returns integer
language sql immutable
set search_path = pg_catalog, public
as $$
  select case
    when coalesce(p_ardisik, 0) < 3 then 0
    when public.kaynak_hatasi_kalici_mi(p_sinif) then case when p_ardisik >= 24 then 24 else 6 end
    else case when p_ardisik >= 12 then 12 else 3 end
  end;
$$;

/* ------------------------------------------------ sağlık tablosu (iç) */

create or replace function public.kaynak_saglik_tablosu()
returns table (
  kaynak_id uuid, slug text, ad text, adapter text, etkin boolean,
  duraklatildi_at timestamptz, duraklatma_notu text, manuel_istendi_at timestamptz,
  toplam integer, basarili integer, basarisiz integer,
  kosu_24s integer, basarili_24s integer, kosu_7g integer, basarili_7g integer,
  ardisik integer, ilk_hata_kosu uuid,
  son_kosu_at timestamptz, son_durum text, son_basari_at timestamptz, son_hata_at timestamptz,
  son_hata text, son_hata_sinifi text, ortalama_sure_sn numeric,
  yeni_ilan bigint, yayinda_ilan bigint, kapanan_ilan bigint,
  sonraki_deneme_at timestamptz, durum text, durum_nedeni text
)
language sql stable security definer
set search_path = public, pg_temp
as $$
  with ozet as (
    select r.source_id,
      count(*)::int toplam,
      count(*) filter (where r.status <> 'failed')::int basarili,
      count(*) filter (where r.status = 'failed')::int basarisiz,
      count(*) filter (where r.started_at > now() - interval '24 hours')::int kosu_24s,
      count(*) filter (where r.started_at > now() - interval '24 hours' and r.status <> 'failed')::int basarili_24s,
      count(*) filter (where r.started_at > now() - interval '7 days')::int kosu_7g,
      count(*) filter (where r.started_at > now() - interval '7 days' and r.status <> 'failed')::int basarili_7g,
      max(r.started_at) son_kosu_at,
      max(r.started_at) filter (where r.status <> 'failed') son_basari_at,
      max(r.started_at) filter (where r.status = 'failed') son_hata_at,
      round(avg(extract(epoch from r.finished_at - r.started_at))
            filter (where r.started_at > now() - interval '7 days' and r.finished_at is not null)::numeric, 1) ortalama_sure_sn,
      coalesce(sum(r.created_count), 0)::bigint yeni_ilan
    from public.import_runs r
    group by r.source_id
  ),
  son as (
    select distinct on (r.source_id) r.source_id, r.status::text son_durum
    from public.import_runs r order by r.source_id, r.started_at desc
  ),
  son_hata as (
    select distinct on (r.source_id) r.source_id, r.error_text
    from public.import_runs r where r.status = 'failed' order by r.source_id, r.started_at desc
  ),
  seri as (
    select o.source_id, count(r.id)::int ardisik,
           (array_agg(r.id order by r.started_at asc))[1] ilk_hata_kosu
    from ozet o
    join public.import_runs r
      on r.source_id = o.source_id and r.status = 'failed'
     and r.started_at > coalesce(o.son_basari_at, '-infinity'::timestamptz)
    group by o.source_id
  ),
  ilan as (
    select l.source_id,
           count(*) filter (where l.status = 'published') yayinda,
           count(*) filter (where l.status = 'closed') kapali
    from public.listings l where l.source_id is not null group by l.source_id
  ),
  birlesik as (
    select s.id kaynak_id, s.slug, s.name ad, s.adapter::text adapter, s.is_enabled etkin,
           s.yonetici_duraklatti_at duraklatildi_at, s.duraklatma_notu, s.manuel_tarama_istendi_at manuel_istendi_at,
           coalesce(o.toplam, 0) toplam, coalesce(o.basarili, 0) basarili, coalesce(o.basarisiz, 0) basarisiz,
           coalesce(o.kosu_24s, 0) kosu_24s, coalesce(o.basarili_24s, 0) basarili_24s,
           coalesce(o.kosu_7g, 0) kosu_7g, coalesce(o.basarili_7g, 0) basarili_7g,
           coalesce(se.ardisik, 0) ardisik, se.ilk_hata_kosu,
           o.son_kosu_at, sn.son_durum, o.son_basari_at, o.son_hata_at,
           left(h.error_text, 500) son_hata, public.kaynak_hata_sinifi(h.error_text) son_hata_sinifi,
           o.ortalama_sure_sn, coalesce(o.yeni_ilan, 0) yeni_ilan,
           coalesce(i.yayinda, 0) yayinda_ilan, coalesce(i.kapali, 0) kapanan_ilan
    from public.sources s
    left join ozet o on o.source_id = s.id
    left join son sn on sn.source_id = s.id
    left join son_hata h on h.source_id = s.id
    left join seri se on se.source_id = s.id
    left join ilan i on i.source_id = s.id
  )
  select b.kaynak_id, b.slug, b.ad, b.adapter, b.etkin, b.duraklatildi_at, b.duraklatma_notu, b.manuel_istendi_at,
         b.toplam, b.basarili, b.basarisiz, b.kosu_24s, b.basarili_24s, b.kosu_7g, b.basarili_7g,
         b.ardisik, b.ilk_hata_kosu, b.son_kosu_at, b.son_durum, b.son_basari_at, b.son_hata_at,
         b.son_hata, b.son_hata_sinifi, b.ortalama_sure_sn, b.yeni_ilan, b.yayinda_ilan, b.kapanan_ilan,
         case when b.ardisik >= 3 and b.son_kosu_at is not null
              then b.son_kosu_at + make_interval(hours => public.kaynak_bekleme_saati(b.ardisik, b.son_hata_sinifi)) end,
         d.durum, d.neden
  from birlesik b
  cross join lateral (
    select case
      when b.duraklatildi_at is not null then 'duraklatildi'
      when not b.etkin then 'duraklatildi'
      when b.toplam < 3 then 'yetersiz_veri'
      when b.ardisik >= 6 and public.kaynak_hatasi_kalici_mi(b.son_hata_sinifi) then 'hatali'
      when b.ardisik >= 6 then 'erisilemiyor'
      when b.ardisik >= 1
        or (b.kosu_7g > 0 and b.basarili_7g::numeric / b.kosu_7g < 0.9)
        or b.son_durum = 'partial' then 'uyarili'
      else 'saglikli'
    end durum,
    case
      when b.duraklatildi_at is not null then 'Yönetici duraklattı'
      when not b.etkin then 'Yapılandırmada kapalı'
      when b.toplam < 3 then 'Henüz 3 tarama yok'
      when b.ardisik >= 6 then b.ardisik || ' ardışık başarısız tarama (' || coalesce(b.son_hata_sinifi, 'diger') || ')'
      when b.ardisik >= 1 then b.ardisik || ' ardışık başarısız tarama'
      when b.son_durum = 'partial' then 'Son tarama kısmi'
      when b.kosu_7g > 0 and b.basarili_7g::numeric / b.kosu_7g < 0.9 then 'Son 7 gün başarı %90 altında'
      else null
    end neden
  ) d;
$$;

revoke all on function public.kaynak_saglik_tablosu() from public, anon, authenticated;

/* -------------------------------------------- otomasyon: tarama planı */

create or replace function public.kaynak_tarama_plani()
returns table (kaynak_id uuid, slug text, duraklatildi boolean, manuel_istendi boolean,
               ardisik integer, sonraki_deneme_at timestamptz)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select t.kaynak_id, t.slug, t.duraklatildi_at is not null, t.manuel_istendi_at is not null,
         t.ardisik, t.sonraki_deneme_at
  from public.kaynak_saglik_tablosu() t;
$$;

revoke all on function public.kaynak_tarama_plani() from public, anon, authenticated;
grant execute on function public.kaynak_tarama_plani() to service_role;

/* --------------------------------------------- otomasyon: uyarı üret */

create or replace function public.kaynak_uyarilarini_uret()
returns integer
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select * from public.kaynak_saglik_tablosu()
    where durum in ('hatali', 'erisilemiyor') and yayinda_ilan > 0
      and duraklatildi_at is null and ilk_hata_kosu is not null
  loop
    perform public.yoneticilere_bildir(
      'yonetici_kaynak_sorunu',
      'Kaynak sorunu: ' || r.ad,
      r.ardisik || ' ardışık başarısız tarama (' || coalesce(r.son_hata_sinifi, 'diger') || '). '
        || r.yayinda_ilan || ' yayında ilan bu kaynağa bağlı, ilanlar otomatik kapatılmıyor.',
      '/yonetim/tarama/' || r.kaynak_id::text,
      'kaynak-sagligi:' || r.kaynak_id::text || ':' || r.ilk_hata_kosu::text
    );
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke all on function public.kaynak_uyarilarini_uret() from public, anon, authenticated;
grant execute on function public.kaynak_uyarilarini_uret() to service_role;

/* ------------------------------------------------------ yönetici: okuma */

create or replace function public.yonetim_kaynak_sagligi()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'yonetim_kaynak_sagligi yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(t) order by t.ad) from public.kaynak_saglik_tablosu() t), '[]'::jsonb);
end;
$$;

create or replace function public.yonetim_kaynak_detayi(p_kaynak uuid, p_gun integer default 7)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  gun integer := least(greatest(coalesce(p_gun, 7), 1), 90);
begin
  if not public.is_admin() then
    raise exception 'yonetim_kaynak_detayi yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'kaynak', (select to_jsonb(t) from public.kaynak_saglik_tablosu() t where t.kaynak_id = p_kaynak),
    'kosular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'baslangic', r.started_at, 'bitis', r.finished_at, 'durum', r.status::text,
        'sure_sn', round(extract(epoch from r.finished_at - r.started_at)::numeric, 1),
        'bulunan', r.fetched_count, 'yeni', r.created_count, 'guncel', r.updated_count,
        'hata', left(r.error_text, 500), 'sinif', public.kaynak_hata_sinifi(r.error_text)
      ) order by r.started_at desc)
      from (select * from public.import_runs
            where source_id = p_kaynak and started_at > now() - make_interval(days => gun)
            order by started_at desc limit 500) r
    ), '[]'::jsonb),
    'islemler', coalesce((
      select jsonb_agg(jsonb_build_object('islem', k.islem, 'not', k.notu, 'tarih', k.created_at) order by k.created_at desc)
      from public.yonetim_islem_kayitlari k where k.hedef_tur = 'kaynak' and k.hedef_id = p_kaynak
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.yonetim_kaynak_hatalari(p_gun integer default 7, p_sinif text default null)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  gun integer := least(greatest(coalesce(p_gun, 7), 1), 90);
begin
  if not public.is_admin() then
    raise exception 'yonetim_kaynak_hatalari yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(x order by x->>'tarih' desc)
    from (
      select jsonb_build_object(
        'kaynakId', s.id, 'kaynak', s.name, 'tarih', r.started_at,
        'sinif', public.kaynak_hata_sinifi(r.error_text), 'hata', left(r.error_text, 300)
      ) x
      from public.import_runs r join public.sources s on s.id = r.source_id
      where r.status = 'failed' and r.started_at > now() - make_interval(days => gun)
        and (p_sinif is null or public.kaynak_hata_sinifi(r.error_text) = p_sinif)
      order by r.started_at desc
      limit 1000
    ) t
  ), '[]'::jsonb);
end;
$$;

/* ----------------------------------------------------- yönetici: işlem */

create or replace function public.yonetim_kaynak_islemi(p_kaynak uuid, p_islem text, p_not text default null)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  s public.sources%rowtype;
  temiz text := nullif(btrim(coalesce(p_not, '')), '');
begin
  if not public.is_admin() then
    raise exception 'yonetim_kaynak_islemi yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  if p_islem not in ('duraklat', 'devam', 'tarama_iste', 'istegi_iptal') then
    raise exception 'Geçersiz işlem' using errcode = '22023';
  end if;
  select * into s from public.sources where id = p_kaynak for update;
  if not found then
    raise exception 'Kaynak bulunamadı' using errcode = 'P0002';
  end if;

  if p_islem = 'duraklat' then
    if s.yonetici_duraklatti_at is not null then
      raise exception 'Kaynak zaten duraklatılmış' using errcode = '22023';
    end if;
    if temiz is null or char_length(temiz) < 3 then
      raise exception 'Duraklatma için kısa bir gerekçe yazın' using errcode = '22023';
    end if;
    update public.sources
       set yonetici_duraklatti_at = now(), duraklatma_notu = left(temiz, 500), duraklatan = auth.uid(),
           manuel_tarama_istendi_at = null, manuel_tarama_isteyen = null
     where id = p_kaynak;
  elsif p_islem = 'devam' then
    if s.yonetici_duraklatti_at is null then
      raise exception 'Kaynak duraklatılmış değil' using errcode = '22023';
    end if;
    update public.sources
       set yonetici_duraklatti_at = null, duraklatma_notu = null, duraklatan = null
     where id = p_kaynak;
  elsif p_islem = 'tarama_iste' then
    if s.yonetici_duraklatti_at is not null then
      raise exception 'Duraklatılmış kaynak için önce devam ettirin' using errcode = '22023';
    end if;
    update public.sources
       set manuel_tarama_istendi_at = now(), manuel_tarama_isteyen = auth.uid()
     where id = p_kaynak;
  else
    update public.sources
       set manuel_tarama_istendi_at = null, manuel_tarama_isteyen = null
     where id = p_kaynak;
  end if;

  insert into public.yonetim_islem_kayitlari (yonetici_id, islem, hedef_tur, hedef_id, notu, ayrinti)
  values (auth.uid(), 'kaynak_' || p_islem, 'kaynak', p_kaynak, left(temiz, 500),
          jsonb_build_object('slug', s.slug));
end;
$$;

revoke all on function public.yonetim_kaynak_sagligi() from public, anon;
revoke all on function public.yonetim_kaynak_detayi(uuid, integer) from public, anon;
revoke all on function public.yonetim_kaynak_hatalari(integer, text) from public, anon;
revoke all on function public.yonetim_kaynak_islemi(uuid, text, text) from public, anon;
grant execute on function public.yonetim_kaynak_sagligi() to authenticated;
grant execute on function public.yonetim_kaynak_detayi(uuid, integer) to authenticated;
grant execute on function public.yonetim_kaynak_hatalari(integer, text) to authenticated;
grant execute on function public.yonetim_kaynak_islemi(uuid, text, text) to authenticated;
