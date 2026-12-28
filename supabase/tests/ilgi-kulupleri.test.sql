-- İLGİ KULÜPLERİ (20270414010000). Yerel test veritabanında koşuyor.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values ('a3f00003-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ilgi@ornek.test', '', now(), now(), now())
on conflict (id) do nothing;
insert into public.profiles (id, email, full_name) values ('a3f00003-0000-4000-8000-000000000001', 'ilgi@ornek.test', 'ilgitest') on conflict (id) do nothing;
insert into public.student_profiles (id) values ('a3f00003-0000-4000-8000-000000000001') on conflict (id) do nothing;
insert into public.social_profiles (profile_id, username, gorunen_ad, yayinda_mi)
values ('a3f00003-0000-4000-8000-000000000001', 'ilgitest', 'ilgitest', true)
on conflict (profile_id) do update set yayinda_mi = true;
create temporary table ilgi_k on commit drop as select id from public.sectors where slug = 'kulup-sinema';
create temporary table ilgi_once on commit drop as select count(*) n from public.sectors where aktif and tur = 'sektor';
grant select on ilgi_k, ilgi_once to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a3f00003-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.sectors) <> (select n from ilgi_once) then
    raise exception 'DUSTU  ilgi kulubu sektor listesine karisti';
  end if;
  raise notice 'GECTI  sektor listesinde ilgi kulubu yok';
  if (select count(*) from public.sosyal_topluluklar() where slug like 'kulup-%') <> 9 then
    raise exception 'DUSTU  kulup listesinde 9 ilgi kulubu yok';
  end if;
  raise notice 'GECTI  kulup listesinde 9 ilgi kulubu var';
  perform public.sosyal_topluluga_katil((select id from ilgi_k));
  if not (select uye_miyim from public.sosyal_topluluklar() where slug = 'kulup-sinema') then
    raise exception 'DUSTU  ilgi kulubune katilinamadi';
  end if;
  raise notice 'GECTI  ilgi kulubune katildi';
  perform public.sosyal_kulup_paylasimi_baslat(gen_random_uuid(), (select id from ilgi_k), 'Bu hafta ne izledin?');
  raise notice 'GECTI  ilgi kulubunde paylasim baslatti';
end $$;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  if exists (select 1 from public.sectors where slug like 'kulup-%') then
    raise exception 'DUSTU  ziyaretci ilgi kulubunu sektor olarak goruyor';
  end if;
  raise notice 'GECTI  ziyaretcinin sektor listesi degismedi';
end $$;
rollback;
