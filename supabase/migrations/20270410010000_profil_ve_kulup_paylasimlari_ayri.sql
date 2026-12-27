-- PROFİL VE KULÜP PAYLAŞIMLARI AYRI (28 Aralık 2026, kullanıcı kararı)
--
-- Paylaşırken kitle seçimi kalkıyor. İki yeni kitle:
--   profil  aynı mesleki alandaki üyeler VE bağlantılar görür.
--   kulup   yalnız o kulübün üyeleri görür (posts.kulup_id). Profilde, ana
--           akışta, sayaçta ve başvuru ekinde çıkmaz.
--
-- Hiçbir satır değişmiyor, silinmiyor: 'baglantilarim' ve 'alan-toplulugum'
-- ile paylaşılanlar eski kitlesiyle kalıyor. Sahibi isterse kendi eski
-- paylaşımını 'profil'e çevirebilir (kitle sütununda yetkisi zaten var).
-- Eski istemciler eski iki değeri göndermeye devam edebilir.

alter table public.posts
  add column if not exists kulup_id uuid references public.sectors (id) on delete cascade;

alter table public.posts drop constraint if exists posts_kitle_gecerli;
alter table public.posts add constraint posts_kitle_gecerli
  check (kitle in ('baglantilarim', 'alan-toplulugum', 'profil', 'kulup', 'resmi', 'sirket'));
alter table public.posts add constraint posts_kulup_tutarli
  check ((kitle = 'kulup') = (kulup_id is not null));

create index if not exists posts_kulup_idx
  on public.posts (kulup_id, created_at desc) where kulup_id is not null and archived_at is null;

-- ---------------------------------------------------------------- kilit

create or replace function sosyal_gizli.paylasim_kitlesi_kilidi()
returns trigger
language plpgsql security definer set search_path = 'public'
as $$
begin
  /* Kulüpte yazılan kulüpte kalır: içerideki söz sonradan profile taşınamaz,
     profildeki de kulübe. */
  if tg_op = 'UPDATE' and new.kitle is distinct from old.kitle
     and (new.kitle = 'kulup' or old.kitle = 'kulup') then
    raise exception 'Kulüp paylaşımı profile, profil paylaşımı kulübe taşınamaz.'
      using errcode = '42501', detail = 'kulup-kitlesi-degismez';
  end if;
  if tg_op = 'INSERT' and new.kitle = 'kulup'
     and not sosyal_gizli.toplulukta_mi(new.author_id, new.kulup_id) then
    raise exception 'Kulübe katılmadan kulüpte paylaşamazsın.'
      using errcode = '42501', detail = 'kulup-uyeligi-yok';
  end if;
  if new.kitle = 'alan-toplulugum'
     and not exists (
       select 1 from public.community_members cm
        where cm.profile_id = new.author_id
     ) then
    raise exception 'Alan topluluğuna katılmadan bu kitleyle paylaşamazsın.'
      using errcode = '42501', detail = 'topluluk-uyeligi-yok';
  end if;
  if new.kitle = 'resmi'
     and not exists (
       select 1 from public.social_profiles sp
        where sp.profile_id = new.author_id
          and sp.resmi_mi
     ) then
    raise exception 'Resmî kitleyle yalnız StajımVar resmî hesabı paylaşabilir.'
      using errcode = '42501', detail = 'resmi-hesap-degil';
  end if;
  /* Şirket kitlesini yalnız şirket sayfası kullanır; şirket sayfası da başka kitle kullanamaz. */
  if new.kitle = 'sirket'
     and not exists (
       select 1 from public.social_profiles sp
        where sp.profile_id = new.author_id
          and sp.sirket_id is not null
     ) then
    raise exception 'Şirket kitlesiyle yalnız şirket sayfası paylaşabilir.'
      using errcode = '42501', detail = 'sirket-sayfasi-degil';
  end if;
  if new.kitle <> 'sirket'
     and exists (
       select 1 from public.social_profiles sp
        where sp.profile_id = new.author_id
          and sp.sirket_id is not null
     ) then
    raise exception 'Şirket sayfası yalnız şirket kitlesiyle paylaşır.'
      using errcode = '42501', detail = 'sirket-kitlesi-sart';
  end if;
  return new;
end;
$$;

-- ------------------------------------------------------------- görünürlük
-- Fotoğraf, dosya, beğeni, kaydetme ve yorum kuralları da bu kapıdan geçiyor.

create or replace function sosyal_gizli.paylasim_gorunur(hedef_post uuid)
returns boolean
language sql stable security definer set search_path = 'public'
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
                or (p.kitle = 'profil' and (sosyal_gizli.ayni_mesleki_alanda(p.author_id)
                                            or sosyal_gizli.baglanti_var(p.author_id)))
                or (p.kitle = 'kulup' and sosyal_gizli.toplulukta_mi(auth.uid(), p.kulup_id))
              )
            )
          )
        )
      )
  )
$$;

-- --------------------------------------------- profil, akış ve başvuru eki

create or replace function public.sosyal_sayaclar(hedef uuid)
returns table (paylasim integer, baglanti integer, takipci integer, takip integer)
language sql stable security definer set search_path = 'public'
as $$
  select
    (select count(*)::int from public.posts p
      where p.author_id = hedef
        and p.archived_at is null
        and p.kitle <> 'kulup'
        and sosyal_gizli.paylasim_gorunur(p.id)),
    (select count(*)::int from public.connections c
      where c.durum = 'kabul' and (c.requester_id = hedef or c.addressee_id = hedef)),
    (select count(*)::int from public.takipler t where t.hedef_id = hedef),
    (select count(*)::int from public.takipler t where t.takipci_id = hedef)
  where sosyal_gizli.sosyal_gorunur(hedef)
$$;

create or replace function public.akis_paylasimlari(
  p_adet integer default 20, p_oncesi timestamptz default null)
returns table (id uuid, created_at timestamptz)
language sql stable security definer set search_path = 'public', 'pg_temp'
as $$
  select p.id, p.created_at
    from public.posts p
   where auth.uid() is not null
     and p.durum = 'hazir'
     and p.archived_at is null
     and p.kitle <> 'kulup'
     and (p_oncesi is null or p.created_at < p_oncesi)
     and sosyal_gizli.paylasim_gorunur(p.id)
     and (
       p.author_id = auth.uid()
       or p.kitle in ('resmi', 'profil')
       or (p.kitle = 'sirket' and exists (
             select 1 from public.takipler t
              where t.takipci_id = auth.uid() and t.hedef_id = p.author_id))
       or (p.kitle in ('baglantilarim', 'alan-toplulugum') and sosyal_gizli.ayni_mesleki_alanda(p.author_id))
     )
   order by p.created_at desc, p.id desc
   limit least(greatest(coalesce(p_adet, 20), 1), 50)
$$;

create or replace function sosyal_gizli.basvuru_paylasimi_gorunur(hedef_post uuid)
returns boolean
language sql stable security definer set search_path = 'public', 'pg_temp'
as $$
  select auth.uid() is not null and exists (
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
  )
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

-- Öne çıkan paylaşım profilde duruyor; kulüp paylaşımı öne çıkarılamaz.
create or replace function sosyal_gizli.profil_vitrini_kontrol()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.gorunen_yetenekler is distinct from old.gorunen_yetenekler
     and cardinality(new.gorunen_yetenekler) > 0 then
    if cardinality(new.gorunen_yetenekler) > 6 then
      raise exception 'yetenek-en-cok-6' using errcode = 'P0001';
    end if;
    if (select count(distinct y) from unnest(new.gorunen_yetenekler) y) <> cardinality(new.gorunen_yetenekler) then
      raise exception 'yetenek-tekrar' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from unnest(new.gorunen_yetenekler) y
       where not exists (
         select 1 from public.student_skills s where s.student_id = new.profile_id and s.name = y
       )
    ) then
      raise exception 'yetenek-cvde-yok' using errcode = 'P0001';
    end if;
    if exists (select 1 from unnest(new.gorunen_yetenekler) y where public.uygunsuz_metin_mi(y)) then
      raise exception 'yetenek-uygunsuz' using errcode = 'P0001';
    end if;
  end if;

  if new.one_cikan_post_id is distinct from old.one_cikan_post_id
     and new.one_cikan_post_id is not null
     and not exists (
       select 1 from public.posts p
        where p.id = new.one_cikan_post_id
          and p.author_id = new.profile_id
          and p.kitle <> 'kulup'
          and p.durum = 'hazir'
          and p.archived_at is null
          and p.yonetici_kaldirdi_at is null
     ) then
    raise exception 'one-cikan-kendi-paylasimin-olmali' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- ------------------------------------------------------------- oluşturma

create or replace function public.sosyal_paylasim_baslat(
  p_istemci_anahtari uuid, p_aciklama text default null, p_kitle text default 'baglantilarim')
returns public.posts
language plpgsql security definer set search_path = 'public'
as $$
declare
  ben        uuid := auth.uid();
  sonuc      public.posts;
  sirket_mi  boolean;
begin
  if ben is null then
    raise exception 'Oturum gerekli' using errcode = '42501';
  end if;
  if p_istemci_anahtari is null then
    raise exception 'istemci-anahtari-gerekli' using errcode = 'P0001';
  end if;
  if p_kitle is null or p_kitle not in ('baglantilarim', 'alan-toplulugum', 'profil', 'sirket') then
    raise exception 'gecersiz-kitle' using errcode = 'P0001';
  end if;

  select (s.sirket_id is not null) into sirket_mi
    from public.social_profiles s
   where s.profile_id = ben and s.username is not null;
  if sirket_mi is null then
    raise exception 'sosyal-profil-eksik' using errcode = 'P0001';
  end if;
  if sirket_mi and p_kitle <> 'sirket' then
    raise exception 'sirket-kitlesi-sart' using errcode = 'P0001';
  end if;
  if not sirket_mi and p_kitle = 'sirket' then
    raise exception 'sirket-sayfasi-degil' using errcode = 'P0001';
  end if;

  select * into sonuc
    from public.posts p
   where p.author_id = ben and p.istemci_anahtari = p_istemci_anahtari;
  if found then
    if sonuc.durum <> 'taslak' then
      raise exception 'anahtar-kullanilmis' using errcode = 'P0001';
    end if;
    return sonuc;
  end if;

  insert into public.posts (author_id, aciklama, kitle, durum, istemci_anahtari)
  values (ben, nullif(btrim(coalesce(p_aciklama, '')), ''), p_kitle, 'taslak', p_istemci_anahtari)
  returning * into sonuc;
  return sonuc;
end;
$$;

-- Kulüp paylaşımının taslağı. Fotoğraf ve tamamlama ortak akıştan
-- (sosyal_paylasim_tamamla / _iptal). Üyelik kuralı tetikleyicide.
create or replace function public.sosyal_kulup_paylasimi_baslat(
  p_istemci_anahtari uuid, p_kulup uuid, p_aciklama text default null)
returns public.posts
language plpgsql security definer set search_path = 'public'
as $$
declare
  ben   uuid := auth.uid();
  sonuc public.posts;
begin
  if ben is null then
    raise exception 'Oturum gerekli' using errcode = '42501';
  end if;
  if p_istemci_anahtari is null then
    raise exception 'istemci-anahtari-gerekli' using errcode = 'P0001';
  end if;
  if p_kulup is null then
    raise exception 'kulup-gerekli' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.social_profiles s
                  where s.profile_id = ben and s.username is not null) then
    raise exception 'sosyal-profil-eksik' using errcode = 'P0001';
  end if;

  select * into sonuc
    from public.posts p
   where p.author_id = ben and p.istemci_anahtari = p_istemci_anahtari;
  if found then
    if sonuc.durum <> 'taslak' or sonuc.kulup_id is distinct from p_kulup then
      raise exception 'anahtar-kullanilmis' using errcode = 'P0001';
    end if;
    return sonuc;
  end if;

  insert into public.posts (author_id, aciklama, kitle, kulup_id, durum, istemci_anahtari)
  values (ben, nullif(btrim(coalesce(p_aciklama, '')), ''), 'kulup', p_kulup, 'taslak', p_istemci_anahtari)
  returning * into sonuc;
  return sonuc;
end;
$$;

revoke all on function public.sosyal_kulup_paylasimi_baslat(uuid, uuid, text) from public, anon;
grant execute on function public.sosyal_kulup_paylasimi_baslat(uuid, uuid, text) to authenticated, service_role;
