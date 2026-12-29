-- FOTOĞRAFLAR BAŞVURULAN VE KAYDEDİLEN ŞİRKETE AÇIK, YAZI KAPALI (20270419010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists psi;

create or replace function psi.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if coalesce(kosul, false) then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function psi.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

/* Sorgu beklenen hatayla düşmeli; düşmezse ya da başka hata verirse test düşüyor. */
create or replace function psi.reddeder(sorgu text, beklenen text, ad text) returns void
language plpgsql as $$
begin
  begin
    execute sorgu;
  exception when others then
    if sqlerrm = beklenen then raise notice 'GECTI  %', ad; return; end if;
    raise exception 'DUSTU  % (baska hata: %)', ad, sqlerrm;
  end;
  raise exception 'DUSTU  % (kabul edildi)', ad;
end $$;

grant usage on schema psi to authenticated, anon;
grant execute on all functions in schema psi to authenticated, anon;


/* Fotoğraf kapısı (depolama politikasının çağırdığı fonksiyon), kendi oturumuyla. */
create or replace function psi.foto(kim uuid, post uuid) returns boolean
language plpgsql as $$
declare s boolean;
begin
  perform psi.kimlik(kim);
  select sosyal_gizli.basvuru_paylasimi_gorunur(post) into s;
  perform set_config('role', 'postgres', true);
  return s;
end $$;
/* Satır (yazı) RLS'ten geçerek okunabiliyor mu? */
create or replace function psi.satir(kim uuid, post uuid) returns boolean
language plpgsql as $$
declare s boolean;
begin
  perform psi.kimlik(kim);
  select exists (select 1 from public.posts where id = post)
      or exists (select 1 from public.post_media where post_id = post) into s;
  perform set_config('role', 'postgres', true);
  return s;
end $$;

begin;

/* 1 öğrenci; 2 A'nın üyesi (başvurduğu); 3 B'nin (ilanını kaydettiği); 4 C'nin (kendisini kaydettiği);
   5 D'nin (ilgisiz); 6 E'nin (başvurduğu ama doğrulanmamış). */
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
select ('b4f00002-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'psi' || n || '@ornek.test', '', now(), now(), now()
  from generate_series(1, 6) n on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
select ('b4f00002-0000-4000-8000-00000000000' || n)::uuid, 'psi' || n || '@ornek.test', 'psitest'
  from generate_series(1, 6) n on conflict (id) do nothing;
insert into public.student_profiles (id) values ('b4f00002-0000-4000-8000-000000000001') on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, yayinda_mi)
values ('b4f00002-0000-4000-8000-000000000001', 'psitesta', 'psitest', true)
on conflict (profile_id) do update set yayinda_mi = true;

set local session_replication_role = replica;
insert into public.companies (id, name, slug, verified)
select ('b4c00000-0000-4000-8000-00000000000' || n)::uuid, 'Psi ' || n, 'psi-sirket-' || n, n <> 6
  from generate_series(2, 6) n;
insert into public.company_members (company_id, user_id, is_owner, recruiter_role)
select ('b4c00000-0000-4000-8000-00000000000' || n)::uuid, ('b4f00002-0000-4000-8000-00000000000' || n)::uuid, true, 'Owner'
  from generate_series(2, 6) n;
insert into public.listings (id, company_id, title, status)
select ('b4d00000-0000-4000-8000-00000000000' || n)::uuid, ('b4c00000-0000-4000-8000-00000000000' || n)::uuid, 'Psi ilan', 'draft'
  from generate_series(2, 6) n;
insert into public.applications (id, listing_id, student_id, application_method)
select ('b4e00000-0000-4000-8000-00000000000' || n)::uuid, ('b4d00000-0000-4000-8000-00000000000' || n)::uuid,
       'b4f00002-0000-4000-8000-000000000001', 'internal'
  from unnest(array[2, 6]) n;
insert into public.saved_listings (user_id, listing_id)
values ('b4f00002-0000-4000-8000-000000000001', 'b4d00000-0000-4000-8000-000000000003');
insert into public.saved_employers (user_id, employer_slug)
values ('b4f00002-0000-4000-8000-000000000001', 'psi-sirket-4');
/* 1 fotoğraflı profil; 2 kulüp; 3 yalnız yazı; 4 eski "Bağlantılarım" fotoğrafı. */
insert into public.posts (id, author_id, aciklama, kitle, durum, kulup_id)
select ('b4a00000-0000-4000-8000-00000000000' || n)::uuid, 'b4f00002-0000-4000-8000-000000000001', 'gizli yazi', k, 'hazir',
       case when k = 'kulup' then (select id from public.sectors where aktif order by sira limit 1) end
  from (values (1, 'profil'), (2, 'kulup'), (3, 'profil'), (4, 'baglantilarim')) v(n, k);
insert into public.post_media (post_id, sira, storage_path, alt, genislik, yukseklik)
select ('b4a00000-0000-4000-8000-00000000000' || n)::uuid, 1,
       'b4f00002-0000-4000-8000-000000000001/psi' || n || '.jpg', 'gizli alt', 100, 100
  from unnest(array[1, 2, 4]) n;
set local session_replication_role = origin;

select psi.ok(psi.foto(('b4f00002-0000-4000-8000-00000000000' || n)::uuid, 'b4a00000-0000-4000-8000-000000000001') = (n in (2, 3, 4)),
              'sirket ' || n || ': fotograf yalniz basvurulan ve kaydedilen dogrulanmis sirkete acik') from generate_series(2, 6) n;
select psi.ok(not psi.satir(('b4f00002-0000-4000-8000-00000000000' || n)::uuid, 'b4a00000-0000-4000-8000-000000000001'),
              'sirket ' || n || ' paylasimin yazisini okuyamiyor') from generate_series(2, 6) n;
select psi.ok(not psi.foto('b4f00002-0000-4000-8000-000000000002', 'b4a00000-0000-4000-8000-000000000002'), 'kulup fotografi kapali');
select psi.ok(not psi.foto('b4f00002-0000-4000-8000-000000000002', 'b4a00000-0000-4000-8000-000000000004'), 'eski Baglantilarim fotografi kendiliginden acilmiyor');

select psi.kimlik('b4f00002-0000-4000-8000-000000000002');
with y as (select public.basvuru_aday_paylasimlari('b4e00000-0000-4000-8000-000000000002') j)
select psi.ok((j ->> 'izin')::boolean and jsonb_array_length(j -> 'paylasimlar') = 1
              and j #>> '{paylasimlar,0,id}' = 'b4a00000-0000-4000-8000-000000000001', 'panelde yalniz fotografli profil paylasimi') from y;
select psi.ok(public.basvuru_aday_paylasimlari('b4e00000-0000-4000-8000-000000000002')::text not like '%gizli%', 'panele yazi donmuyor');
select psi.reddeder($q$insert into public.post_comments (post_id, metin) values
  ('b4a00000-0000-4000-8000-000000000001', 'x')$q$,
  'new row violates row-level security policy for table "post_comments"', 'sirket yorum yazamiyor');

/* Başvuru başına verilmiş eski izin artık hiçbir şey açmıyor. */
select set_config('role', 'postgres', true);
set local session_replication_role = replica;
update public.applications set paylasim_izni_at = now() where id = 'b4e00000-0000-4000-8000-000000000002';
select psi.ok(not psi.foto('b4f00002-0000-4000-8000-000000000002', 'b4a00000-0000-4000-8000-000000000004'), 'eski basvuru izni eski fotografi acmiyor');
update public.applications set status = 'withdrawn' where id = 'b4e00000-0000-4000-8000-000000000002';
set local session_replication_role = origin;
select psi.ok(not psi.foto('b4f00002-0000-4000-8000-000000000002', 'b4a00000-0000-4000-8000-000000000001'), 'geri cekilen basvuru acmiyor');
select psi.kimlik('b4f00002-0000-4000-8000-000000000002');
select psi.ok(not (public.basvuru_aday_paylasimlari('b4e00000-0000-4000-8000-000000000002') ->> 'izin')::boolean, 'geri cekilen basvuru eski izinle de paneli acmiyor');
select set_config('role', 'postgres', true);

insert into public.blocks (blocker_id, blocked_id)
values ('b4f00002-0000-4000-8000-000000000001', 'b4f00002-0000-4000-8000-000000000003');
select psi.ok(not psi.foto('b4f00002-0000-4000-8000-000000000003', 'b4a00000-0000-4000-8000-000000000001'), 'engellenen sirket uyesi gormuyor');
rollback;
drop schema psi cascade;
