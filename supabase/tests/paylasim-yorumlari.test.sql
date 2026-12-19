-- PAYLAŞIM YORUMLARI — GERÇEK ROLLERLE (20270328010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.
-- A paylaşım sahibi; B A'nın bağlantısı (paylaşımı görür); C ilgisiz.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists pyt;

create or replace function pyt.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function pyt.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

create or replace function pyt.yonetici() returns void
language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

grant usage on schema pyt to authenticated, anon;
grant execute on all functions in schema pyt to authenticated, anon;

begin;

do $$
declare
  kisi record;
  s1 uuid := (select id from public.sectors order by sira limit 1);
  s2 uuid := (select id from public.sectors order by sira offset 1 limit 1);
begin
  for kisi in
    select * from (values
      ('c0a00001-0000-4000-8000-000000000001'::uuid, 'pytesta', s1),
      ('c0a00002-0000-4000-8000-000000000002'::uuid, 'pytestb', s1),
      ('c0a00003-0000-4000-8000-000000000003'::uuid, 'pytestc', s2)
    ) v(id, ad, sek)
  loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    values (kisi.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            kisi.id::text || '@ornek.test', '', now(), now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name)
    values (kisi.id, kisi.id::text || '@ornek.test', kisi.ad)
    on conflict (id) do nothing;
    insert into public.social_profiles (profile_id, username, gorunen_ad, sector_id, yayinda_mi)
    values (kisi.id, kisi.ad, kisi.ad, kisi.sek, true)
    on conflict (profile_id) do update
      set gorunen_ad = excluded.gorunen_ad, sector_id = excluded.sector_id, yayinda_mi = true;
  end loop;
end $$;

select pyt.kimlik('c0a00001-0000-4000-8000-000000000001');
insert into public.connections (requester_id, addressee_id, durum)
values ('c0a00001-0000-4000-8000-000000000001', 'c0a00002-0000-4000-8000-000000000002', 'bekliyor');
select pyt.kimlik('c0a00002-0000-4000-8000-000000000002');
update public.connections set durum = 'kabul'
 where requester_id = 'c0a00001-0000-4000-8000-000000000001'
   and addressee_id = 'c0a00002-0000-4000-8000-000000000002';
select pyt.yonetici();
select pyt.ok((select durum from public.connections
                where requester_id = 'c0a00001-0000-4000-8000-000000000001'
                  and addressee_id = 'c0a00002-0000-4000-8000-000000000002') = 'kabul', 'fikstur: baglanti kabul');

insert into public.posts (id, author_id, aciklama, kitle, durum)
values ('c0a0beef-0000-4000-8000-000000000001', 'c0a00001-0000-4000-8000-000000000001',
        'Merhaba', 'baglantilarim', 'hazir');

-- B yorum yapar.
select pyt.kimlik('c0a00002-0000-4000-8000-000000000002');
insert into public.post_comments (post_id, metin)
values ('c0a0beef-0000-4000-8000-000000000001', '  Harika  ');
-- Kimlik sunucuda üretiliyor (istemciye `id` yazma izni yok); testte sabite çevriliyor.
select pyt.yonetici();
update public.post_comments set id = 'c0a0c001-0000-4000-8000-000000000001'
 where post_id = 'c0a0beef-0000-4000-8000-000000000001' and metin = 'Harika';
select pyt.kimlik('c0a00002-0000-4000-8000-000000000002');
select pyt.ok((select metin from public.post_comments where id = 'c0a0c001-0000-4000-8000-000000000001') = 'Harika',
              'baglanti yorum yapti, metin kirpildi');

-- C göremez, yorum yapamaz, okuyamaz.
select pyt.kimlik('c0a00003-0000-4000-8000-000000000003');
do $$
begin
  insert into public.post_comments (post_id, metin)
  values ('c0a0beef-0000-4000-8000-000000000001', 'gizli');
  raise exception 'DUSTU  gorunmeyen paylasima yorum gitti';
exception when insufficient_privilege then
  raise notice 'GECTI  gorunmeyen paylasima yorum reddedildi';
end $$;
select pyt.ok((select count(*) from public.paylasim_yorumlari('c0a0beef-0000-4000-8000-000000000001')) = 0,
              'gormeyen yorumlari okuyamaz');
delete from public.post_comments where id = 'c0a0c001-0000-4000-8000-000000000001';

-- A yanıt verir; yanıtın yanıtı yok.
select pyt.kimlik('c0a00001-0000-4000-8000-000000000001');
insert into public.post_comments (post_id, parent_id, metin)
values ('c0a0beef-0000-4000-8000-000000000001', 'c0a0c001-0000-4000-8000-000000000001', 'Tesekkurler');
select pyt.yonetici();
update public.post_comments set id = 'c0a0c002-0000-4000-8000-000000000002'
 where post_id = 'c0a0beef-0000-4000-8000-000000000001' and metin = 'Tesekkurler';
select pyt.kimlik('c0a00001-0000-4000-8000-000000000001');
do $$
begin
  insert into public.post_comments (post_id, parent_id, metin)
  values ('c0a0beef-0000-4000-8000-000000000001', 'c0a0c002-0000-4000-8000-000000000002', 'derin');
  raise exception 'DUSTU  yanita yanit gitti';
exception when others then
  if sqlerrm = 'yanit-tek-seviye' then raise notice 'GECTI  yanita yanit reddedildi';
  else raise; end if;
end $$;

-- B, A'nın yanıtını beğenir.
select pyt.kimlik('c0a00002-0000-4000-8000-000000000002');
insert into public.comment_likes (comment_id) values ('c0a0c002-0000-4000-8000-000000000002');
select pyt.ok(
  (select begeni_adedi = 1 and begendim from public.paylasim_yorumlari('c0a0beef-0000-4000-8000-000000000001')
    where id = 'c0a0c002-0000-4000-8000-000000000002'),
  'yorum begenisi sayildi');
select pyt.ok((select count(*) from public.paylasim_yorumlari('c0a0beef-0000-4000-8000-000000000001')) = 2,
              'baglanti iki yorumu goruyor');
select pyt.ok(
  (select adet from public.paylasim_yorum_sayilari(array['c0a0beef-0000-4000-8000-000000000001'::uuid])) = 2,
  'yorum sayisi 2');

-- Bildirimler.
select pyt.yonetici();
select pyt.ok(exists (select 1 from public.notifications
                       where recipient_id = 'c0a00001-0000-4000-8000-000000000001' and type = 'paylasim_yorum'),
              'paylasim sahibine yorum bildirimi');
select pyt.ok(exists (select 1 from public.notifications
                       where recipient_id = 'c0a00002-0000-4000-8000-000000000002' and type = 'yorum_yanit'),
              'yorum sahibine yanit bildirimi');
select pyt.ok(exists (select 1 from public.notifications
                       where recipient_id = 'c0a00001-0000-4000-8000-000000000001' and type = 'yorum_begeni'
                         and dedupe_key = 'yorumbegeni:c0a0c002-0000-4000-8000-000000000002:c0a00002-0000-4000-8000-000000000002'),
              'yorum sahibine begeni bildirimi');

-- Paylaşım sahibi başkasının yorumunu siler; yanıt da gider.
select pyt.kimlik('c0a00001-0000-4000-8000-000000000001');
delete from public.post_comments where id = 'c0a0c001-0000-4000-8000-000000000001';
select pyt.yonetici();
select pyt.ok((select count(*) from public.post_comments where post_id = 'c0a0beef-0000-4000-8000-000000000001') = 0,
              'paylasim sahibi yorumu sildi, yanit da gitti');

-- Engel: A, B'yi engelleyince B yorum yapamaz.
insert into public.blocks (blocker_id, blocked_id)
values ('c0a00001-0000-4000-8000-000000000001', 'c0a00002-0000-4000-8000-000000000002');
select pyt.kimlik('c0a00002-0000-4000-8000-000000000002');
do $$
begin
  insert into public.post_comments (post_id, metin)
  values ('c0a0beef-0000-4000-8000-000000000001', 'engelliyim');
  raise exception 'DUSTU  engelli yorum yapti';
exception when insufficient_privilege then
  raise notice 'GECTI  engelli yorum yapamadi';
end $$;

rollback;
drop schema pyt cascade;
