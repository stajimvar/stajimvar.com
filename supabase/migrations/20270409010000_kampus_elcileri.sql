-- KAMPÜS ELÇİLERİ (28 Aralık 2026) — /kampus-elcisi
--
-- Öğrenci başvurur, yönetici kabul ederse altı karakterlik bir davet
-- kodu üretilir. Kodla gelen YENİ öğrenci hesabı bir kez sayılır; aylık
-- sıralama yönetim ekranında.
--
-- DAVET SAYMA KURALLARI (RPC'de, istemcide değil)
--   · yalnız kabul edilmiş başvurunun kodu geçer
--   · elçinin kendi hesabı sayılmaz
--   · hesap 14 günden eski ise sayılmaz (eski hesapları sonradan
--     "davet edilmiş" yapmak sıralamayı şişirirdi)
--   · bir hesap yalnız bir kez, yalnız bir elçiye sayılır (birincil anahtar)
--
-- Davet tablosunu öğrenci hiçbir yoldan okuyamıyor; kendi sayısını
-- `kampus_elcisi_durumum` veriyor, kimin davet edildiğini değil.

create table if not exists public.kampus_elci_basvurulari (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  universite text not null check (length(btrim(universite)) between 2 and 120),
  bolum text not null check (length(btrim(bolum)) between 2 and 120),
  sinif text not null
    check (sinif in ('hazirlik', '1', '2', '3', '4', '5', '6', 'yuksek-lisans', 'doktora')),
  kulupler text check (kulupler is null or length(kulupler) <= 500),
  tanitim_plani text not null check (length(btrim(tanitim_plani)) between 30 and 1500),
  sosyal_hesap text check (sosyal_hesap is null or length(sosyal_hesap) <= 200),
  status text not null default 'bekliyor' check (status in ('bekliyor', 'kabul', 'red')),
  karar_aciklamasi text check (karar_aciklamasi is null or length(karar_aciklamasi) <= 500),
  davet_kodu text unique check (davet_kodu is null or davet_kodu ~ '^[A-HJ-NP-Z2-9]{6}$'),
  karar_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kampus_elci_kabulde_kod check ((status = 'kabul') = (davet_kodu is not null))
);

/* Aynı anda tek açık ya da kabul edilmiş başvuru. Reddedilen yeniden başvurabilir. */
create unique index if not exists kampus_elci_basvurulari_tek_key
  on public.kampus_elci_basvurulari (user_id) where status in ('bekliyor', 'kabul');

create index if not exists kampus_elci_basvurulari_kuyruk_idx
  on public.kampus_elci_basvurulari (status, created_at);

drop trigger if exists kampus_elci_basvurulari_updated_at on public.kampus_elci_basvurulari;
create trigger kampus_elci_basvurulari_updated_at
  before update on public.kampus_elci_basvurulari
  for each row execute function public.sosyal_updated_at();

alter table public.kampus_elci_basvurulari enable row level security;

drop policy if exists "kendi elci basvurusunu okur" on public.kampus_elci_basvurulari;
create policy "kendi elci basvurusunu okur" on public.kampus_elci_basvurulari
  for select to authenticated using (user_id = auth.uid());

/* Öğrenci yalnız kendi adına, yalnız bekleyen ve kodsuz satır açar. */
drop policy if exists "ogrenci elci basvurusu acar" on public.kampus_elci_basvurulari;
create policy "ogrenci elci basvurusu acar" on public.kampus_elci_basvurulari
  for insert to authenticated with check (
    user_id = auth.uid()
    and status = 'bekliyor'
    and davet_kodu is null
    and karar_aciklamasi is null
    and karar_at is null
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student')
  );

drop policy if exists "elci basvurularini yonetici okur" on public.kampus_elci_basvurulari;
create policy "elci basvurularini yonetici okur" on public.kampus_elci_basvurulari
  for select to authenticated using (public.is_admin());

/* Güncelleme yalnız karar RPC'sinden: doğrudan update izni yok. */
grant select, insert on public.kampus_elci_basvurulari to authenticated;
revoke update, delete on public.kampus_elci_basvurulari from authenticated;
revoke all on public.kampus_elci_basvurulari from anon;

create table if not exists public.kampus_elci_davetleri (
  davet_edilen uuid primary key references public.profiles(id) on delete cascade,
  basvuru_id uuid not null references public.kampus_elci_basvurulari(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists kampus_elci_davetleri_basvuru_idx
  on public.kampus_elci_davetleri (basvuru_id, created_at);

alter table public.kampus_elci_davetleri enable row level security;
revoke all on public.kampus_elci_davetleri from anon, authenticated;

/* Davet kaydı. Dönen metin: kaydedildi | zaten | gecersiz | kendi | eski-hesap | ogrenci-degil */
create or replace function public.kampus_elci_davetini_kaydet(p_kod text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  basvuru public.kampus_elci_basvurulari%rowtype;
  hesap public.profiles%rowtype;
begin
  if uid is null then
    raise exception 'Giriş gerekiyor.' using errcode = '42501';
  end if;
  select * into hesap from public.profiles where id = uid;
  if not found or hesap.role <> 'student' then
    return 'ogrenci-degil';
  end if;
  select * into basvuru from public.kampus_elci_basvurulari
    where davet_kodu = upper(btrim(coalesce(p_kod, ''))) and status = 'kabul';
  if not found then
    return 'gecersiz';
  end if;
  if basvuru.user_id = uid then
    return 'kendi';
  end if;
  if hesap.created_at < now() - interval '14 days' then
    return 'eski-hesap';
  end if;
  insert into public.kampus_elci_davetleri (davet_edilen, basvuru_id)
    values (uid, basvuru.id)
    on conflict (davet_edilen) do nothing;
  if found then
    return 'kaydedildi';
  end if;
  return 'zaten';
end;
$$;

revoke all on function public.kampus_elci_davetini_kaydet(text) from public, anon;
grant execute on function public.kampus_elci_davetini_kaydet(text) to authenticated;

/* Öğrencinin kendi elçilik durumu ve davet sayıları (İstanbul ayına göre). */
create or replace function public.kampus_elcisi_durumum()
returns table (
  basvuru_id uuid,
  status text,
  universite text,
  davet_kodu text,
  karar_aciklamasi text,
  created_at timestamptz,
  bu_ay integer,
  toplam integer
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.status, b.universite, b.davet_kodu, b.karar_aciklamasi, b.created_at,
    (select count(*)::int from public.kampus_elci_davetleri d
      where d.basvuru_id = b.id
        and date_trunc('month', d.created_at at time zone 'Europe/Istanbul')
          = date_trunc('month', now() at time zone 'Europe/Istanbul')),
    (select count(*)::int from public.kampus_elci_davetleri d where d.basvuru_id = b.id)
  from public.kampus_elci_basvurulari b
  where b.user_id = auth.uid()
  order by b.created_at desc
  limit 1
$$;

revoke all on function public.kampus_elcisi_durumum() from public, anon;
grant execute on function public.kampus_elcisi_durumum() to authenticated;

/* Yönetici kararı. Kabulde kod üretilir (karışan harfler yok: I, O, 0, 1). */
create or replace function public.kampus_elci_basvurusunu_karara_bagla(
  p_basvuru_id uuid,
  p_karar text,
  p_aciklama text
)
returns public.kampus_elci_basvurulari
language plpgsql
security definer
set search_path = public
as $$
declare
  alfabe constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  kod text;
  sonuc public.kampus_elci_basvurulari%rowtype;
  deneme int := 0;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici olmak gerekiyor.' using errcode = '42501';
  end if;
  if p_karar not in ('kabul', 'red') then
    raise exception 'Geçersiz karar.' using errcode = '23514';
  end if;
  if p_karar = 'kabul' then
    loop
      deneme := deneme + 1;
      kod := '';
      for i in 1..6 loop
        kod := kod || substr(alfabe, 1 + floor(random() * length(alfabe))::int, 1);
      end loop;
      exit when not exists (select 1 from public.kampus_elci_basvurulari where davet_kodu = kod);
      if deneme > 20 then
        raise exception 'Kod üretilemedi.';
      end if;
    end loop;
  end if;
  update public.kampus_elci_basvurulari
    set status = p_karar,
        davet_kodu = case when p_karar = 'kabul' then kod else null end,
        karar_aciklamasi = nullif(btrim(coalesce(p_aciklama, '')), ''),
        karar_at = now()
    where id = p_basvuru_id and status = 'bekliyor'
    returning * into sonuc;
  if not found then
    raise exception 'Bekleyen başvuru bulunamadı.' using errcode = 'P0001';
  end if;
  return sonuc;
end;
$$;

revoke all on function public.kampus_elci_basvurusunu_karara_bagla(uuid, text, text) from public, anon;
grant execute on function public.kampus_elci_basvurusunu_karara_bagla(uuid, text, text) to authenticated;

/* Yönetim listesi: başvurular, başvuranın adı ve e-postası, davet sayıları. */
create or replace function public.kampus_elci_listesi()
returns table (
  basvuru_id uuid,
  ad text,
  eposta text,
  universite text,
  bolum text,
  sinif text,
  kulupler text,
  tanitim_plani text,
  sosyal_hesap text,
  status text,
  davet_kodu text,
  created_at timestamptz,
  bu_ay integer,
  toplam integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici olmak gerekiyor.' using errcode = '42501';
  end if;
  return query
    select b.id, p.full_name, p.email, b.universite, b.bolum, b.sinif, b.kulupler,
      b.tanitim_plani, b.sosyal_hesap, b.status, b.davet_kodu, b.created_at,
      (select count(*)::int from public.kampus_elci_davetleri d
        where d.basvuru_id = b.id
          and date_trunc('month', d.created_at at time zone 'Europe/Istanbul')
            = date_trunc('month', now() at time zone 'Europe/Istanbul')),
      (select count(*)::int from public.kampus_elci_davetleri d where d.basvuru_id = b.id)
    from public.kampus_elci_basvurulari b
    join public.profiles p on p.id = b.user_id
    order by (b.status = 'bekliyor') desc, b.created_at desc;
end;
$$;

revoke all on function public.kampus_elci_listesi() from public, anon;
grant execute on function public.kampus_elci_listesi() to authenticated;
