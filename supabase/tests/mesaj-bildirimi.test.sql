-- MESAJ VE MESAJ İSTEĞİ BİLDİRİMİ (20270307010000, mobil A5)
--
-- Yerel test veritabanında koşuyor; tek işlem, sonunda ROLLBACK.
-- ÜRETİME UYGULANMIYOR. Kişiler kurgu (@ornek.test).
--
-- Tetikleyiciler sohbet ve mesaj satırlarıyla doğrudan sınanıyor:
-- mesaj_gonder bu göçte değişmiyor (tanımının parmak izi de kontrol ediliyor).

\set ON_ERROR_STOP on
set client_min_messages = notice;

begin;

create schema if not exists m;
create or replace function m.bekle(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

-- Fikstür: üç kurgu kişi
do $$
declare k uuid;
begin
  foreach k in array array['cc000001-0000-4000-8000-000000000001'::uuid, 'cc000002-0000-4000-8000-000000000002'::uuid, 'cc000003-0000-4000-8000-000000000003'::uuid] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
    values (k, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', k::text || '@ornek.test', '', now(), now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name) values (k, k::text || '@ornek.test', 'Kişi ' || right(k::text, 1))
    on conflict (id) do update set full_name = excluded.full_name;
  end loop;
end $$;
update public.social_profiles set gorunen_ad = 'Ayşe Gönderen' where profile_id = 'cc000001-0000-4000-8000-000000000001';

insert into public.sohbetler (id, kisi_a, kisi_b, baslatan, durum, kabul_at) values
  ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'cc000002-0000-4000-8000-000000000002', 'cc000001-0000-4000-8000-000000000001', 'acik', now()),
  ('cc0000a2-0000-4000-8000-0000000000a2', 'cc000002-0000-4000-8000-000000000002', 'cc000003-0000-4000-8000-000000000003', 'cc000003-0000-4000-8000-000000000003', 'istek', null);

create temp view mb as
  select * from public.notifications where type in ('yeni_mesaj', 'mesaj_istegi');

-- 1) Açık sohbet: başlık birebir, gövde boş, metin hiçbir yerde yok
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'GIZLI-ICERIK-123 merhaba');
select m.bekle((select count(*) = 1 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002' and type = 'yeni_mesaj'), 'açık sohbette alıcıya tek yeni_mesaj');
select m.bekle((select title = 'Ayşe Gönderen sana mesaj gönderdi.' and body is null and target_url = '/mesajlar' from mb where type = 'yeni_mesaj'), 'başlık birebir, gövde boş');
select m.bekle(not exists (select 1 from public.notifications n where concat_ws(' ', n.title, n.body, n.target_url, n.dedupe_key) like '%GIZLI-ICERIK%'), 'mesaj metni bildirimin hiçbir alanında yok');
select m.bekle((select count(*) = 0 from mb where recipient_id = 'cc000001-0000-4000-8000-000000000001'), 'gönderen kendine bildirim almıyor');

-- 2) Okunmamışken ikinci mesaj: yinelenen yok
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'ikinci');
select m.bekle((select count(*) = 1 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002'), 'okunmamışken ikinci bildirim yok');

-- 3) Sohbet açılınca bildirim okundu, sonraki mesaj yeni bildirim
insert into public.sohbet_okumalari (sohbet_id, profil_id, okundu_at)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000002-0000-4000-8000-000000000002', now())
on conflict (sohbet_id, profil_id) do update set okundu_at = excluded.okundu_at;
select m.bekle((select bool_and(read_at is not null) from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002'), 'sohbet açılınca bildirim okundu');
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'üçüncü');
select m.bekle((select count(*) = 2 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002'), 'okunduktan sonraki mesaj yeni bildirim');
-- Okundu güncellemesi (update yolu) da işliyor
update public.sohbet_okumalari set okundu_at = now() + interval '1 second'
 where sohbet_id = 'cc0000a1-0000-4000-8000-0000000000a1' and profil_id = 'cc000002-0000-4000-8000-000000000002';
select m.bekle((select count(*) = 0 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002' and read_at is null), 'okundu güncellemesi de bildirimi kapatıyor');

-- 4) İstek sohbeti: yalnız mesaj_istegi
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a2-0000-4000-8000-0000000000a2', 'cc000003-0000-4000-8000-000000000003', 'GIZLI-ISTEK-456');
select m.bekle((select count(*) = 1 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002' and type = 'mesaj_istegi'), 'istekte mesaj_istegi');
select m.bekle((select title = 'Yeni bir mesaj isteğin var.' and body is null and target_url = '/mesajlar?kutu=istekler' from mb where type = 'mesaj_istegi'), 'istek başlığı birebir, gövde boş');
select m.bekle((select count(*) = 0 from mb where type = 'yeni_mesaj' and dedupe_key like 'mesaj:cc0000a2-%'), 'istekte normal mesaj bildirimi yok');
select m.bekle(not exists (select 1 from public.notifications n where concat_ws(' ', n.title, n.body, n.target_url, n.dedupe_key) like '%GIZLI-ISTEK%'), 'istek metni bildirimde yok');

-- 5) Engel: iki yönde de bildirim yok
insert into public.blocks (blocker_id, blocked_id) values ('cc000002-0000-4000-8000-000000000002', 'cc000001-0000-4000-8000-000000000001');
update public.notifications set read_at = now() where recipient_id = 'cc000002-0000-4000-8000-000000000002';
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'engelliyken');
select m.bekle((select count(*) = 0 from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002' and read_at is null), 'engellenen göndericiden bildirim yok');
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000002-0000-4000-8000-000000000002', 'engelleyen yazdı');
select m.bekle((select count(*) = 0 from mb where recipient_id = 'cc000001-0000-4000-8000-000000000001'), 'engel ters yönde de bildirim yok');
delete from public.blocks where blocker_id = 'cc000002-0000-4000-8000-000000000002';

-- 6) Bildirim yazılamazsa mesaj yine yazılıyor
alter table public.notifications add constraint gecici_mesaj_red check (type <> 'yeni_mesaj') not valid;
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'bildirim düşse de');
select m.bekle(exists (select 1 from public.mesajlar where metin = 'bildirim düşse de'), 'bildirim yazılamasa da mesaj gönderildi');
alter table public.notifications drop constraint gecici_mesaj_red;

-- 7) Kuyruk ve web zili: A4 push eleme ve e-posta türleri korunuyor
select m.bekle((select bool_and(push_son_hata = 'cihaz-yok') from mb), 'cihazsız alıcıda push kuyruğa girmiyor (A4)');
select m.bekle(not exists (select 1 from public.bildirim_eposta_kuyruktan_al(100, 1) where tur in ('yeni_mesaj', 'mesaj_istegi')), 'mesaj bildirimi hemen e-postaya girmiyor (A6: bir saat sonra)');

-- 7b) Ad kilit ekranına kırpılmış ve temiz gidiyor
update public.social_profiles set gorunen_ad = repeat('Uzun', 30) || E'
Satir' where profile_id = 'cc000001-0000-4000-8000-000000000001';
update public.notifications set read_at = now() where recipient_id = 'cc000002-0000-4000-8000-000000000002';
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'uzun ad');
select m.bekle((select char_length(title) <= 60 + char_length(' sana mesaj gönderdi.') and position(E'
' in title) = 0
                  from mb where recipient_id = 'cc000002-0000-4000-8000-000000000002' and read_at is null), 'ad 60 karakterle sınırlı, kontrol karakteri yok');

-- 8) mesaj_gonder değişmedi, tetikleyici işlevleri kullanıcıya kapalı
select m.bekle(md5(pg_get_functiondef('public.mesaj_gonder(uuid,text)'::regprocedure)) = '2ffb9f02c236acbc105586f814e00d6a', 'mesaj_gonder tanımı beklenen sürüm (20270418010000)');
select m.bekle(not has_function_privilege('authenticated', 'public.mesaj_bildirimi_yaz()', 'execute')
           and not has_function_privilege('anon', 'public.mesaj_bildirimi_okundu()', 'execute'), 'tetikleyici işlevleri kullanıcıya kapalı');

-- 9) Geri alma
drop trigger if exists mesaj_bildirimi on public.mesajlar;
drop trigger if exists mesaj_bildirimi_okundu on public.sohbet_okumalari;
drop function if exists public.mesaj_bildirimi_yaz();
drop function if exists public.mesaj_bildirimi_okundu();
update public.notifications set read_at = now() where recipient_id = 'cc000002-0000-4000-8000-000000000002';
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('cc0000a1-0000-4000-8000-0000000000a1', 'cc000001-0000-4000-8000-000000000001', 'geri alma sonrası');
select m.bekle((select count(*) = 0 from mb where read_at is null), 'geri alma sonrası bildirim yazılmıyor, mesaj gidiyor');

rollback;
