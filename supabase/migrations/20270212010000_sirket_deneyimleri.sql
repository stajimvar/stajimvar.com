/*
  ŞİRKET DENEYİMLERİ (6 Aralık 2026, şirket profili üçüncü parça)

  Öğrenciler ve eski stajyerler şirket hakkındaki deneyimlerini
  paylaşıyor: 1–5 puan, başlık, deneyim metni, isteğe bağlı staj süreci
  değerlendirmesi. /sirket/<slug> Çalışan Deneyimleri sekmesinde
  görünüyor.

  KURALLAR
  - Yalnız ÖĞRENCİ hesabı yazabiliyor (student_profiles satırı), şirket
    başına bir deneyim, şirketin üyesi kendi şirketine yazamıyor.
  - Her deneyim YÖNETİCİ ONAYINDAN sonra yayına çıkıyor (durum
    'beklemede' ile başlıyor). Yazar düzenlerse yeniden incelemeye düşüyor.
  - YAYINDA İSİM YOK: herkese açık okuma bir RPC'den geçiyor ve yazar
    kimliği hiç dönmüyor. Öğrenci şirketin tepkisinden korunuyor. Tabloyu
    doğrudan yalnız yazar (kendi satırı) ve yönetici okuyabiliyor.
  - Şikâyet: oturum açmış herkes yayındaki bir deneyimi bir kez
    şikâyet edebiliyor, şikâyetleri yalnız yönetici görüyor.
  - Yönetici kararı (yayınla / reddet, gerekçeli) RPC ile, karar o
    deneyimin şikâyetlerini de kapatıyor.

  GERİ ALMA
    drop table if exists public.sirket_deneyim_sikayetleri, public.sirket_deneyimleri
    ve aşağıdaki işlevler (ogrenci_hesabi_mi, sirket_deneyimi_yayinda_mi,
    sirket_deneyimi_duzenlendi, sirket_deneyimleri_listele,
    yonetim_sirket_deneyimleri, yonetim_sirket_deneyimi_karari)
*/

create table if not exists public.sirket_deneyimleri (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies(id) on delete cascade,
  yazar_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  iliski        text not null,
  pozisyon      text,
  yil           smallint,
  puan          smallint not null,
  baslik        text not null,
  metin         text not null,
  surec         text,
  durum         text not null default 'beklemede',
  red_notu      text,
  incelendi_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint sirket_deneyimleri_tek unique (company_id, yazar_id),
  constraint sirket_deneyimleri_iliski check (iliski in ('stajyer', 'eski_stajyer', 'mulakat')),
  constraint sirket_deneyimleri_puan check (puan between 1 and 5),
  constraint sirket_deneyimleri_yil check (yil is null or yil between 2000 and 2100),
  constraint sirket_deneyimleri_pozisyon check (pozisyon is null or char_length(btrim(pozisyon)) between 2 and 80),
  constraint sirket_deneyimleri_baslik check (char_length(btrim(baslik)) between 5 and 100),
  constraint sirket_deneyimleri_metin check (char_length(btrim(metin)) between 30 and 2000),
  constraint sirket_deneyimleri_surec check (surec is null or char_length(btrim(surec)) between 10 and 1000),
  constraint sirket_deneyimleri_durum check (durum in ('beklemede', 'yayinda', 'reddedildi')),
  constraint sirket_deneyimleri_red_notu check (red_notu is null or char_length(red_notu) <= 500)
);

create index if not exists sirket_deneyimleri_sirket_durum on public.sirket_deneyimleri (company_id, durum, created_at desc);
create index if not exists sirket_deneyimleri_bekleyen on public.sirket_deneyimleri (created_at) where durum = 'beklemede';

alter table public.sirket_deneyimleri enable row level security;

create or replace function public.ogrenci_hesabi_mi()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select public.app_role() = 'student'
     and exists (select 1 from public.student_profiles where id = auth.uid());
$$;

revoke all on function public.ogrenci_hesabi_mi() from public, anon;
grant execute on function public.ogrenci_hesabi_mi() to authenticated;

drop policy if exists "yazar kendi deneyimini okur" on public.sirket_deneyimleri;
create policy "yazar kendi deneyimini okur"
  on public.sirket_deneyimleri for select to authenticated
  using (yazar_id = auth.uid() or public.is_admin());

drop policy if exists "ogrenci deneyim yazar" on public.sirket_deneyimleri;
create policy "ogrenci deneyim yazar"
  on public.sirket_deneyimleri for insert to authenticated
  with check (
    yazar_id = auth.uid()
    and durum = 'beklemede'
    and public.ogrenci_hesabi_mi()
    and not public.is_company_member(company_id)
  );

drop policy if exists "yazar kendi deneyimini gunceller" on public.sirket_deneyimleri;
create policy "yazar kendi deneyimini gunceller"
  on public.sirket_deneyimleri for update to authenticated
  using (yazar_id = auth.uid())
  with check (yazar_id = auth.uid());

drop policy if exists "yazar ya da yonetici deneyimi siler" on public.sirket_deneyimleri;
create policy "yazar ya da yonetici deneyimi siler"
  on public.sirket_deneyimleri for delete to authenticated
  using (yazar_id = auth.uid() or public.is_admin());

revoke all on public.sirket_deneyimleri from anon, authenticated;
grant select on public.sirket_deneyimleri to authenticated;
grant insert (company_id, iliski, pozisyon, yil, puan, baslik, metin, surec) on public.sirket_deneyimleri to authenticated;
grant update (iliski, pozisyon, yil, puan, baslik, metin, surec) on public.sirket_deneyimleri to authenticated;
grant delete on public.sirket_deneyimleri to authenticated;

/* Yazar düzenleyince yeniden incelemeye düşüyor (yayındaki metin onaysız değişmesin). */
create or replace function public.sirket_deneyimi_duzenlendi()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (new.iliski, new.pozisyon, new.yil, new.puan, new.baslik, new.metin, new.surec)
     is distinct from (old.iliski, old.pozisyon, old.yil, old.puan, old.baslik, old.metin, old.surec) then
    new.durum := 'beklemede';
    new.red_notu := null;
    new.incelendi_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists sirket_deneyimi_duzenlendi_tg on public.sirket_deneyimleri;
create trigger sirket_deneyimi_duzenlendi_tg
  before update on public.sirket_deneyimleri
  for each row execute function public.sirket_deneyimi_duzenlendi();

/* ------------------------------------------------------------ şikâyet */

/*
  Şikâyet eden kişi deneyimin yazarı değil, yani tablo politikası ona
  satırı göstermiyor. Politikanın içindeki alt sorgu da RLS'e tabi olduğu
  için "yayında mı" sorusu her zaman boş dönüyor ve HER şikâyet
  reddediliyordu. Soru bu işlevde soruluyor (security definer), yalnız
  evet/hayır dönüyor, satır içeriği dışarı çıkmıyor.
*/
create or replace function public.sirket_deneyimi_yayinda_mi(p_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.sirket_deneyimleri where id = p_id and durum = 'yayinda');
$$;

revoke all on function public.sirket_deneyimi_yayinda_mi(uuid) from public, anon;
grant execute on function public.sirket_deneyimi_yayinda_mi(uuid) to authenticated;

create table if not exists public.sirket_deneyim_sikayetleri (
  id           uuid primary key default gen_random_uuid(),
  deneyim_id   uuid not null references public.sirket_deneyimleri(id) on delete cascade,
  bildiren_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  neden        text not null,
  aciklama     text,
  kapandi      boolean not null default false,
  created_at   timestamptz not null default now(),
  constraint sirket_deneyim_sikayetleri_tek unique (deneyim_id, bildiren_id),
  constraint sirket_deneyim_sikayetleri_neden check (neden in ('yaniltici', 'hakaret', 'kisisel_bilgi', 'alakasiz', 'diger')),
  constraint sirket_deneyim_sikayetleri_aciklama check (aciklama is null or char_length(aciklama) <= 500)
);

alter table public.sirket_deneyim_sikayetleri enable row level security;

drop policy if exists "yonetici sikayetleri okur" on public.sirket_deneyim_sikayetleri;
create policy "yonetici sikayetleri okur"
  on public.sirket_deneyim_sikayetleri for select to authenticated
  using (public.is_admin());

drop policy if exists "oturum yayindaki deneyimi sikayet eder" on public.sirket_deneyim_sikayetleri;
create policy "oturum yayindaki deneyimi sikayet eder"
  on public.sirket_deneyim_sikayetleri for insert to authenticated
  with check (
    bildiren_id = auth.uid()
    and kapandi = false
    and public.sirket_deneyimi_yayinda_mi(deneyim_id)
  );

revoke all on public.sirket_deneyim_sikayetleri from anon, authenticated;
grant select on public.sirket_deneyim_sikayetleri to authenticated;
grant insert (deneyim_id, neden, aciklama) on public.sirket_deneyim_sikayetleri to authenticated;

/* ------------------------------------------------- herkese açık okuma */

/* Yayındaki deneyimler + özet. Yazar kimliği DÖNMÜYOR. */
create or replace function public.sirket_deneyimleri_listele(p_sirket uuid)
returns jsonb
language sql stable security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'ozet', (
      select jsonb_build_object('adet', count(*), 'ortalama', round(avg(puan)::numeric, 1))
      from public.sirket_deneyimleri where company_id = p_sirket and durum = 'yayinda'
    ),
    'deneyimler', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'iliski', d.iliski, 'pozisyon', d.pozisyon, 'yil', d.yil, 'puan', d.puan,
        'baslik', d.baslik, 'metin', d.metin, 'surec', d.surec, 'tarih', d.created_at
      ) order by d.created_at desc)
      from public.sirket_deneyimleri d
      where d.company_id = p_sirket and d.durum = 'yayinda'
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.sirket_deneyimleri_listele(uuid) from public, anon;
grant execute on function public.sirket_deneyimleri_listele(uuid) to anon, authenticated;

/* --------------------------------------------------------- yönetici */

create or replace function public.yonetim_sirket_deneyimleri()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(x order by x->>'tarih')
    from (
      select jsonb_build_object(
        'id', d.id, 'sirket', c.name, 'sirketSlug', c.slug, 'durum', d.durum, 'iliski', d.iliski,
        'pozisyon', d.pozisyon, 'yil', d.yil, 'puan', d.puan, 'baslik', d.baslik, 'metin', d.metin,
        'surec', d.surec, 'tarih', d.created_at, 'guncel', d.updated_at,
        'sikayetler', coalesce((
          select jsonb_agg(jsonb_build_object('neden', s.neden, 'aciklama', s.aciklama, 'tarih', s.created_at))
          from public.sirket_deneyim_sikayetleri s where s.deneyim_id = d.id and not s.kapandi
        ), '[]'::jsonb)
      ) as x
      from public.sirket_deneyimleri d
      join public.companies c on c.id = d.company_id
      where d.durum = 'beklemede'
         or exists (select 1 from public.sirket_deneyim_sikayetleri s where s.deneyim_id = d.id and not s.kapandi)
    ) t
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.yonetim_sirket_deneyimleri() from public, anon;
grant execute on function public.yonetim_sirket_deneyimleri() to authenticated;

/*
  Karar, yöneticinin EKRANDA GÖRDÜĞÜ sürüme bağlı (p_guncel = updated_at).
  Yönetici okurken yazar metni değiştirirse eski metne verilen "yayınla"
  yeni, okunmamış metni yayına çıkarırdı. Sürüm tutmazsa karar
  uygulanmıyor ve yönetici listeyi yenilemeye çağrılıyor.
*/
create or replace function public.yonetim_sirket_deneyimi_karari(p_id uuid, p_karar text, p_guncel timestamptz, p_not text default null)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Yetkisiz' using errcode = '42501';
  end if;
  if p_karar not in ('yayinla', 'reddet') then
    raise exception 'Geçersiz karar' using errcode = '22023';
  end if;
  /* Yönetici kararı içeriği değiştirmiyor, düzenleme tetikleyicisi durumu geri çevirmiyor. */
  update public.sirket_deneyimleri
     set durum = case when p_karar = 'yayinla' then 'yayinda' else 'reddedildi' end,
         red_notu = case when p_karar = 'reddet' then nullif(btrim(coalesce(p_not, '')), '') end,
         incelendi_at = now()
   where id = p_id and updated_at = p_guncel;
  if not found then
    if exists (select 1 from public.sirket_deneyimleri where id = p_id) then
      raise exception 'Deneyim siz incelerken değişti; listeyi yenileyip yeniden okuyun' using errcode = '40001';
    end if;
    raise exception 'Deneyim bulunamadı' using errcode = 'P0002';
  end if;
  update public.sirket_deneyim_sikayetleri set kapandi = true where deneyim_id = p_id and not kapandi;
end;
$$;

revoke all on function public.yonetim_sirket_deneyimi_karari(uuid, text, timestamptz, text) from public, anon;
grant execute on function public.yonetim_sirket_deneyimi_karari(uuid, text, timestamptz, text) to authenticated;
