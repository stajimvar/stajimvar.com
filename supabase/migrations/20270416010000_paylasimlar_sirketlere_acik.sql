-- PAYLAŞIMLARIM, BAŞVURDUĞUM VE KAYDETTİĞİM ŞİRKETLERE AÇIK
--
-- Kullanıcı kararı (28 Aralık 2026): öğrenci isterse profil paylaşımlarını,
-- site içinden başvurduğu ya da (ilanını veya kendisini) kaydettiği
-- doğrulanmış şirketler görebilir.
--
-- * TEK AYAR, ÖĞRENCİNİN KENDİSİNDE. Satır varsa açık, yoksa kapalı. Kimse
--   adına satır eklenmiyor: eski paylaşımlar "yalnız bağlantıların" sözüyle
--   yazıldı, sessizce şirkete açılamaz.
-- * Başvuru başına verilen eski izin (applications.paylasim_izni_at) aynen
--   geçerli; bu ayar onun üstüne ekleniyor.
-- * YALNIZ OKUMA. paylasim_gorunur'a dokunulmadı: beğeni, yorum, kaydetme ve
--   akış ona bağlı ve şirkete açılmıyor.
-- * Şirkete "seni şu kişi kaydetti" bilgisi hiçbir yerden verilmiyor.
-- * Kulüp paylaşımı, arşiv, yönetici kaldırması ve engel kuralları aynı.

create table if not exists public.paylasim_sirket_izinleri (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  izin_at timestamptz not null default now()
);

comment on table public.paylasim_sirket_izinleri is
  'Satır varsa öğrenci, paylaşımlarını başvurduğu ve kaydettiği doğrulanmış şirketlere açmıştır.';

alter table public.paylasim_sirket_izinleri enable row level security;
revoke all on public.paylasim_sirket_izinleri from anon, authenticated;
grant select, insert, delete on public.paylasim_sirket_izinleri to authenticated;

create policy "kendi sirket iznini okur" on public.paylasim_sirket_izinleri
  for select to authenticated using (profile_id = auth.uid());
create policy "kendi sirket iznini verir" on public.paylasim_sirket_izinleri
  for insert to authenticated with check (profile_id = auth.uid());
create policy "kendi sirket iznini geri alir" on public.paylasim_sirket_izinleri
  for delete to authenticated using (profile_id = auth.uid());

/* Çağıran, bu öğrencinin izin verdiği ve başvurduğu/kaydettiği doğrulanmış bir şirketin üyesi mi? */
create or replace function sosyal_gizli.sirketine_acik(yazar uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
     and exists (select 1 from public.paylasim_sirket_izinleri i where i.profile_id = yazar)
     and exists (select 1 from public.social_profiles sp where sp.profile_id = yazar and sp.yayinda_mi)
     and not sosyal_gizli.engelli_mi(yazar)
     and exists (
       select 1
         from public.company_members cm
         join public.companies c on c.id = cm.company_id and c.verified
        where cm.user_id = auth.uid()
          and (
            exists (select 1 from public.applications a join public.listings l on l.id = a.listing_id
                     where a.student_id = yazar and a.application_method = 'internal' and l.company_id = c.id)
            or exists (select 1 from public.saved_listings s join public.listings l on l.id = s.listing_id
                        where s.user_id = yazar and l.company_id = c.id)
            or exists (select 1 from public.saved_employers e
                        where e.user_id = yazar and e.employer_slug = c.slug)
          )
     )
$$;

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
       and p.kitle in ('baglantilarim', 'alan-toplulugum', 'profil')
       and sosyal_gizli.sirketine_acik(p.author_id)
  )
$$;

revoke all on function sosyal_gizli.sirketine_acik(uuid) from public, anon;
revoke all on function sosyal_gizli.sirkete_acik_paylasim(uuid) from public, anon;
grant execute on function sosyal_gizli.sirketine_acik(uuid) to authenticated;
grant execute on function sosyal_gizli.sirkete_acik_paylasim(uuid) to authenticated;

create policy "izin verilen sirket paylasimi okur" on public.posts
  for select to authenticated using (sosyal_gizli.sirkete_acik_paylasim(id));
create policy "izin verilen sirket gorseli okur" on public.post_media
  for select to authenticated using (sosyal_gizli.sirkete_acik_paylasim(post_id));

/* Dosya kapısı (storage politikası) bunu çağırıyor: başvuru izni YA DA genel izin. */
create or replace function sosyal_gizli.basvuru_paylasimi_gorunur(hedef_post uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null and (sosyal_gizli.sirkete_acik_paylasim(hedef_post) or exists (
    select 1
      from public.posts p
      join public.social_profiles sp on sp.profile_id = p.author_id and sp.yayinda_mi
      join public.applications a on a.student_id = p.author_id
                                and a.paylasim_izni_at is not null
                                and a.application_method = 'internal'
      join public.listings l on l.id = a.listing_id
     where p.id = hedef_post
       and p.archived_at is null
       and p.durum = 'hazir'
       and p.kitle in ('baglantilarim', 'alan-toplulugum', 'profil')
       and public.is_company_member(l.company_id)
       and public.sirket_dogrulandi(l.company_id)
       and not sosyal_gizli.engelli_mi(p.author_id)
  ))
$$;

create or replace function public.basvuru_aday_paylasimlari(p_basvuru uuid)
returns jsonb
language plpgsql stable security definer set search_path = 'public', 'pg_temp'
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

  /* Genel izin (20270416010000) başvuru başına iznin yerine geçer. */
  if izin is null then
    select i.izin_at into izin from public.paylasim_sirket_izinleri i where i.profile_id = ogrenci;
  end if;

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
             and p.kitle in ('baglantilarim', 'alan-toplulugum', 'profil')
           order by p.created_at desc
           limit 60
        ) p
    ), '[]'::jsonb)
  );
end;
$$;
