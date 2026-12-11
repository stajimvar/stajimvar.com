-- BİR SAAT OKUNMAMIŞ MESAJ E-POSTASI (20270308010000, mobil A6)
--
-- Yerel test veritabanında koşuyor; tek işlem, sonunda ROLLBACK.
-- ÜRETİME UYGULANMIYOR. Kişiler kurgu (@ornek.test). E-posta GÖNDERİLMİYOR:
-- yalnız kuyruğun ne verdiği sınanıyor.

\set ON_ERROR_STOP on
set client_min_messages = notice;

begin;

create schema if not exists e;
create or replace function e.bekle(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;

-- Kurgu kişiler: G gönderen, R alıcı, Q e-postası doğrulanmamış alıcı, S istek alıcısı
do $$
declare k uuid;
begin
  foreach k in array array['ee000001-0000-4000-8000-000000000001'::uuid, 'ee000002-0000-4000-8000-000000000002'::uuid,
                           'ee000003-0000-4000-8000-000000000003'::uuid, 'ee000004-0000-4000-8000-000000000004'::uuid] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
    values (k, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', k::text || '@ornek.test', '',
            case when k = 'ee000003-0000-4000-8000-000000000003' then null else now() end, now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name) values (k, k::text || '@ornek.test', 'Kişi ' || right(k::text, 1))
    on conflict (id) do update set full_name = excluded.full_name;
  end loop;
end $$;

insert into public.sohbetler (id, kisi_a, kisi_b, baslatan, durum, kabul_at) values
  ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'ee000002-0000-4000-8000-000000000002', 'ee000001-0000-4000-8000-000000000001', 'acik', now()),
  ('ee0000a2-0000-4000-8000-0000000000a2', 'ee000001-0000-4000-8000-000000000001', 'ee000003-0000-4000-8000-000000000003', 'ee000001-0000-4000-8000-000000000001', 'acik', now()),
  ('ee0000a3-0000-4000-8000-0000000000a3', 'ee000001-0000-4000-8000-000000000001', 'ee000004-0000-4000-8000-000000000004', 'ee000001-0000-4000-8000-000000000001', 'istek', null);

create temp table alinan (id uuid, alici text, tur text, baslik text, govde text, hedef text, created_at timestamptz);
create or replace function e.al() returns setof alinan language sql as $$
  select * from public.bildirim_eposta_kuyruktan_al(100, 10);
$$;
create or replace function e.zamani_gelsin(p_alici uuid) returns void language sql as $$
  update public.notifications set eposta_sonraki_at = now() - interval '1 minute'
   where recipient_id = p_alici and eposta_gonderildi_at is null;
$$;

-- 1) Bir saatlik zamanlama ------------------------------------------------------------
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'GIZLI-METIN-789');
select e.bekle((select eposta_gonderildi_at is null and eposta_sonraki_at between now() + interval '59 minutes' and now() + interval '61 minutes'
                  from public.notifications where type = 'yeni_mesaj' and recipient_id = 'ee000002-0000-4000-8000-000000000002'),
               'yeni mesaj e-postası bir saat sonraya kuruldu');
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'bir saat dolmadan kuyruktan çıkmıyor');
select e.bekle(not public.mesaj_epostasi_bekliyor_mu(), 'zamanlayıcı bir saat dolmadan çağırmıyor');

select e.zamani_gelsin('ee000002-0000-4000-8000-000000000002');
select e.bekle(public.mesaj_epostasi_bekliyor_mu(), 'bir saat dolunca zamanlayıcı görüyor');
insert into alinan select * from e.al();
select e.bekle((select count(*) = 1 from alinan where tur = 'yeni_mesaj'), 'bir saat dolunca tek e-posta kuyruktan çıkıyor');
select e.bekle((select baslik = 'Kişi 1 sana mesaj gönderdi.' and govde is null from alinan where tur = 'yeni_mesaj'), 'e-posta satırında yalnız başlık, gövde yok');
select e.bekle(not exists (select 1 from alinan where concat_ws(' ', baslik, govde, hedef) like '%GIZLI-METIN%'), 'mesaj metni e-posta satırında yok');
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'kilitli satır ikinci kez verilmiyor');

-- 2) Aynı seri için en çok bir e-posta ------------------------------------------------------
select public.bildirim_eposta_isaretle((select id from alinan where tur = 'yeni_mesaj'), true, null);
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'aynı seride ikinci');
select e.zamani_gelsin('ee000002-0000-4000-8000-000000000002');
update public.notifications set eposta_sonraki_at = now() - interval '1 minute' where type = 'yeni_mesaj';
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'aynı seride ikinci e-posta yok');
select e.bekle((select count(*) = 1 from public.notifications where type = 'yeni_mesaj' and recipient_id = 'ee000002-0000-4000-8000-000000000002'), 'aynı seride tek bildirim satırı');

-- 3) Okunmuşsa gönderilmez --------------------------------------------------------------------
insert into public.sohbet_okumalari (sohbet_id, profil_id, okundu_at)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000002-0000-4000-8000-000000000002', now())
on conflict (sohbet_id, profil_id) do update set okundu_at = excluded.okundu_at;
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'yeni seri');
select e.bekle((select count(*) = 1 from public.notifications where type = 'yeni_mesaj' and recipient_id = 'ee000002-0000-4000-8000-000000000002' and read_at is null), 'okunduktan sonra yeni seri');
update public.sohbet_okumalari set okundu_at = now() + interval '1 second'
 where sohbet_id = 'ee0000a1-0000-4000-8000-0000000000a1' and profil_id = 'ee000002-0000-4000-8000-000000000002';
select e.zamani_gelsin('ee000002-0000-4000-8000-000000000002');
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'bir saat içinde okunan mesaja e-posta yok');
select e.bekle((select count(*) = 1 from public.notifications where type = 'yeni_mesaj' and recipient_id = 'ee000002-0000-4000-8000-000000000002' and eposta_son_hata = 'okundu'), 'okundu notuyla kuyruktan düştü');

-- 4) Tercih kapalıysa gönderilmez ---------------------------------------------------------------
insert into public.bildirim_tercihleri (user_id, mesaj_eposta) values ('ee000002-0000-4000-8000-000000000002', false)
on conflict (user_id) do update set mesaj_eposta = false;
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'tercih kapalı');
select e.zamani_gelsin('ee000002-0000-4000-8000-000000000002');
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'tercih kapalıyken e-posta yok');
select e.bekle(exists (select 1 from public.notifications where type = 'yeni_mesaj' and eposta_son_hata = 'tercih-kapali'), 'tercih kapalı notuyla düştü');
select e.bekle((select count(*) = 1 from public.notifications where type = 'yeni_mesaj' and recipient_id = 'ee000002-0000-4000-8000-000000000002' and read_at is null), 'tercih kapalıyken zil bildirimi duruyor');

-- 4b) Bekleme sırasında engel: e-posta yok
update public.bildirim_tercihleri set mesaj_eposta = true where user_id = 'ee000002-0000-4000-8000-000000000002';
update public.notifications set read_at = now() where recipient_id = 'ee000002-0000-4000-8000-000000000002' and type = 'yeni_mesaj';
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a1-0000-4000-8000-0000000000a1', 'ee000001-0000-4000-8000-000000000001', 'engelden önce');
insert into public.blocks (blocker_id, blocked_id) values ('ee000002-0000-4000-8000-000000000002', 'ee000001-0000-4000-8000-000000000001');
select e.zamani_gelsin('ee000002-0000-4000-8000-000000000002');
select e.bekle((select count(*) = 0 from e.al() where tur = 'yeni_mesaj'), 'bekleme sırasında engel konunca e-posta yok');
select e.bekle(exists (select 1 from public.notifications where type = 'yeni_mesaj' and eposta_son_hata = 'engel-ya-da-sohbet-yok'), 'engel notuyla düştü');
delete from public.blocks where blocker_id = 'ee000002-0000-4000-8000-000000000002';

-- 5) Mesaj isteği ve doğrulanmamış e-posta -----------------------------------------------------
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a3-0000-4000-8000-0000000000a3', 'ee000001-0000-4000-8000-000000000001', 'istek');
insert into public.mesajlar (sohbet_id, gonderen, metin)
values ('ee0000a2-0000-4000-8000-0000000000a2', 'ee000001-0000-4000-8000-000000000001', 'doğrulanmamış');
update public.notifications set eposta_sonraki_at = now() - interval '1 minute' where eposta_gonderildi_at is null;
select e.bekle((select count(*) = 0 from e.al() where tur in ('mesaj_istegi', 'yeni_mesaj')), 'istek ve doğrulanmamış alıcıya e-posta yok');
select e.bekle(exists (select 1 from public.notifications where type = 'mesaj_istegi' and recipient_id = 'ee000004-0000-4000-8000-000000000004'), 'istek zil bildirimi duruyor');

-- 6) A4/A5 korunuyor ------------------------------------------------------------------------------
select e.bekle((select bool_and(push_son_hata = 'cihaz-yok') from public.notifications where type in ('yeni_mesaj', 'mesaj_istegi')), 'push eleme (A4) değişmedi');
select e.bekle(exists (select 1 from public.mesajlar where metin = 'tercih kapalı'), 'mesaj gönderimi etkilenmedi');

-- 7) Beş eski tür: regresyon ------------------------------------------------------------------------
truncate alinan;
insert into public.notifications (recipient_id, type, title, body, target_url) values
  ('ee000002-0000-4000-8000-000000000002', 'yeni_basvuru', 'Yeni başvuru', 'g', '/sirket/basvuranlar'),
  ('ee000002-0000-4000-8000-000000000002', 'takip_ilan', 'Takip ilanı', 'g', '/ilan/x'),
  ('ee000002-0000-4000-8000-000000000002', 'sirket_onaylandi', 'Onaylandı', 'g', '/sirket'),
  ('ee000002-0000-4000-8000-000000000002', 'sahiplenme_onaylandi', 'Sahiplenme', 'g', '/sirket'),
  ('ee000002-0000-4000-8000-000000000002', 'haftalik_ozet', 'Özet', 'g', '/');
select e.bekle((select count(*) = 5 from public.notifications where type in ('yeni_basvuru','takip_ilan','sirket_onaylandi','sahiplenme_onaylandi','haftalik_ozet')
                  and eposta_sonraki_at <= now() and eposta_gonderildi_at is null), 'eski türler hemen kuyrukta (bir saat kuralı yalnız mesaj)');
insert into alinan select * from e.al();
select e.bekle((select count(distinct tur) = 5 from alinan where tur in ('yeni_basvuru','takip_ilan','sirket_onaylandi','sahiplenme_onaylandi','haftalik_ozet')), 'beş eski tür kuyruktan çıkıyor');
update public.bildirim_tercihleri set yeni_basvuru_eposta = false, takip_ilan_eposta = false, haftalik_ozet_eposta = false
 where user_id = 'ee000002-0000-4000-8000-000000000002';
insert into public.notifications (recipient_id, type, title) values
  ('ee000002-0000-4000-8000-000000000002', 'yeni_basvuru', 'B2'),
  ('ee000002-0000-4000-8000-000000000002', 'takip_ilan', 'T2'),
  ('ee000002-0000-4000-8000-000000000002', 'haftalik_ozet', 'H2'),
  ('ee000002-0000-4000-8000-000000000002', 'sirket_onaylandi', 'S2');
truncate alinan;
insert into alinan select * from e.al();
select e.bekle((select count(*) = 1 and bool_and(tur = 'sirket_onaylandi') from alinan), 'eski tercih kuralları aynı (yalnız hoş geldin tercihsiz)');
select e.bekle((select count(*) = 3 from public.notifications where title in ('B2','T2','H2') and eposta_son_hata = 'tercih-kapali'), 'eski türlerde tercih kapalı notu');

-- 8) Zamanlayıcı ve yetki ------------------------------------------------------------------------------
select e.bekle((select count(*) = 1 from cron.job where jobname = 'mesaj-epostasi' and schedule = '*/5 * * * *'), 'zamanlayıcı kayıtlı');
select e.bekle((select count(*) = 1 from cron.job where jobname = 'push-kuyrugu'), 'A4 zamanlayıcısı duruyor');
select e.bekle(not has_function_privilege('authenticated', 'public.mesaj_epostasi_bekliyor_mu()', 'execute')
           and not has_function_privilege('anon', 'public.bildirim_eposta_kuyruktan_al(integer,integer)', 'execute'), 'işlevler kullanıcıya kapalı');

rollback;
