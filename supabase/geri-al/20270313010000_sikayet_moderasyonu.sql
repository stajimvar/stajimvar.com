-- GERİ ALMA: 20270313010000_sikayet_moderasyonu.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır.
-- Eski tanımlar depodaki göçlerden BAYT BAYT alındı:
--   sosyal_gizli.paylasim_gorunur        ← 20270227010000_b1_mesleki_alan_akis.sql
--   public.basvuru_aday_paylasimlari     ← 20261121010000_basvuru_aday_incelemesi.sql
-- Fonksiyonlar, politikalar ve indeksler her koşulda geri alınır.
-- SÜTUNLAR yalnız onayla düşer: şikâyet incelemeleri ya da yönetici
-- kaldırmaları varsa önce yedeklenmeli:
--   select id, durum, incelenme_at, inceleyen, yonetici_notu from public.reports
--    where durum <> 'yeni' or incelenme_at is not null or inceleyen is not null or yonetici_notu is not null
--   select id, yonetici_kaldirdi_at, yonetici_kaldirma_gerekcesi from public.posts
--    where yonetici_kaldirdi_at is not null or yonetici_kaldirma_gerekcesi is not null
-- Sütunları da düşürmek için (aynı işlem içinde): set local geri_al.sutunlar = 'evet'
-- Veri varken düşürmek için ayrıca:                set local geri_al.onay = 'evet'
-- DİKKAT: geri alındığında kaldırılmış paylaşımlar yeniden GÖRÜNÜR olur
-- (sütunlar dursa bile artık hiçbir kural onlara bakmıyor).
begin;

drop policy if exists "yonetici sikayet edilen paylasim dosyasini okur" on storage.objects;
drop policy if exists "yonetici kaldirmasi dosyayi kapatir" on storage.objects;
drop policy if exists "yonetici kaldirmasi gorseli kapatir" on public.post_media;
drop policy if exists "yonetici kaldirmasi paylasimi kapatir" on public.posts;

drop function if exists public.yonetici_paylasimi_geri_al(uuid);
drop function if exists public.yonetici_paylasimi_kaldir(uuid, text);
drop function if exists public.yonetici_sikayet_durumu(uuid, text, text);
drop function if exists public.yonetici_sikayetler(text, integer, timestamptz);

create or replace function sosyal_gizli.paylasim_gorunur(hedef_post uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.id = hedef_post
      and p.archived_at is null
      and (
        p.author_id = auth.uid()
        or (
          p.durum = 'hazir'
          and (
            (
              p.kitle = 'resmi'
              and auth.uid() is not null
              and exists (
                select 1 from public.social_profiles sp
                 where sp.profile_id = p.author_id
                   and sp.resmi_mi
              )
            )
            or (
              p.kitle = 'sirket'
              and auth.uid() is not null
              and exists (
                select 1 from public.social_profiles sp
                 where sp.profile_id = p.author_id
                   and sp.sirket_id is not null
                   and sp.yayinda_mi
              )
              and not sosyal_gizli.engelli_mi(p.author_id)
            )
            or (
              sosyal_gizli.sosyal_gorunur(p.author_id)
              and (
                (p.kitle = 'baglantilarim'   and sosyal_gizli.baglanti_var(p.author_id))
                or (p.kitle = 'alan-toplulugum' and sosyal_gizli.ayni_mesleki_alanda(p.author_id))
              )
            )
          )
        )
      )
  )
$$;

create or replace function public.basvuru_aday_paylasimlari(p_basvuru uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  ogrenci uuid;
  izin    timestamptz;
  yontem  text;
  yayinda boolean;
begin
  if not sosyal_gizli.basvuru_sirketi_mi(p_basvuru) then
    raise exception 'Bu basvuruyu goremezsin' using errcode = '42501';
  end if;

  select a.student_id, a.paylasim_izni_at, a.application_method::text
    into ogrenci, izin, yontem
    from public.applications a where a.id = p_basvuru;

  if izin is null or yontem <> 'internal' then
    return jsonb_build_object('izin', false, 'paylasimlar', '[]'::jsonb);
  end if;

  select coalesce(sp.yayinda_mi, false) into yayinda
    from public.social_profiles sp where sp.profile_id = ogrenci;

  /* Gizli (yayında olmayan) sosyal profil açılmıyor. */
  if not coalesce(yayinda, false) or sosyal_gizli.engelli_mi(ogrenci) then
    return jsonb_build_object('izin', true, 'izinTarihi', izin, 'profilGorunur', false,
                              'paylasimlar', '[]'::jsonb);
  end if;

  return jsonb_build_object(
    'izin', true,
    'izinTarihi', izin,
    'profilGorunur', true,
    'kullaniciAdi', (select sp.username from public.social_profiles sp where sp.profile_id = ogrenci),
    'paylasimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id',       p.id,
               'aciklama', p.aciklama,
               'tarih',    p.created_at,
               'medya',    coalesce((
                  select jsonb_agg(jsonb_build_object(
                           'yol', m.storage_path, 'genislik', m.genislik,
                           'yukseklik', m.yukseklik, 'alt', m.alt) order by m.sira)
                    from public.post_media m where m.post_id = p.id), '[]'::jsonb)
             ) order by p.created_at desc)
        from (
          select * from public.posts p
           where p.author_id = ogrenci
             and p.archived_at is null
             and p.durum = 'hazir'
             and p.kitle in ('baglantilarim', 'alan-toplulugum')
           order by p.created_at desc
           limit 60
        ) p
    ), '[]'::jsonb)
  );
end;
$$;

drop function if exists sosyal_gizli.sikayetli_paylasim_dosyasi_mi(text);
drop function if exists sosyal_gizli.paylasim_dosyasi_kaldirildi(text);
drop function if exists sosyal_gizli.paylasim_kaldirildi(uuid);

drop index if exists public.reports_zaman_idx;
drop index if exists public.reports_hedef_idx;

/* Eski yetki: tablo düzeyinde select, insert (20260921020000). */
grant insert on public.reports to authenticated;

do $$
begin
  if coalesce(current_setting('geri_al.sutunlar', true), '') <> 'evet' then
    raise notice 'Sutunlar korunuyor (geri_al.sutunlar = evet degil).';
    return;
  end if;
  if (exists (select 1 from public.reports
               where durum <> 'yeni' or incelenme_at is not null
                  or inceleyen is not null or yonetici_notu is not null)
      or exists (select 1 from public.posts
                  where yonetici_kaldirdi_at is not null or yonetici_kaldirma_gerekcesi is not null))
     and coalesce(current_setting('geri_al.onay', true), '') <> 'evet' then
    raise exception 'inceleme/kaldirma verisi var: once yedekle, sonra geri_al.onay = evet';
  end if;
  alter table public.posts drop column if exists yonetici_kaldirma_gerekcesi;
  alter table public.posts drop column if exists yonetici_kaldirdi_at;
  alter table public.reports drop column if exists yonetici_notu;
  alter table public.reports drop column if exists inceleyen;
  alter table public.reports drop column if exists incelenme_at;
  alter table public.reports drop column if exists durum;
end
$$;

commit;
