/*
  ŞİRKET YALNIZ FOTOĞRAFLARI GÖRÜR (29 Aralık 2026, kullanıcı kararı)

  20270416010000 paylaşımları şirkete öğrencinin açtığı bir ayarla
  gösteriyordu. O ayarı kimse açmadı; ayar kalkıyor.

    * Öğrencinin PROFİL paylaşımlarındaki fotoğraflar, site üzerinden
      başvurduğu ve kaydettiği doğrulanmış şirketlere kendiliğinden açık.
    * YAZI AÇILMIYOR: açıklama, soru, yazılı deneyim ve fotoğrafın yazılı
      açıklaması (alt) şirkete hiç dönmüyor. Satır politikaları bu yüzden
      kalkıyor (RLS sütun gizleyemez); şirket yalnız aday panelinin
      fonksiyonundan ve depolama kapısından okuyor.
    * Eskiden "Bağlantılarım" / "Alan topluluğum" kitlesiyle paylaşılanlar
      kendiliğinden AÇILMIYOR: kitleyi yazarı seçti. Başvuruda ayrıca verilmiş
      izin (paylasim_izni_at) onlar için geçerliliğini koruyor.
    * Kulüp paylaşımı hiçbir yoldan açılmıyor. Geri çekilen başvuru açmıyor.

  Veri silinmiyor: paylasim_sirket_izinleri duruyor, artık okunmuyor.
*/

drop policy if exists "izin verilen sirket paylasimi okur" on public.posts;
drop policy if exists "izin verilen sirket gorseli okur" on public.post_media;

/* Çağıran, bu öğrencinin başvurduğu ya da kaydettiği doğrulanmış bir şirketin üyesi mi? */
create or replace function sosyal_gizli.sirketine_acik(yazar uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
     and exists (select 1 from public.social_profiles sp where sp.profile_id = yazar and sp.yayinda_mi)
     and not sosyal_gizli.engelli_mi(yazar)
     and exists (
       select 1
         from public.company_members cm
         join public.companies c on c.id = cm.company_id and c.verified
        where cm.user_id = auth.uid()
          and (
            exists (select 1 from public.applications a join public.listings l on l.id = a.listing_id
                     where a.student_id = yazar and a.application_method = 'internal'
                       and a.status <> 'withdrawn' and l.company_id = c.id)
            or exists (select 1 from public.saved_listings s join public.listings l on l.id = s.listing_id
                        where s.user_id = yazar and l.company_id = c.id)
            or exists (select 1 from public.saved_employers e
                        where e.user_id = yazar and e.employer_slug = c.slug)
          )
     )
$$;

/* Yalnız profil kitlesi. Depolama kapısı (basvuru_paylasimi_gorunur) bunu çağırıyor. */
create or replace function sosyal_gizli.sirkete_acik_paylasim(hedef_post uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.posts p
     where p.id = hedef_post
       and p.archived_at is null
       and p.yonetici_kaldirdi_at is null
       and p.durum = 'hazir'
       and p.kitle = 'profil'
       and sosyal_gizli.sirketine_acik(p.author_id)
  )
$$;

revoke all on function sosyal_gizli.sirketine_acik(uuid) from public, anon;
revoke all on function sosyal_gizli.sirkete_acik_paylasim(uuid) from public, anon;
grant execute on function sosyal_gizli.sirketine_acik(uuid) to authenticated;
grant execute on function sosyal_gizli.sirkete_acik_paylasim(uuid) to authenticated;

/* Aday paneli: yalnız fotoğraflı paylaşımlar; `aciklama` ve `alt` hep null. */
create or replace function public.basvuru_aday_paylasimlari(p_basvuru uuid)
returns jsonb
language plpgsql stable security definer set search_path = 'public', 'pg_temp'
as $$
declare
  ogrenci uuid;
  izin    timestamptz;
  yontem  text;
  durumu  text;
  yayinda boolean;
begin
  if not sosyal_gizli.basvuru_sirketi_mi(p_basvuru) then
    raise exception 'Bu basvuruyu goremezsin' using errcode = '42501';
  end if;

  select a.student_id, a.paylasim_izni_at, a.application_method::text, a.status::text
    into ogrenci, izin, yontem, durumu
    from public.applications a where a.id = p_basvuru;

  if yontem <> 'internal' or (izin is null and durumu = 'withdrawn') then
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
               'aciklama', null,
               'tarih',    p.created_at,
               'medya',    (
                  select jsonb_agg(jsonb_build_object(
                           'yol', m.storage_path, 'genislik', m.genislik,
                           'yukseklik', m.yukseklik, 'alt', null) order by m.sira)
                    from public.post_media m where m.post_id = p.id)
             ) order by p.created_at desc)
        from (
          select * from public.posts p
           where p.author_id = ogrenci
             and p.archived_at is null
             and p.yonetici_kaldirdi_at is null
             and p.durum = 'hazir'
             and (p.kitle = 'profil'
                  or (izin is not null and p.kitle in ('baglantilarim', 'alan-toplulugum')))
             and exists (select 1 from public.post_media m where m.post_id = p.id)
           order by p.created_at desc
           limit 60
        ) p
    ), '[]'::jsonb)
  );
end;
$$;
