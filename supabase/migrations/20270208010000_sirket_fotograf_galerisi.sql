/*
  ŞİRKET FOTOĞRAF GALERİSİ (5 Aralık 2026, şirket profili ikinci parça)

  Şirket ofis, çalışma ortamı, ekip ve etkinlik fotoğraflarını
  yükleyebiliyor, /sirket/<slug> sayfasının Fotoğraflar sekmesinde
  herkese görünüyor.

  KİM NE YAPIYOR
  - Okuma: herkes (anon dahil) — şirket sayfası herkese açık.
  - Yükleme, açıklama değiştirme, silme: YALNIZ o şirketin üyesi
    (is_company_member, companies satır kuralıyla aynı işlev).
  - Yönetici silebiliyor (uygunsuz içerik).

  DEPOLAMA
  Kova `sirket-galerisi` herkese açık (logos gibi): görseller şirketin
  kendi tanıtımı. Yol `<company_id>/<dosya>`, yazma/silme politikası ilk
  klasörün üyesi olunan şirket olmasını istiyor. Satırdaki yol da aynı
  şirket klasöründe olmak zorunda (başka şirketin dosyasını kendi
  galerisine bağlayamaz).

  SINIRLAR: dosya 2 MB, JPEG/PNG/WEBP, şirket başına en fazla 12 fotoğraf
  (tetikleyici), açıklama 1–140 karakter.

  GERİ ALMA
    drop table if exists public.sirket_fotograflari
    delete from storage.buckets where id = 'sirket-galerisi'  (önce nesneler)
*/

create table if not exists public.sirket_fotograflari (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  dosya_yolu  text not null unique,
  aciklama    text,
  sira        smallint not null default 0,
  yukleyen    uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  constraint sirket_fotograflari_yol_kilidi
    check (dosya_yolu like company_id::text || '/%' and dosya_yolu !~ '\.\.'),
  constraint sirket_fotograflari_aciklama
    check (aciklama is null or char_length(btrim(aciklama)) between 1 and 140)
);

create index if not exists sirket_fotograflari_sirket_sira
  on public.sirket_fotograflari (company_id, sira, created_at);

alter table public.sirket_fotograflari enable row level security;

drop policy if exists "sirket fotograflari herkese acik" on public.sirket_fotograflari;
create policy "sirket fotograflari herkese acik"
  on public.sirket_fotograflari for select to anon, authenticated
  using (true);

drop policy if exists "uye sirket fotografi ekler" on public.sirket_fotograflari;
create policy "uye sirket fotografi ekler"
  on public.sirket_fotograflari for insert to authenticated
  with check (public.is_company_member(company_id));

drop policy if exists "uye sirket fotografini gunceller" on public.sirket_fotograflari;
create policy "uye sirket fotografini gunceller"
  on public.sirket_fotograflari for update to authenticated
  using (public.is_company_member(company_id))
  with check (public.is_company_member(company_id));

drop policy if exists "uye ya da yonetici sirket fotografini siler" on public.sirket_fotograflari;
create policy "uye ya da yonetici sirket fotografini siler"
  on public.sirket_fotograflari for delete to authenticated
  using (public.is_company_member(company_id) or public.is_admin());

revoke all on public.sirket_fotograflari from anon, authenticated;
grant select on public.sirket_fotograflari to anon, authenticated;
grant insert (company_id, dosya_yolu, aciklama, sira) on public.sirket_fotograflari to authenticated;
grant update (aciklama, sira) on public.sirket_fotograflari to authenticated;
grant delete on public.sirket_fotograflari to authenticated;

/* Şirket başına en fazla 12 fotoğraf. */
create or replace function public.sirket_fotograf_siniri()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.company_id::text, 0));
  if (select count(*) from public.sirket_fotograflari where company_id = new.company_id) >= 12 then
    raise exception 'Bir şirket en fazla 12 fotoğraf ekleyebilir.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists sirket_fotograf_siniri_tg on public.sirket_fotograflari;
create trigger sirket_fotograf_siniri_tg
  before insert on public.sirket_fotograflari
  for each row execute function public.sirket_fotograf_siniri();

/* ------------------------------------------------------------ depolama */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sirket-galerisi', 'sirket-galerisi', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

/* İlk klasör bir şirket kimliği ve yükleyen o şirketin üyesi. */
create or replace function public.sirket_galeri_klasoru_uye_mi(nesne text)
returns boolean
language sql stable
set search_path = public, pg_temp
as $$
  select case
    when (storage.foldername(nesne))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.is_company_member(((storage.foldername(nesne))[1])::uuid)
    else false
  end;
$$;

drop policy if exists "sirket galerisi uye yukler" on storage.objects;
create policy "sirket galerisi uye yukler"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'sirket-galerisi' and public.sirket_galeri_klasoru_uye_mi(name));

drop policy if exists "sirket galerisi uye siler" on storage.objects;
create policy "sirket galerisi uye siler"
  on storage.objects for delete to authenticated
  using (bucket_id = 'sirket-galerisi' and (public.sirket_galeri_klasoru_uye_mi(name) or public.is_admin()));
