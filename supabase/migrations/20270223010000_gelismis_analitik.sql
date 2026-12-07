/*
  GELİŞMİŞ ANALİTİK (7 Aralık 2026)

  Yönetim paneli Analitik ekranının yeni ucu: yonetim_analitik(p_donem).
  Kaynak gruplarına göre ziyaret ve başvuru performansı, ziyaret → ilan
  görüntüleme → başvuru tıklaması → resmî sayfaya yönlendirme hunisi,
  en çok görüntülenen 10 ilan, şehir analizi, günlük/saatlik eğilim ve
  önceki dönemle karşılaştırma. Hepsi site_olaylari ve applications
  tablolarından, örnek ya da tahmini değer yok.

  YENİ TABLO YOK, MEVCUT VERİ DEĞİŞMİYOR
    Olay toplama (functions/api/olay.ts → site_olayi_yaz) olduğu gibi.
    Botlar ve /yonetim yolları zaten yazılmıyor. Bu uç ek olarak
    YÖNETİCİ HESAPLARININ oturumlarını da saymıyor (yöneticinin siteyi
    gezmesi ziyaretçi trafiği değil).

  TANIMLAR (ekranda da yazıyor)
    Ziyaret       tekil oturum (sekme ömrü kadar yaşayan rastgele kimlik)
    Görüntüleme   girdi + sayfa olaylarının SAYISI (olay, kişi değil)
    Başvuru tıklaması  "Başvur" düğmesine basma: dis_basvuru (resmî sayfaya
                  yönlendirme) + basvuru_basladi (site içi başvuru formu)
    Yönlendirme   dis_basvuru: ziyaretçi şirketin resmî başvuru sayfasına
                  gönderildi. BAŞVURU TAMAMLANDI DEMEK DEĞİL.
    Site içi başvuru  applications tablosundaki gerçek gönderilmiş başvuru

  ÖLÇÜM SINIRLARI
    Olaylar 90 gün saklanıyor. Önceki dönem ölçüm başlangıcından önceye
    düşüyorsa karşılaştırma YOK (null), sıfır gösterilmiyor. Başvuru
    tıklaması olayları ölçüm başladıktan sonra karşılaştırılıyor.

  KVKK
    IP saklanmıyor (olay ucu). Şehir dağılımında 3'ten az ziyareti olan
    şehirler "Diğer şehirler" altında toplanıyor, kişi düzeyinde satır yok.

  AYRICA
    yonetim_trafik hunisinin son adımı hiç yazılmayan 'basvuru' türünü
    sayıyordu ve hep 0 gösteriyordu. Artık dis_basvuru ve basvuru_basladi
    olaylarını da sayıyor. Başka bir şey değişmedi.

  GERİ ALMA
    drop function if exists public.yonetim_analitik(text)
    drop function if exists public.analitik_pencere(timestamptz, timestamptz)
    drop function if exists public.analitik_kaynak_grubu(text)
    yonetim_trafik için 20261030010000 tanımı yeniden uygulanır
*/

/* ------------------------------------------------------- kaynak grubu */

create or replace function public.analitik_kaynak_grubu(p_kaynak text)
returns text
language sql immutable
set search_path = public, pg_temp
as $$
  select case
    when p_kaynak is null or btrim(p_kaynak) = '' or lower(p_kaynak) = 'doğrudan' then 'dogrudan'
    /* Google ile giriş dönüşü ziyaretçinin kendi oturumu, yeni bir kaynak değil. */
    when lower(p_kaynak) in ('accounts.google.com', 'appleid.apple.com') then 'dogrudan'
    when lower(p_kaynak) ~ '(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$' then 'chatgpt'
    when lower(p_kaynak) = 'com.google.android.googlequicksearchbox'
      or (lower(p_kaynak) ~ '(^|\.)google\.[a-z.]+$'
          and lower(p_kaynak) !~ '^(mail|gemini|docs|drive|play|support|myaccount|translate|accounts)\.'
          and lower(p_kaynak) !~ '^com\.') then 'google'
    when lower(p_kaynak) ~ '(^|\.)instagram\.com$' or lower(p_kaynak) = 'com.instagram.android' then 'instagram'
    when lower(p_kaynak) ~ '(^|\.)(linkedin\.com|lnkd\.in)$' or lower(p_kaynak) = 'com.linkedin.android' then 'linkedin'
    when lower(p_kaynak) ~ '^(mail\.|outlook\.|webmail\.)' or lower(p_kaynak) in ('com.google.android.gm', 'com.microsoft.office.outlook') then 'eposta'
    when public.arama_motoru_mu(p_kaynak) then 'arama_diger'
    when lower(p_kaynak) ~ '(gemini\.google\.com|perplexity\.ai|claude\.ai|copilot|m365copilot|deepseek|poe\.com)' then 'yapay_zeka_diger'
    when lower(p_kaynak) ~ '(facebook\.com|fb\.com|t\.co|x\.com|twitter\.com|tiktok\.com|youtube\.com|whatsapp|telegram|reddit\.com|eksisozluk)' then 'sosyal_diger'
    else 'diger'
  end
$$;

/* --------------------------------------------- bir zaman penceresinin özeti */

/*
  [p_bas, p_son) aralığının temel ölçüleri. İç kullanım (yonetim_analitik
  çağırıyor), dışarıya kapalı.
*/
create or replace function public.analitik_pencere(p_bas timestamptz, p_son timestamptz)
returns jsonb
language sql stable security definer
set search_path = public, pg_temp
as $$
  with yonetici_oturum as (
    select distinct o.oturum from public.site_olaylari o
    join public.profiles p on p.id = o.kullanici_id and p.role = 'admin'
    where o.olustu_at >= p_bas and o.olustu_at < p_son
  ),
  ev as (
    select o.* from public.site_olaylari o
    where o.olustu_at >= p_bas and o.olustu_at < p_son
      and not exists (select 1 from yonetici_oturum y where y.oturum = o.oturum)
  ),
  oturum as (
    select oturum,
      min(olustu_at) ilk, max(olustu_at) son, count(*) olay,
      count(*) filter (where tur in ('girdi', 'sayfa')) bakis,
      bool_or(tur in ('girdi', 'sayfa') and yol like '/ilan/%') ilan,
      bool_or(tur in ('dis_basvuru', 'basvuru_basladi')) tik,
      bool_or(tur = 'dis_basvuru') dis
    from ev group by oturum
    having count(*) filter (where tur in ('girdi', 'sayfa')) > 0
  )
  select jsonb_build_object(
    'ziyaret', (select count(*) from oturum),
    'sayfaGoruntuleme', (select count(*) from ev where tur in ('girdi', 'sayfa')),
    'ilanGoruntuleme', (select count(*) from ev where tur in ('girdi', 'sayfa') and yol like '/ilan/%'),
    'ilanGorenZiyaret', (select count(*) from oturum where ilan),
    'basvuruTiklamasi', (select count(*) from ev where tur in ('dis_basvuru', 'basvuru_basladi')),
    'tiklayanZiyaret', (select count(*) from oturum where tik),
    'yonlendirme', (select count(*) from ev where tur = 'dis_basvuru'),
    'yonlendirilenZiyaret', (select count(*) from oturum where dis),
    'siteIciBaslatan', (select count(distinct oturum) from ev where tur = 'basvuru_basladi'),
    'siteIciBasvuru', (select count(*) from public.applications a where a.applied_at >= p_bas and a.applied_at < p_son),
    'ortalamaOturumSn', (select coalesce(round(avg(extract(epoch from son - ilk))), 0) from oturum where olay > 1),
    'hemenCikma', (select case when count(*) = 0 then null else round(count(*) filter (where bakis <= 1)::numeric / count(*), 4) end from oturum),
    'sayfaBasina', (select case when count(*) = 0 then null else round(sum(bakis)::numeric / count(*), 2) end from oturum)
  )
$$;
revoke all on function public.analitik_pencere(timestamptz, timestamptz) from public, anon, authenticated;

/* ----------------------------------------------------------- ana uç */

create or replace function public.yonetim_analitik(p_donem text default 'yedi')
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  simdi timestamptz := now();
  bugun timestamptz := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  gun integer := case p_donem when 'bugun' then 1 when 'otuz' then 30 when 'doksan' then 90 else 7 end;
  bas timestamptz;
  onc_bas timestamptz;
  olcum_bas timestamptz;
  tik_bas timestamptz;
  karsilastir boolean;
  sonuc jsonb;
begin
  if not public.is_admin() then
    raise exception 'yonetim_analitik yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;

  bas := bugun - make_interval(days => gun - 1);
  /* Önceki dönem aynı uzunlukta: bugün için dünün aynı saatine kadar. */
  onc_bas := bas - (simdi - bas);
  select min(olustu_at) into olcum_bas from public.site_olaylari;
  select min(olustu_at) into tik_bas from public.site_olaylari where tur in ('dis_basvuru', 'basvuru_basladi');
  karsilastir := olcum_bas is not null and onc_bas >= olcum_bas;

  with yonetici_oturum as (
    select distinct o.oturum from public.site_olaylari o
    join public.profiles p on p.id = o.kullanici_id and p.role = 'admin'
    where o.olustu_at >= bas
  ),
  ev as (
    select o.*, split_part(o.yol, '?', 1) as temiz_yol from public.site_olaylari o
    where o.olustu_at >= bas
      and not exists (select 1 from yonetici_oturum y where y.oturum = o.oturum)
  ),
  oturum as (
    select oturum,
      coalesce((array_agg(kaynak order by olustu_at) filter (where tur = 'girdi'))[1],
               (array_agg(kaynak order by olustu_at))[1]) as kaynak,
      (array_agg(sehir order by olustu_at) filter (where sehir is not null))[1] as sehir,
      (array_agg(ulke order by olustu_at) filter (where ulke is not null))[1] as ulke,
      bool_or(tur in ('girdi', 'sayfa') and yol like '/ilan/%') ilan,
      bool_or(tur in ('dis_basvuru', 'basvuru_basladi')) tik,
      bool_or(tur = 'dis_basvuru') dis
    from ev group by oturum
    having count(*) filter (where tur in ('girdi', 'sayfa')) > 0
  ),
  kaynak_satir as (
    select public.analitik_kaynak_grubu(kaynak) grup, kaynak, ilan, tik, dis from oturum
  ),
  sehir_ham as (
    select coalesce(nullif(btrim(sehir), ''), 'Bilinmiyor') ad,
      translate(lower(coalesce(nullif(btrim(sehir), ''), 'bilinmiyor')), 'ıiİşğüöç', 'iiisguoc') anahtar,
      ilan, tik, dis from oturum
  ),
  sehir_grup as (
    select anahtar, (array_agg(ad order by ad))[1] ad, count(*) ziyaret,
      count(*) filter (where ilan) ilan, count(*) filter (where tik) tik, count(*) filter (where dis) dis
    from sehir_ham group by anahtar
  ),
  sehir_son as (
    select case when ziyaret < 3 and anahtar <> 'bilinmiyor' then 'Diğer şehirler' else ad end ad,
      sum(ziyaret) ziyaret, sum(ilan) ilan, sum(tik) tik, sum(dis) dis,
      bool_or(ziyaret < 3 and anahtar <> 'bilinmiyor') birlesik
    from sehir_grup group by 1
  ),
  ilan_ev as (
    select temiz_yol, tur, oturum, baslik from ev where temiz_yol like '/ilan/%'
  ),
  ilan_grup as (
    select temiz_yol,
      count(*) filter (where tur in ('girdi', 'sayfa')) goruntuleme,
      count(distinct oturum) filter (where tur in ('girdi', 'sayfa')) goren,
      count(*) filter (where tur in ('dis_basvuru', 'basvuru_basladi')) tiklama,
      count(distinct oturum) filter (where tur in ('dis_basvuru', 'basvuru_basladi')) tiklayan,
      count(*) filter (where tur = 'dis_basvuru') yonlendirme,
      (array_agg(baslik) filter (where baslik is not null))[1] baslik
    from ilan_ev group by temiz_yol
  ),
  ilan_on as (
    select g.*, substring(g.temiz_yol from '-([0-9a-f]{8})$') onek from ilan_grup g
    order by g.goruntuleme desc, g.tiklama desc limit 10
  )
  select jsonb_build_object(
    'donem', p_donem,
    'baslangic', bas,
    'bitis', simdi,
    'oncekiBaslangic', onc_bas,
    'olcumBaslangici', olcum_bas,
    'tiklamaOlcumBaslangici', tik_bas,
    'botSuzgeciBaslangici', '2026-11-16',
    'karsilastirma', karsilastir,
    'simdi', public.analitik_pencere(bas, simdi),
    'onceki', case when karsilastir then public.analitik_pencere(onc_bas, bas) end,
    'oncekiTiklamaGecerli', karsilastir and tik_bas is not null and onc_bas >= tik_bas,

    'kaynaklar', (
      select coalesce(jsonb_agg(jsonb_build_object('grup', grup, 'ziyaret', ziyaret, 'ilanGoren', ilan, 'tiklayan', tik,
               'yonlendirilen', dis, 'alanlar', alanlar) order by ziyaret desc), '[]'::jsonb)
      from (
        select grup, count(*) ziyaret, count(*) filter (where ilan) ilan, count(*) filter (where tik) tik,
          count(*) filter (where dis) dis,
          (select coalesce(jsonb_agg(jsonb_build_object('ad', k2, 'ziyaret', n2) order by n2 desc), '[]'::jsonb)
             from (select coalesce(nullif(k.kaynak, ''), 'doğrudan') k2, count(*) n2 from kaynak_satir k
                   where k.grup = ks.grup group by 1 order by 2 desc limit 5) d) alanlar
        from kaynak_satir ks group by grup
      ) x
    ),

    'sehirler', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'ziyaret', ziyaret, 'ilanGoren', ilan, 'tiklayan', tik,
               'yonlendirilen', dis, 'birlesik', birlesik)
             order by (ad in ('Diğer şehirler', 'Bilinmiyor')), ziyaret desc), '[]'::jsonb)
      from sehir_son
    ),
    'ulkeler', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'ziyaret', n) order by n desc), '[]'::jsonb)
      from (select case when ulke = 'TR' then 'Türkiye' when ulke is null then 'Bilinmiyor' else 'Yurt dışı' end ad, count(*) n
            from oturum group by 1) u
    ),

    'ilanlar', (
      select coalesce(jsonb_agg(jsonb_build_object(
          'yol', i.temiz_yol,
          'baslik', coalesce(l.title, i.baslik, i.temiz_yol),
          'sirket', c.name,
          'goruntuleme', i.goruntuleme, 'goren', i.goren, 'tiklama', i.tiklama, 'tiklayan', i.tiklayan,
          'yonlendirme', i.yonlendirme,
          'siteIciBasvuru', (select count(*) from public.applications a where a.listing_id = l.id and a.applied_at >= bas),
          'disBasvuru', l.application_method::text = 'external'
        ) order by i.goruntuleme desc, i.tiklama desc), '[]'::jsonb)
      from ilan_on i
      left join lateral (select * from public.listings l2 where i.onek is not null and left(l2.id::text, 8) = i.onek limit 1) l on true
      left join public.companies c on c.id = l.company_id
    ),

    'egilim', (
      case when p_donem = 'bugun' then (
        select coalesce(jsonb_agg(jsonb_build_object('etiket', lpad(h::text, 2, '0') || ':00',
                 'ziyaret', d.ziyaret, 'ilanGoruntuleme', d.ilan) order by h), '[]'::jsonb)
        from generate_series(0, extract(hour from simdi at time zone 'Europe/Istanbul')::int) h
        cross join lateral (
          select count(distinct e.oturum) filter (where e.tur in ('girdi', 'sayfa')) ziyaret,
                 count(*) filter (where e.tur in ('girdi', 'sayfa') and e.yol like '/ilan/%') ilan
          from ev e where extract(hour from e.olustu_at at time zone 'Europe/Istanbul') = h) d)
      else (
        select coalesce(jsonb_agg(jsonb_build_object('tarih', to_char(g, 'YYYY-MM-DD'), 'etiket', to_char(g, 'DD.MM'),
                 'ziyaret', d.ziyaret, 'ilanGoruntuleme', d.ilan) order by g), '[]'::jsonb)
        from generate_series((bas at time zone 'Europe/Istanbul')::date, (simdi at time zone 'Europe/Istanbul')::date, interval '1 day') g
        cross join lateral (
          select count(distinct e.oturum) filter (where e.tur in ('girdi', 'sayfa')) ziyaret,
                 count(*) filter (where e.tur in ('girdi', 'sayfa') and e.yol like '/ilan/%') ilan
          from ev e where (e.olustu_at at time zone 'Europe/Istanbul')::date = g::date) d)
      end
    )
  ) into sonuc;

  return sonuc;
end;
$$;
revoke all on function public.yonetim_analitik(text) from public, anon;
grant execute on function public.yonetim_analitik(text) to authenticated;

/* ------------------------------------------- yonetim_trafik huni düzeltmesi */

/*
  20261030010000 tanımının aynısı, yalnız huninin son adımı: hiç yazılmayan
  'basvuru' türüne ek olarak dis_basvuru ve basvuru_basladi olayları.
*/
create or replace function public.yonetim_trafik(p_donem text default 'yedi'::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  sonuc jsonb;
  gun_sayisi int;
  baslangic timestamptz;
begin
  if not public.is_admin() then
    raise exception 'yonetim_trafik yalnizca yonetici tarafindan cagrilabilir'
      using errcode = '42501';
  end if;

  gun_sayisi := case p_donem when 'bugun' then 1 when 'otuz' then 30 else 7 end;
  baslangic := date_trunc('day', now() at time zone 'Europe/Istanbul')
               at time zone 'Europe/Istanbul'
               - make_interval(days => gun_sayisi - 1);

  with olay as (
    select * from site_olaylari where olustu_at >= baslangic
  ),
  bakis as (
    select * from olay where tur in ('girdi', 'sayfa')
  ),
  oturum as (
    select o.oturum,
           min(o.olustu_at) as basladi,
           max(o.olustu_at) as bitti,
           count(*) filter (where o.tur in ('girdi', 'sayfa')) as bakis_sayisi,
           count(*) as olay_sayisi,
           max(o.sehir)  as sehir,
           max(o.ulke)   as ulke,
           max(o.cihaz)  as cihaz,
           max(o.kaynak) as kaynak
    from olay o group by o.oturum
  )
  select jsonb_build_object(
    'donem', p_donem,
    'tekil', (select count(*) from oturum),
    'goruntuleme', (select count(*) from bakis),
    'bounce', (
      select case when count(*) = 0 then 0
                  else round(count(*) filter (where bakis_sayisi <= 1)::numeric
                             / count(*), 4)
             end
      from oturum
    ),
    'ortalamaOturum', (
      select coalesce(round(avg(extract(epoch from (bitti - basladi)))), 0)
      from oturum where olay_sayisi > 1
    ),
    'gunler', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'tarih',  to_char(g.gun, 'YYYY-MM-DD'),
               'etiket', to_char(g.gun, 'DD.MM'),
               'tekil',  d.tekil,
               'goruntuleme', d.goruntuleme
             ) order by g.gun), '[]'::jsonb)
      from generate_series(
             (baslangic at time zone 'Europe/Istanbul')::date,
             (now() at time zone 'Europe/Istanbul')::date,
             interval '1 day') as g(gun)
      cross join lateral (
        select count(distinct b.oturum) as tekil, count(*) as goruntuleme
        from bakis b
        where (b.olustu_at at time zone 'Europe/Istanbul')::date = g.gun::date
      ) d
    ),
    'kaynaklar', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet)
               order by adet desc), '[]'::jsonb)
      from (select coalesce(nullif(kaynak, ''), 'doğrudan') as ad, count(*) as adet
            from oturum group by 1) k
    ),
    'sehirler', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet)
               order by adet desc), '[]'::jsonb)
      from (select coalesce(nullif(sehir, ''), 'bilinmiyor') as ad, count(*) as adet
            from oturum group by 1) s
    ),
    'cihazlar', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet)
               order by adet desc), '[]'::jsonb)
      from (select coalesce(nullif(cihaz, ''), 'bilinmiyor') as ad, count(*) as adet
            from oturum group by 1) c
    ),
    'sayfalar', (
      select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet)
               order by adet desc), '[]'::jsonb)
      from (select coalesce(nullif(baslik, ''), yol) as ad, count(*) as adet
            from bakis group by 1 order by 2 desc limit 12) p
    ),
    'huni', (
      select jsonb_build_array(
        jsonb_build_object('ad', 'Siteye girdi',
          'adet', (select count(*) from oturum)),
        jsonb_build_object('ad', 'İlan listesine baktı',
          'adet', (select count(distinct oturum) from bakis
                    where yol like '/staj-ilanlari%'
                       or yol like '/bolum/%'
                       or yol like '/staj-programlari%'
                       or yol like '/ilanlar%')),
        jsonb_build_object('ad', 'İlan detayı açtı',
          'adet', (select count(distinct oturum) from bakis where yol like '/ilan/%')),
        jsonb_build_object('ad', 'Başvuruya gitti',
          'adet', (select count(distinct oturum) from olay
                    where tur in ('basvuru', 'dis_basvuru', 'basvuru_basladi')))
      )
    )
  ) into sonuc;

  return sonuc;
end;
$function$;
