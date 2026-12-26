-- KURUCU ÜYE ROZETİ (19 Aralık 2026, kullanıcı kararı)
--
-- Her sektör kulübüne (alan topluluğu, community_members) katılan İLK 50
-- öğrenci "Kurucu Üye" rozeti alıyor.
--
--   · KALICI: rozet katılma anında yazılıyor ve kişi kulüpten ayrılsa da
--     duruyor. Sıra kaymıyor — 51. kişi, biri ayrıldı diye kurucu olmuyor.
--     ("İlk 50" bir an'ın kaydı; mevcut üye sırasından hesaplansaydı rozet
--     el değiştirirdi.)
--   · Yalnız öğrenci: şirket sayfası ve resmî hesap kontenjan yemiyor.
--   · Yazan TETİKLEYİCİ: katılma iki RPC'den geçiyor; ikisini de kapsıyor.
--     Aynı kulübe eşzamanlı katılım danışma kilidiyle sıraya giriyor, 50
--     aşılmıyor (unique (sector_id, sira) ikinci güvence).
--   · GÖRÜNÜRLÜK ÜYELİKLE AYNI: kişinin kendisi ve o kulübün üyeleri görür
--     ("uyelik okunur" ile aynı ifade). Üye olmayan kimin kurucu olduğunu
--     tarayamaz.
--   · Mevcut üyeler katılma sırasıyla geriye dönük yazılıyor (canlıda 2).

create table if not exists public.kurucu_uyeler (
  sector_id  uuid not null references public.sectors(id) on delete cascade,
  profile_id uuid not null references public.social_profiles(profile_id) on delete cascade,
  sira       integer not null check (sira between 1 and 50),
  verildi_at timestamptz not null default now(),
  primary key (sector_id, profile_id),
  unique (sector_id, sira)
);

create index if not exists kurucu_uyeler_profil_idx on public.kurucu_uyeler (profile_id);

comment on table public.kurucu_uyeler is
  'Sektör kulübünün ilk 50 öğrenci üyesi (kalıcı rozet). Tetikleyici yazar; görünürlük community_members ile aynı.';

alter table public.kurucu_uyeler enable row level security;

drop policy if exists "kurucu rozeti okunur" on public.kurucu_uyeler;
create policy "kurucu rozeti okunur" on public.kurucu_uyeler
  for select to authenticated
  using (
    profile_id = auth.uid()
    or sosyal_gizli.toplulukta_mi(auth.uid(), sector_id)
  );

revoke all on public.kurucu_uyeler from anon, authenticated;
grant select on public.kurucu_uyeler to authenticated;

create or replace function sosyal_gizli.kurucu_rozeti_ver()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  verilen integer;
begin
  -- Şirket sayfası ve resmî hesap kontenjan dışı.
  if exists (
    select 1 from public.social_profiles s
     where s.profile_id = new.profile_id
       and (s.sirket_id is not null or coalesce(s.resmi_mi, false))
  ) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('kurucu-uye:' || new.sector_id::text));

  if exists (
    select 1 from public.kurucu_uyeler k
     where k.sector_id = new.sector_id and k.profile_id = new.profile_id
  ) then
    return new;  -- ayrılıp dönen kurucu: rozet zaten var
  end if;

  select count(*) into verilen from public.kurucu_uyeler k where k.sector_id = new.sector_id;
  if verilen < 50 then
    insert into public.kurucu_uyeler (sector_id, profile_id, sira)
    values (new.sector_id, new.profile_id, verilen + 1)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke all on function sosyal_gizli.kurucu_rozeti_ver() from public, anon, authenticated;

drop trigger if exists community_members_kurucu_rozeti on public.community_members;
create trigger community_members_kurucu_rozeti
  after insert on public.community_members
  for each row execute function sosyal_gizli.kurucu_rozeti_ver();

-- Geriye dönük: mevcut öğrenci üyeler katılma sırasıyla (eşitlikte kimlik).
insert into public.kurucu_uyeler (sector_id, profile_id, sira, verildi_at)
select sector_id, profile_id, sira, katilma_ani
  from (
    select cm.sector_id, cm.profile_id, cm.katilma_ani,
           row_number() over (partition by cm.sector_id order by cm.katilma_ani, cm.profile_id)::int as sira
      from public.community_members cm
      join public.social_profiles s on s.profile_id = cm.profile_id
     where s.sirket_id is null and not coalesce(s.resmi_mi, false)
  ) x
 where sira <= 50
on conflict do nothing;

-- Kulüp listesi için: çağıranın kurucu olduğu kulüpler ve uygun kulübünde
-- kontenjanın açık olup olmadığı (sayı verilmiyor; üye sayısı üye olmayana
-- kapalı, kalan kontenjan sayısı onu dolaylı açardı).
create or replace function public.kurucu_durumum()
returns table (sector_id uuid, kurucu_miyim boolean, kontenjan_acik boolean)
language sql
stable
security definer
set search_path = public
as $$
  select s.id,
         exists (select 1 from public.kurucu_uyeler k where k.sector_id = s.id and k.profile_id = auth.uid()),
         (select count(*) from public.kurucu_uyeler k where k.sector_id = s.id) < 50
    from public.sectors s
   where s.aktif
     and auth.uid() is not null
$$;

-- Supabase varsayılan yetkisi anon'a da veriyor; açıkça geri alınıyor (bkz. 20270125010000).
revoke all on function public.kurucu_durumum() from public, anon;
grant execute on function public.kurucu_durumum() to authenticated;
