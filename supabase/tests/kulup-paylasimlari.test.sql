-- PROFİL VE KULÜP PAYLAŞIMLARI AYRI (20270410010000)
--
-- Yerel test veritabanında koşuyor. ÜRETİME UYGULANMIYOR.

\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists kpt;

create or replace function kpt.ok(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if coalesce(kosul, false) then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

create or replace function kpt.kimlik(p uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p::text, 'role', 'authenticated')::text, true);
end $$;

/* Sorgu beklenen hatayla düşmeli; düşmezse ya da başka hata verirse test düşüyor. */
create or replace function kpt.reddeder(sorgu text, beklenen text, ad text) returns void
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

grant usage on schema kpt to authenticated, anon;
grant execute on all functions in schema kpt to authenticated, anon;

begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
select ('a3f00001-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'kpt' || n || '@ornek.test', '', now(), now(), now()
  from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.profiles (id, email, full_name)
select ('a3f00001-0000-4000-8000-00000000000' || n)::uuid, 'kpt' || n || '@ornek.test', 'kpttest'
  from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.student_profiles (id)
select ('a3f00001-0000-4000-8000-00000000000' || n)::uuid from generate_series(1, 4) n
on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, department_id, sector_id, yayinda_mi)
select ('a3f00001-0000-4000-8000-00000000000' || n)::uuid, 'kpttest' || chr(96 + n), 'kpttest',
       (select min(department_id::text)::uuid from public.bolum_mesleki_alanlari group by alan_id order by alan_id
         limit 1 offset case when n = 4 then 1 else 0 end),
       (select id from public.sectors order by sira limit 1 offset case when n = 4 then 1 else 0 end), true
  from generate_series(1, 4) n
on conflict (profile_id) do update set department_id = excluded.department_id, sector_id = excluded.sector_id, yayinda_mi = true;

insert into public.community_members (sector_id, profile_id)
select sector_id, profile_id from public.social_profiles where profile_id in ('a3f00001-0000-4000-8000-000000000001', 'a3f00001-0000-4000-8000-000000000002', 'a3f00001-0000-4000-8000-000000000004')
on conflict do nothing;
/* Kabul edilmiş bağlantı hazırlanıyor. 1 ile 4 başka alanda; bağlantı kurma
   kuralı burada sınanmıyor, bu yüzden satır tetikleyicisiz yazılıyor. */
set local session_replication_role = replica;
insert into public.connections (requester_id, addressee_id, durum) values ('a3f00001-0000-4000-8000-000000000001', 'a3f00001-0000-4000-8000-000000000004', 'kabul');
set local session_replication_role = origin;

/* Mesleki alan, alan kuralının okuduğu yerden: 1-2-3 aynı, 4 farklı. */
select kpt.ok(
  sosyal_gizli.mesleki_alan('a3f00001-0000-4000-8000-000000000001') is not null
  and sosyal_gizli.mesleki_alan('a3f00001-0000-4000-8000-000000000001') = sosyal_gizli.mesleki_alan('a3f00001-0000-4000-8000-000000000003')
  and sosyal_gizli.mesleki_alan('a3f00001-0000-4000-8000-000000000001') is distinct from sosyal_gizli.mesleki_alan('a3f00001-0000-4000-8000-000000000004'),
  'hazirlik: 1-2-3 ayni alanda, 4 baska alanda');

create temporary table kpt_t (ad text primary key, id uuid) on commit drop;
grant select, insert on kpt_t to authenticated;

select kpt.kimlik('a3f00001-0000-4000-8000-000000000001');
insert into kpt_t select 'profil', (public.sosyal_paylasim_baslat('a3f0aaaa-0000-4000-8000-000000000001', 'Profil yazisi', 'profil')).id;
insert into kpt_t select 'eski', (public.sosyal_paylasim_baslat('a3f0aaaa-0000-4000-8000-000000000002', 'Eski yazi', 'baglantilarim')).id;
insert into kpt_t select 'kulup', (public.sosyal_kulup_paylasimi_baslat('a3f0aaaa-0000-4000-8000-000000000003',
  (select sector_id from public.social_profiles where profile_id = auth.uid()), 'Kulup yazisi')).id;
select public.sosyal_paylasim_tamamla(id, '[]'::jsonb) from kpt_t;

select kpt.ok((select paylasim = 2 from public.sosyal_sayaclar('a3f00001-0000-4000-8000-000000000001')), 'kulup paylasimi profil sayisina girmiyor');
select kpt.ok(not exists (select 1 from public.akis_paylasimlari(50) a join kpt_t t using (id) where t.ad = 'kulup'),
  'kulup paylasimi sahibinin ana akisinda da yok');
select kpt.reddeder(format('update public.social_profiles set one_cikan_post_id = %L where profile_id = auth.uid()', id),
  'one-cikan-kendi-paylasimin-olmali', 'kulup paylasimi one cikarilamaz') from kpt_t where ad = 'kulup';
select kpt.reddeder(format('update public.posts set kitle = %L where id = %L', 'profil', id),
  'Kulüp paylaşımı profile, profil paylaşımı kulübe taşınamaz.', 'kulup paylasimi profile tasinamaz') from kpt_t where ad = 'kulup';
select kpt.reddeder(format('update public.posts set kitle = %L where id = %L', 'kulup', id),
  'Kulüp paylaşımı profile, profil paylaşımı kulübe taşınamaz.', 'profil paylasimi kulube tasinamaz') from kpt_t where ad = 'profil';
select kpt.reddeder(format('select public.sosyal_kulup_paylasimi_baslat(gen_random_uuid(), %L, %L)',
    (select id from public.sectors order by sira limit 1 offset 1), 'x'),
  'Kulübe katılmadan kulüpte paylaşamazsın.', 'uye olmadigi kulupte paylasamaz');
select kpt.reddeder(format('insert into public.posts (author_id, kitle, kulup_id, durum) values (auth.uid(), %L, %L, %L)',
    'kulup', (select id from public.sectors order by sira limit 1 offset 1), 'hazir'),
  'Kulübe katılmadan kulüpte paylaşamazsın.', 'dogrudan ekleme de uyelik istiyor');

/* Gören gözler: beklenen liste birebir. */
reset role;
create or replace function kpt.goren(p uuid) returns text language plpgsql as $$
begin
  perform kpt.kimlik(p);
  return (select coalesce(string_agg(t.ad, ',' order by t.ad), '') from public.posts p join kpt_t t on t.id = p.id);
end $$;
grant execute on function kpt.goren(uuid) to authenticated;

select kpt.ok(kpt.goren('a3f00001-0000-4000-8000-000000000002') = 'kulup,profil', 'ayni alan + kulup uyesi: profil ve kulup paylasimini goruyor, eskiyi gormuyor');
select kpt.ok(kpt.goren('a3f00001-0000-4000-8000-000000000003') = 'profil', 'ayni alan, kulupte degil: yalniz profil paylasimini goruyor');
select kpt.ok(kpt.goren('a3f00001-0000-4000-8000-000000000004') = 'eski,profil', 'baska alandaki baglanti: profil ve eski paylasimi goruyor, kulubu gormuyor');

select kpt.kimlik('a3f00001-0000-4000-8000-000000000003');
select kpt.ok(exists (select 1 from public.akis_paylasimlari(50) a join kpt_t t using (id) where t.ad = 'profil'),
  'ayni alandakinin ana akisinda profil paylasimi var');
select kpt.reddeder(format('insert into public.post_comments (post_id, author_id, metin) values (%L, auth.uid(), %L)', id, 'selam'),
  'new row violates row-level security policy for table "post_comments"', 'uye olmayan kulup paylasimina yorum yazamaz') from kpt_t where ad = 'kulup';
select kpt.kimlik('a3f00001-0000-4000-8000-000000000004');
select kpt.ok(exists (select 1 from public.akis_paylasimlari(50) a join kpt_t t using (id) where t.ad = 'profil'),
  'baska alandaki baglantinin ana akisinda profil paylasimi var');

select kpt.kimlik('a3f00001-0000-4000-8000-000000000002');
insert into public.post_comments (post_id, author_id, metin) select id, auth.uid(), 'Merhaba' from kpt_t where ad = 'kulup';
select kpt.ok((select count(*) = 1 from public.post_comments c join kpt_t t on t.id = c.post_id where t.ad = 'kulup'),
  'kulup uyesi yorum yazabiliyor');

/* Kulüpten ayrılan artık göremiyor. */
reset role;
delete from public.community_members where profile_id = 'a3f00001-0000-4000-8000-000000000002';
select kpt.ok(kpt.goren('a3f00001-0000-4000-8000-000000000002') = 'profil', 'kulupten ayrilan kulup paylasimini goremiyor');

/* Sahibi eski paylaşımını kendi eliyle açabiliyor. */
select kpt.kimlik('a3f00001-0000-4000-8000-000000000001');
update public.posts set kitle = 'profil' where id = (select id from kpt_t where ad = 'eski');
select kpt.ok(kpt.goren('a3f00001-0000-4000-8000-000000000003') = 'eski,profil', 'sahibi eski paylasimini alanindakilere acabildi');

reset role;
select kpt.ok(not has_function_privilege('anon', 'public.sosyal_kulup_paylasimi_baslat(uuid, uuid, text)', 'EXECUTE'),
  'giris yapmayan kulupte paylasamaz');

rollback;
drop schema kpt cascade;
