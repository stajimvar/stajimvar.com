-- KULÜPTE YENİ HAREKET SAYACI
--
-- Kullanıcı kararı (28 Aralık 2026): Topluluk'taki "Kulüplerim" listesinde,
-- son bakıştan beri başkalarının yazdığı gönderi ve yorum sayısı görünsün.
--
-- Son bakış anı community_members'a YAZILMIYOR: o tabloyu kulübün öteki
-- üyeleri okuyabiliyor, kimin ne zaman baktığı görünürdü. Bu tabloya kimsenin
-- doğrudan erişimi yok; yalnız aşağıdaki iki işlev kendi satırıyla çalışıyor.

create table if not exists public.kulup_bakislari (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  sector_id  uuid not null references public.sectors (id) on delete cascade,
  bakis_ani  timestamptz not null default now(),
  primary key (profile_id, sector_id)
);
create index if not exists kulup_bakislari_sector_idx on public.kulup_bakislari (sector_id);

alter table public.kulup_bakislari enable row level security;
revoke all on public.kulup_bakislari from public, anon, authenticated;

-- Üye olduğum kulüpler ve yeni hareket sayısı. En çok 10 sayılıyor: ekranda
-- 9'dan sonrası "9+", fazlasını saymak boşuna iş.
create or replace function public.kulup_hareketleri()
returns table (sector_id uuid, adet integer)
language sql
stable
security definer
set search_path = public
as $$
  select cm.sector_id,
         (select count(*)::int from (
            (select 1
               from public.posts p
              where p.kulup_id = cm.sector_id
                and p.archived_at is null
                and p.created_at > son.ani
                and p.author_id <> cm.profile_id
                and sosyal_gizli.paylasim_gorunur(p.id)
                and not sosyal_gizli.engelli_mi(p.author_id)
              limit 10)
            union all
            (select 1
               from public.posts p
               join public.post_comments c on c.post_id = p.id
              where p.kulup_id = cm.sector_id
                and p.archived_at is null
                and c.created_at > son.ani
                and c.author_id <> cm.profile_id
                and sosyal_gizli.paylasim_gorunur(p.id)
                and not sosyal_gizli.engelli_mi(p.author_id)
                and not sosyal_gizli.engelli_mi(c.author_id)
              limit 10)
            limit 10
         ) h)
    from public.community_members cm
    left join public.kulup_bakislari kb
      on kb.profile_id = cm.profile_id and kb.sector_id = cm.sector_id
    -- Ayrılıp yeniden katılan, yokken yazılanları "yeni" görmesin.
    cross join lateral (select greatest(cm.katilma_ani, kb.bakis_ani) as ani) son
   where cm.profile_id = auth.uid()
$$;

create or replace function public.kulup_bakildi(p_sector_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.kulup_bakislari as kb (profile_id, sector_id, bakis_ani)
  select cm.profile_id, cm.sector_id, now()
    from public.community_members cm
   where cm.profile_id = auth.uid() and cm.sector_id = p_sector_id
  on conflict (profile_id, sector_id) do update set bakis_ani = excluded.bakis_ani
$$;

revoke all on function public.kulup_hareketleri() from public, anon;
revoke all on function public.kulup_bakildi(uuid) from public, anon;
grant execute on function public.kulup_hareketleri() to authenticated;
grant execute on function public.kulup_bakildi(uuid) to authenticated;
