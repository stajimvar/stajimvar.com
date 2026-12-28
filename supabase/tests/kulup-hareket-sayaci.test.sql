-- KULÜPTE YENİ HAREKET SAYACI (20270417010000)
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists khs;
create or replace function khs.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if coalesce(kosul, false) then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;
create or replace function khs.u(n int) returns uuid language sql immutable as
$$ select ('a3f00009-0000-4000-8000-00000000000' || n)::uuid $$;
create or replace function khs.kimlik(n int) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', khs.u(n)::text, 'role', 'authenticated')::text, true);
end $$;
grant usage on schema khs to authenticated, anon;
grant execute on all functions in schema khs to authenticated, anon;

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
select khs.u(n), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'khs' || n || '@ornek.test', '', now(), now(), now()
  from generate_series(1, 3) n on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
select khs.u(n), 'khs' || n || '@ornek.test', 'khstest' from generate_series(1, 3) n
on conflict (id) do nothing;
insert into public.student_profiles (id)
select khs.u(n) from generate_series(1, 3) n on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, department_id, sector_id, yayinda_mi)
select khs.u(n), 'khstest' || chr(96 + n), 'khstest',
       (select min(department_id::text)::uuid from public.bolum_mesleki_alanlari group by alan_id order by alan_id limit 1),
       (select id from public.sectors order by sira limit 1), true
  from generate_series(1, 3) n
on conflict (profile_id) do update set yayinda_mi = true;

create temporary table khs_k on commit drop as
select id from public.sectors where slug = 'kulup-sinema';
grant select on khs_k to authenticated, anon;

-- 1 ve 2 üye, 3 değil. Katılma anı geçmişte: aynı işlemde now() sabit.
insert into public.community_members (sector_id, profile_id, katilma_ani)
select id, khs.u(n), now() - interval '2 days' from khs_k, generate_series(1, 2) n
on conflict (sector_id, profile_id) do update set katilma_ani = excluded.katilma_ani;

insert into public.posts (id, author_id, aciklama, kitle, kulup_id, durum, created_at)
select khs.u(8), khs.u(2), 'deneme', 'kulup', id, 'hazir', now() - interval '1 day' from khs_k;
insert into public.post_comments (post_id, author_id, metin, created_at)
values (khs.u(8), khs.u(2), 'yorum', now() - interval '20 hours'),
       (khs.u(8), khs.u(1), 'kendi yorumum', now() - interval '19 hours');

select khs.kimlik(1);
select khs.ok((select adet from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 2,
  'baskasinin gonderisi ve yorumu sayiliyor, kendi yorumum sayilmiyor');
select khs.kimlik(2);
select khs.ok((select adet from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 1,
  'kendi gonderim sayilmiyor, baskasinin yorumu sayiliyor');
select khs.kimlik(3);
select khs.ok((select count(*) from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 0,
  'uye olmayana kulup hareketi donmuyor');
select public.kulup_bakildi((select id from khs_k));

select khs.kimlik(1);
select public.kulup_bakildi((select id from khs_k));
select khs.ok((select adet from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 0,
  'bakinca sifirlaniyor');
select khs.kimlik(2);
select khs.ok((select adet from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 1,
  'birinin bakisi otekinin sayacini degistirmiyor');

reset role;
select khs.ok((select count(*) from public.kulup_bakislari where profile_id = khs.u(3)) = 0,
  'uye olmayanin bakisi yazilmiyor');
select khs.ok(not has_table_privilege('authenticated', 'public.kulup_bakislari', 'select')
          and not has_table_privilege('anon', 'public.kulup_bakislari', 'select'),
  'son bakis ani dogrudan okunamiyor');
select khs.ok(not has_function_privilege('anon', 'public.kulup_hareketleri()', 'execute')
          and not has_function_privilege('anon', 'public.kulup_bakildi(uuid)', 'execute'),
  'girissiz ziyaretci cagiramiyor');

insert into public.post_comments (post_id, author_id, metin, created_at)
select khs.u(8), khs.u(2), 'yorum ' || g, now() + interval '1 minute' from generate_series(1, 15) g;
select khs.kimlik(1);
select khs.ok((select adet from public.kulup_hareketleri() where sector_id = (select id from khs_k)) = 10,
  'sayim 10da duruyor');

rollback;
reset role;
drop schema khs cascade;
