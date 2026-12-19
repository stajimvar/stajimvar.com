/*
  PAYLAŞIM YORUMLARI (19 Aralık 2026, kullanıcı kararı: "Facebook gibi")

  · Paylaşımı GÖREBİLEN herkes yorum yapar (aynı tek kapı:
    sosyal_gizli.paylasim_gorunur). Engel iki yönlü: engelli olanlar
    birbirinin paylaşımına yorum yapamaz, birbirinin yorumunu görmez.
  · Yanıt TEK SEVİYE: yanıtın yanıtı yok; arayüz aynı üst yoruma yazıyor.
  · Yorum ve yanıt beğenilir (kalp); sayı görünür, beğenenin kimliği
    görünmez (paylaşım beğenisiyle aynı ilke, 20260925020000).
  · Silme: yorumun sahibi ya da paylaşımın sahibi. Düzenleme yok.
  · Bildirim: paylaşımına yorum, yorumuna yanıt, yorumuna beğeni.
  · Metin 1..500 karakter.
*/

create table public.post_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  parent_id   uuid references public.post_comments(id) on delete cascade,
  metin       text not null check (char_length(btrim(metin)) between 1 and 500),
  created_at  timestamptz not null default now()
);

create index post_comments_post_idx on public.post_comments (post_id, created_at);
create index post_comments_parent_idx on public.post_comments (parent_id) where parent_id is not null;
create index post_comments_author_idx on public.post_comments (author_id);

create table public.comment_likes (
  comment_id  uuid not null references public.post_comments(id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index comment_likes_user_idx on public.comment_likes (user_id);

alter table public.post_comments enable row level security;
alter table public.comment_likes enable row level security;

/* --------------------------------------------------------------- kapılar */

/* Yanıt tek seviye ve aynı paylaşımda; yanıtlanan kişiyle engel yok. */
create or replace function sosyal_gizli.yorum_kontrol()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  ust public.post_comments;
begin
  if NEW.parent_id is not null then
    select * into ust from public.post_comments where id = NEW.parent_id;
    if not found or ust.post_id <> NEW.post_id then
      raise exception 'yanit-gecersiz' using errcode = 'P0001';
    end if;
    if ust.parent_id is not null then
      raise exception 'yanit-tek-seviye' using errcode = 'P0001';
    end if;
    if sosyal_gizli.engelli_mi(ust.author_id) then
      raise exception 'yanit-gecersiz' using errcode = 'P0001';
    end if;
  end if;
  NEW.metin := btrim(NEW.metin);
  return NEW;
end;
$$;

create trigger yorum_kontrol_tg
  before insert on public.post_comments
  for each row execute function sosyal_gizli.yorum_kontrol();

create policy "gorunen paylasima yorum" on public.post_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and sosyal_gizli.paylasim_gorunur(post_id)
    and not sosyal_gizli.engelli_mi(sosyal_gizli.paylasim_sahibi(post_id))
  );

create policy "yorumlar okunur" on public.post_comments
  for select to authenticated
  using (
    author_id = auth.uid()
    or (sosyal_gizli.paylasim_gorunur(post_id) and not sosyal_gizli.engelli_mi(author_id))
  );

create policy "yorumu sahibi ya da paylasim sahibi siler" on public.post_comments
  for delete to authenticated
  using (author_id = auth.uid() or sosyal_gizli.paylasim_sahibi(post_id) = auth.uid());

create policy "gorunen yorumu begenir" on public.comment_likes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.post_comments c
       where c.id = comment_id
         and sosyal_gizli.paylasim_gorunur(c.post_id)
         and not sosyal_gizli.engelli_mi(c.author_id)
    )
  );

create policy "yorum begenisi yalniz sahibine okunur" on public.comment_likes
  for select to authenticated
  using (user_id = auth.uid());

create policy "yorum begenisini sahibi kaldirir" on public.comment_likes
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.post_comments from anon, authenticated;
revoke all on public.comment_likes from anon, authenticated;
grant select, delete on public.post_comments to authenticated;
grant insert (post_id, parent_id, metin) on public.post_comments to authenticated;
grant select, delete on public.comment_likes to authenticated;
grant insert (comment_id) on public.comment_likes to authenticated;

/* ------------------------------------------------------------- okumalar */

/*
  Bir paylaşımın yorumları, yazar adı/fotoğrafı ve beğeni bilgisiyle tek
  çağrıda. Paylaşımı göremeyen boş liste alır; engelli kişilerin yorumları
  gelmez. Beğenenlerin kimliği verilmez, yalnız sayı ve "ben beğendim mi".
*/
create or replace function public.paylasim_yorumlari(p_post uuid)
returns table (
  id uuid,
  parent_id uuid,
  author_id uuid,
  metin text,
  created_at timestamptz,
  kullanici_adi text,
  gorunen_ad text,
  avatar_path text,
  begeni_adedi integer,
  begendim boolean,
  silebilir boolean
)
language sql stable security definer set search_path = public
as $$
  select
    c.id, c.parent_id, c.author_id, c.metin, c.created_at,
    sp.username, sp.gorunen_ad, sp.avatar_path,
    (select count(*)::int from public.comment_likes l where l.comment_id = c.id),
    exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.user_id = auth.uid()),
    (c.author_id = auth.uid() or sosyal_gizli.paylasim_sahibi(c.post_id) = auth.uid())
  from public.post_comments c
  left join public.social_profiles sp on sp.profile_id = c.author_id
  where c.post_id = p_post
    and auth.uid() is not null
    and sosyal_gizli.paylasim_gorunur(p_post)
    and not sosyal_gizli.engelli_mi(c.author_id)
  order by c.created_at, c.id
$$;

/* Akış kartlarındaki yorum sayısı; görünmeyen paylaşım satır vermez. */
create or replace function public.paylasim_yorum_sayilari(p_postlar uuid[])
returns table (post_id uuid, adet integer)
language sql stable security definer set search_path = public
as $$
  select p.id, (
    select count(*)::int from public.post_comments c
     where c.post_id = p.id and not sosyal_gizli.engelli_mi(c.author_id)
  )
  from unnest(p_postlar[1:100]) as u(id)
  join public.posts p on p.id = u.id
  where auth.uid() is not null and sosyal_gizli.paylasim_gorunur(p.id)
$$;

revoke all on function public.paylasim_yorumlari(uuid) from public, anon;
revoke all on function public.paylasim_yorum_sayilari(uuid[]) from public, anon;
grant execute on function public.paylasim_yorumlari(uuid) to authenticated;
grant execute on function public.paylasim_yorum_sayilari(uuid[]) to authenticated;
revoke all on function sosyal_gizli.yorum_kontrol() from public, anon, authenticated;

/* ------------------------------------------------------------ bildirimler */

create or replace function sosyal_gizli.yorum_bildirimi()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  yazar uuid;
  ust_yazar uuid;
  ozet text := left(NEW.metin, 120);
begin
  select p.author_id into yazar from public.posts p where p.id = NEW.post_id;

  if NEW.parent_id is not null then
    select c.author_id into ust_yazar from public.post_comments c where c.id = NEW.parent_id;
    if ust_yazar is not null and ust_yazar <> NEW.author_id then
      perform sosyal_gizli.bildirim_yaz(
        ust_yazar, 'yorum_yanit',
        sosyal_gizli.bildirim_adi(NEW.author_id) || ' yorumuna yanıt verdi',
        ozet, '/paylasim/' || NEW.post_id, 'yanit:' || NEW.id || ':' || NEW.author_id
      );
    end if;
  end if;

  if yazar is not null and yazar <> NEW.author_id and yazar is distinct from ust_yazar then
    perform sosyal_gizli.bildirim_yaz(
      yazar, 'paylasim_yorum',
      sosyal_gizli.bildirim_adi(NEW.author_id) || ' paylaşımına yorum yaptı',
      ozet, '/paylasim/' || NEW.post_id, 'yorum:' || NEW.id || ':' || NEW.author_id
    );
  end if;
  return NEW;
end;
$$;

create trigger yorum_bildirimi_tg
  after insert on public.post_comments
  for each row execute function sosyal_gizli.yorum_bildirimi();

create or replace function sosyal_gizli.yorum_begeni_bildirimi()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  c public.post_comments;
begin
  select * into c from public.post_comments where id = NEW.comment_id;
  if not found or c.author_id = NEW.user_id then
    return NEW;
  end if;
  perform sosyal_gizli.bildirim_yaz(
    c.author_id, 'yorum_begeni',
    sosyal_gizli.bildirim_adi(NEW.user_id) || ' yorumunu beğendi',
    left(c.metin, 120), '/paylasim/' || c.post_id,
    'yorumbegeni:' || NEW.comment_id || ':' || NEW.user_id
  );
  return NEW;
end;
$$;

create trigger yorum_begeni_bildirimi_tg
  after insert on public.comment_likes
  for each row execute function sosyal_gizli.yorum_begeni_bildirimi();

revoke all on function sosyal_gizli.yorum_bildirimi() from public, anon, authenticated;
revoke all on function sosyal_gizli.yorum_begeni_bildirimi() from public, anon, authenticated;
