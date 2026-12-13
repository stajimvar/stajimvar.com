-- Y2a — ŞİKÂYET MODERASYONU (veri katmanı)
--
-- Yalnız EKLEYİCİ: tablo, sütun ya da satır silinmiyor. Geri alma
-- dosyası supabase/geri-al/20270313010000_sikayet_moderasyonu.sql
-- (CI çalıştırmaz).
--
-- 1) reports: inceleme durumu, inceleyen, tarih, yönetici notu.
--    İstemci bu sütunlara YAZAMAZ (insert sütun yetkisi daraltıldı).
-- 2) posts: yonetici_kaldirdi_at + gerekçe. Yazarın istemciden
--    yazabildiği archived_at'e DAYANMIYOR; sütun yetkisi verilmiyor.
-- 3) Görünürlük: paylasim_gorunur tanımı birebir, yalnız
--    `p.yonetici_kaldirdi_at is null` eklendi. Yazarın kendi dalları
--    (posts/post_media sahip politikası, depodaki kendi klasörü) ve
--    başvuru yolu paylasim_gorunur'dan geçmediği için KISITLAYICI
--    (restrictive) politikalarla kapatıldı. basvuru_aday_paylasimlari
--    RLS'i atlıyor: tanımı birebir, tek koşul eklendi.
-- 4) Yönetici RPC'leri (is_admin değilse 42501).
-- 5) Yönetici YALNIZ şikâyet edilen paylaşımın dosyasını okur
--    (mesajlardaki kalıp, 20261107010000).

/* ================================================================== */
/*  1) REPORTS — inceleme alanları                                     */
/* ================================================================== */

alter table public.reports
  add column if not exists durum text not null default 'yeni'
    constraint reports_durum_check check (durum in ('yeni', 'inceleniyor', 'islem_yapildi', 'reddedildi')),
  add column if not exists incelenme_at timestamptz,
  add column if not exists inceleyen uuid references public.profiles(id) on delete set null,
  add column if not exists yonetici_notu text
    constraint reports_yonetici_notu_check check (yonetici_notu is null or char_length(yonetici_notu) <= 1000);

create index if not exists reports_zaman_idx on public.reports (created_at desc, id desc);
create index if not exists reports_hedef_idx on public.reports (hedef_tur, hedef_id);

/*
  İstemci yalnız şikâyetin kendi alanlarını yazar. Politika
  ("kendi sikayetini yazar") aynen kalıyor; sütun yetkisi daralıyor,
  böylece durum/inceleyen/not varsayılanda kalmak ZORUNDA.
  Güncelleme ve silme yetkisi zaten yoktu, açıkça da kapatılıyor.
*/
revoke insert, update, delete on public.reports from authenticated;
grant insert (reporter_id, hedef_tur, hedef_id, sebep, aciklama) on public.reports to authenticated;
revoke all on public.reports from anon;

/* ================================================================== */
/*  2) POSTS — yönetici kaldırması                                     */
/* ================================================================== */

alter table public.posts
  add column if not exists yonetici_kaldirdi_at timestamptz,
  add column if not exists yonetici_kaldirma_gerekcesi text
    constraint posts_yonetici_kaldirma_gerekcesi_check
      check (yonetici_kaldirma_gerekcesi is null or char_length(yonetici_kaldirma_gerekcesi) between 5 and 1000);

/*
  Güncelleme yetkisi 20260924010000'den beri yalnız (aciklama, kitle,
  archived_at) sütunlarında; yeni sütunlara yetki VERİLMİYOR.
*/

/* ================================================================== */
/*  3) GÖRÜNÜRLÜK                                                      */
/* ================================================================== */

/* 3a) Tek kapı: B-1 tanımı birebir + kaldırma koşulu. */
create or replace function sosyal_gizli.paylasim_gorunur(hedef_post uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.id = hedef_post
      and p.archived_at is null
      and p.yonetici_kaldirdi_at is null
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

/* 3b) Yardımcılar — sosyal_gizli, PostgREST'e kapalı. */
create or replace function sosyal_gizli.paylasim_kaldirildi(hedef_post uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
     where p.id = hedef_post and p.yonetici_kaldirdi_at is not null
  )
$$;

/* Yol: <yazar>/<paylasim>/<dosya>. Biçim dışı yol paylaşıma ait değil: false. */
create or replace function sosyal_gizli.paylasim_dosyasi_kaldirildi(nesne_adi text)
returns boolean
language plpgsql stable security definer
set search_path = public
as $$
declare
  parcalar text[] := string_to_array(coalesce(nesne_adi, ''), '/');
  post_kimligi uuid;
begin
  if array_length(parcalar, 1) is distinct from 3 then
    return false;
  end if;
  begin
    post_kimligi := parcalar[2]::uuid;
  exception when others then
    return false;
  end;
  return sosyal_gizli.paylasim_kaldirildi(post_kimligi);
end;
$$;

/* Şikâyet edilmiş bir paylaşımın medya dosyası mı (yönetici politikası için). */
create or replace function sosyal_gizli.sikayetli_paylasim_dosyasi_mi(nesne_adi text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.post_media m
      join public.reports r on r.hedef_tur = 'paylasim' and r.hedef_id = m.post_id
     where m.storage_path = nesne_adi
  )
$$;

revoke all on function sosyal_gizli.paylasim_kaldirildi(uuid) from public, anon;
revoke all on function sosyal_gizli.paylasim_dosyasi_kaldirildi(text) from public, anon;
revoke all on function sosyal_gizli.sikayetli_paylasim_dosyasi_mi(text) from public, anon;
/* Politikalar bu yardımcıları oturumdaki kullanıcı adına çağırıyor. */
grant execute on function sosyal_gizli.paylasim_kaldirildi(uuid) to authenticated;
grant execute on function sosyal_gizli.paylasim_dosyasi_kaldirildi(text) to authenticated;
grant execute on function sosyal_gizli.sikayetli_paylasim_dosyasi_mi(text) to authenticated;

/*
  3c) KISITLAYICI politikalar: mevcut izin veren politikaların HEPSİYLE
  "ve" ile birleşir. Yazarın sahip dalı ("kendi paylasimini yonetir",
  "kendi gorselini yonetir", kendi klasörü) ve başvuru yolu
  paylasim_gorunur'dan geçmiyor — kaldırılan içerik oradan da kapanıyor.
  Kaldırılan paylaşıma medya eklenemez, yazar onu düzenleyemez/silemez
  (kanıt korunur). Yazar kaldırma sütunlarını ekleme sırasında da
  dolduramaz. SECURITY DEFINER RPC'ler (tablo sahibi) etkilenmez.
*/
drop policy if exists "yonetici kaldirmasi paylasimi kapatir" on public.posts;
create policy "yonetici kaldirmasi paylasimi kapatir" on public.posts
  as restrictive
  for all to authenticated
  using (yonetici_kaldirdi_at is null)
  with check (yonetici_kaldirdi_at is null and yonetici_kaldirma_gerekcesi is null);

drop policy if exists "yonetici kaldirmasi gorseli kapatir" on public.post_media;
create policy "yonetici kaldirmasi gorseli kapatir" on public.post_media
  as restrictive
  for all to authenticated
  using (not sosyal_gizli.paylasim_kaldirildi(post_id))
  with check (not sosyal_gizli.paylasim_kaldirildi(post_id));

/* Yönetici istisnası: aşağıdaki politika onu zaten yalnız şikâyet edilen dosyaya daraltıyor. */
drop policy if exists "yonetici kaldirmasi dosyayi kapatir" on storage.objects;
create policy "yonetici kaldirmasi dosyayi kapatir" on storage.objects
  as restrictive
  for select to authenticated
  using (
    bucket_id <> 'sosyal-paylasim'
    or public.is_admin()
    or not sosyal_gizli.paylasim_dosyasi_kaldirildi(name)
  );

/* 3d) Başvuru incelemesi RLS'i atlıyor: 20261121010000 tanımı birebir + kaldırma koşulu. */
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
             and p.yonetici_kaldirdi_at is null
             and p.durum = 'hazir'
             and p.kitle in ('baglantilarim', 'alan-toplulugum')
           order by p.created_at desc
           limit 60
        ) p
    ), '[]'::jsonb)
  );
end;
$$;

/* ================================================================== */
/*  4) YÖNETİCİ RPC'LERİ                                               */
/* ================================================================== */

/*
  Şikâyet kuyruğu. En yeni önce; imleç p_oncesi (created_at), en çok 100.
  onizleme hedef türüne göre:
    paylasim: aciklama, yazar_id, yazar_kullanici_adi, yazar_gorunen_ad,
              durum, archived_at, yonetici_kaldirdi_at,
              yonetici_kaldirma_gerekcesi, medya (storage_path dizisi, sira)
    mesaj:    metin, gonderen_id, gonderen_kullanici_adi,
              gonderen_gorunen_ad, sohbet_id, gonderildi_at
    profil:   profile_id, kullanici_adi, gorunen_ad
  Hedef bulunamazsa onizleme null.
*/
create or replace function public.yonetici_sikayetler(
  p_durum  text default null,
  p_adet   integer default 50,
  p_oncesi timestamptz default null
)
returns table (
  id                      uuid,
  created_at              timestamptz,
  hedef_tur               text,
  hedef_id                uuid,
  sebep                   text,
  aciklama                text,
  durum                   text,
  incelenme_at            timestamptz,
  inceleyen               uuid,
  yonetici_notu           text,
  sikayetci_id            uuid,
  sikayetci_kullanici_adi text,
  ayni_hedef_sayisi       integer,
  onizleme                jsonb
)
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'yonetici-degil' using errcode = '42501';
  end if;
  if p_durum is not null and p_durum not in ('yeni', 'inceleniyor', 'islem_yapildi', 'reddedildi') then
    raise exception 'gecersiz-durum' using errcode = '22023';
  end if;

  return query
  select r.id, r.created_at, r.hedef_tur, r.hedef_id, r.sebep, r.aciklama,
         r.durum, r.incelenme_at, r.inceleyen, r.yonetici_notu,
         r.reporter_id,
         (select sp.username from public.social_profiles sp where sp.profile_id = r.reporter_id),
         (select count(*)::int from public.reports r2
           where r2.hedef_tur = r.hedef_tur and r2.hedef_id = r.hedef_id),
         case r.hedef_tur
           when 'paylasim' then (
             select jsonb_build_object(
                      'aciklama',                    p.aciklama,
                      'yazar_id',                    p.author_id,
                      'yazar_kullanici_adi',         sp.username,
                      'yazar_gorunen_ad',            sp.gorunen_ad,
                      'durum',                       p.durum,
                      'archived_at',                 p.archived_at,
                      'yonetici_kaldirdi_at',        p.yonetici_kaldirdi_at,
                      'yonetici_kaldirma_gerekcesi', p.yonetici_kaldirma_gerekcesi,
                      'medya', coalesce((
                         select jsonb_agg(m.storage_path order by m.sira)
                           from public.post_media m where m.post_id = p.id), '[]'::jsonb))
               from public.posts p
               left join public.social_profiles sp on sp.profile_id = p.author_id
              where p.id = r.hedef_id)
           when 'mesaj' then (
             select jsonb_build_object(
                      'metin',                  ms.metin,
                      'gonderen_id',            ms.gonderen,
                      'gonderen_kullanici_adi', sp.username,
                      'gonderen_gorunen_ad',    sp.gorunen_ad,
                      'sohbet_id',              ms.sohbet_id,
                      'gonderildi_at',          ms.created_at)
               from public.mesajlar ms
               left join public.social_profiles sp on sp.profile_id = ms.gonderen
              where ms.id = r.hedef_id)
           when 'profil' then (
             select jsonb_build_object(
                      'profile_id',    sp.profile_id,
                      'kullanici_adi', sp.username,
                      'gorunen_ad',    sp.gorunen_ad)
               from public.social_profiles sp
              where sp.profile_id = r.hedef_id)
         end
    from public.reports r
   where (p_durum is null or r.durum = p_durum)
     and (p_oncesi is null or r.created_at < p_oncesi)
   order by r.created_at desc, r.id desc
   limit least(greatest(coalesce(p_adet, 50), 1), 100);
end;
$$;

/*
  Durum güncelleme. p_not null ise mevcut not korunur; boş dize notu siler.
  Dönüş: güncellenen şikâyet satırı.
*/
create or replace function public.yonetici_sikayet_durumu(
  p_rapor uuid,
  p_durum text,
  p_not   text default null
)
returns public.reports
language plpgsql security definer
set search_path = public
as $$
declare
  sonuc public.reports;
begin
  if not public.is_admin() then
    raise exception 'yonetici-degil' using errcode = '42501';
  end if;
  if p_durum is null or p_durum not in ('yeni', 'inceleniyor', 'islem_yapildi', 'reddedildi') then
    raise exception 'gecersiz-durum' using errcode = '22023';
  end if;
  if p_not is not null and char_length(btrim(p_not)) > 1000 then
    raise exception 'not-cok-uzun' using errcode = '22023';
  end if;

  update public.reports
     set durum         = p_durum,
         inceleyen     = auth.uid(),
         incelenme_at  = now(),
         yonetici_notu = case when p_not is null then yonetici_notu
                              else nullif(btrim(p_not), '') end
   where reports.id = p_rapor
  returning * into sonuc;

  if not found then
    raise exception 'sikayet-yok' using errcode = 'P0002';
  end if;
  return sonuc;
end;
$$;

/*
  Paylaşımı kaldır: yazar dahil herkesten gizlenir (paylasim_gorunur ve
  kısıtlayıcı politikalar). Aynı paylaşıma ait 'yeni'/'inceleniyor'
  şikâyetler 'islem_yapildi' olur. Zaten kaldırılmışsa ilk kaldırma
  zamanı korunur, gerekçe güncellenir.
*/
create or replace function public.yonetici_paylasimi_kaldir(p_post uuid, p_gerekce text)
returns table (post_id uuid, yonetici_kaldirdi_at timestamptz, kapatilan_sikayet integer)
language plpgsql security definer
set search_path = public
as $$
declare
  gerekce text := btrim(coalesce(p_gerekce, ''));
  zaman   timestamptz;
  kapanan integer;
begin
  if not public.is_admin() then
    raise exception 'yonetici-degil' using errcode = '42501';
  end if;
  if char_length(gerekce) < 5 then
    raise exception 'gerekce-kisa' using errcode = '22023';
  end if;
  if char_length(gerekce) > 1000 then
    raise exception 'gerekce-cok-uzun' using errcode = '22023';
  end if;

  update public.posts p
     set yonetici_kaldirdi_at        = coalesce(p.yonetici_kaldirdi_at, now()),
         yonetici_kaldirma_gerekcesi = gerekce
   where p.id = p_post
  returning p.yonetici_kaldirdi_at into zaman;

  if not found then
    raise exception 'paylasim-yok' using errcode = 'P0002';
  end if;

  update public.reports r
     set durum        = 'islem_yapildi',
         inceleyen    = auth.uid(),
         incelenme_at = now()
   where r.hedef_tur = 'paylasim'
     and r.hedef_id = p_post
     and r.durum in ('yeni', 'inceleniyor');
  get diagnostics kapanan = row_count;

  return query select p_post, zaman, kapanan;
end;
$$;

/*
  Kaldırmayı geri al: iki alan null olur. Şikâyet durumları DEĞİŞMEZ
  (gerekirse yonetici_sikayet_durumu ile ayrıca açılır).
  Dönüş: paylaşım kaldırılmış idiyse true.
*/
create or replace function public.yonetici_paylasimi_geri_al(p_post uuid)
returns boolean
language plpgsql security definer
set search_path = public
as $$
declare
  onceki timestamptz;
begin
  if not public.is_admin() then
    raise exception 'yonetici-degil' using errcode = '42501';
  end if;

  select p.yonetici_kaldirdi_at into onceki from public.posts p where p.id = p_post for update;
  if not found then
    raise exception 'paylasim-yok' using errcode = 'P0002';
  end if;

  update public.posts p
     set yonetici_kaldirdi_at = null,
         yonetici_kaldirma_gerekcesi = null
   where p.id = p_post;

  return onceki is not null;
end;
$$;

revoke all on function public.yonetici_sikayetler(text, integer, timestamptz) from public, anon;
revoke all on function public.yonetici_sikayet_durumu(uuid, text, text) from public, anon;
revoke all on function public.yonetici_paylasimi_kaldir(uuid, text) from public, anon;
revoke all on function public.yonetici_paylasimi_geri_al(uuid) from public, anon;
grant execute on function public.yonetici_sikayetler(text, integer, timestamptz) to authenticated;
grant execute on function public.yonetici_sikayet_durumu(uuid, text, text) to authenticated;
grant execute on function public.yonetici_paylasimi_kaldir(uuid, text) to authenticated;
grant execute on function public.yonetici_paylasimi_geri_al(uuid) to authenticated;

/* ================================================================== */
/*  5) DEPOLAMA — yönetici yalnız şikâyet edilen paylaşımın dosyası    */
/* ================================================================== */

drop policy if exists "yonetici sikayet edilen paylasim dosyasini okur" on storage.objects;
create policy "yonetici sikayet edilen paylasim dosyasini okur" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sosyal-paylasim'
    and public.is_admin()
    and sosyal_gizli.sikayetli_paylasim_dosyasi_mi(name)
  );
