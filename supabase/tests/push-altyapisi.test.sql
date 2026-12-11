-- TELEFON BİLDİRİMİ ALTYAPISI (20270306010000, mobil A4)
--
-- Yerel test veritabanında koşuyor; tek işlem, sonunda ROLLBACK.
-- ÜRETİME UYGULANMIYOR. Kişiler kurgu (@ornek.test).
--
-- Sınananlar:
--   1. Kullanıcı yalnız KENDİ cihazını görür ve siler, doğrudan ekleyemez.
--   2. Kuyruk işlevleri anon ve authenticated için kapalı.
--   3. Push türü olmayan ve cihazı olmayan bildirim kuyruğa girmez,
--      dışarıya çağrı atılmaz.
--   4. Aynı satır ikinci kez verilmez, gönderilen bir daha gelmez.
--   5. Tercihi kapalı alıcıya gitmez.
--   6. Zamanlayıcı kayıtlı, GERİ ALMA bloğu temiz geri alıyor.

\set ON_ERROR_STOP on
set client_min_messages = notice;

begin;

create schema if not exists p;
create or replace function p.bekle(kosul boolean, ad text) returns void
language plpgsql as $$
begin
  if kosul then raise notice 'GECTI  %', ad;
  else raise exception 'DUSTU  %', ad; end if;
end $$;
create or replace function p.kimlik(k uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', k::text, 'role', 'authenticated')::text, true);
end $$;
create or replace function p.anonim() returns void
language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;
create or replace function p.yonetici() returns void
language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;
grant usage on schema p to authenticated, anon;
grant execute on all functions in schema p to authenticated, anon;

-- Fikstür: iki kurgu öğrenci
do $$
declare k uuid;
begin
  foreach k in array array['bb000001-0000-4000-8000-000000000001'::uuid, 'bb000002-0000-4000-8000-000000000002'::uuid] loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
    values (k, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', k::text || '@ornek.test', '', now(), now(), now())
    on conflict (id) do nothing;
    insert into public.profiles (id, email, full_name) values (k, k::text || '@ornek.test', 'Push ' || right(k::text, 2))
    on conflict (id) do nothing;
  end loop;
end $$;

select p.bekle((select count(*) = 0 from public.notifications where push_gonderildi_at is null), 'başlangıçta bekleyen push yok (geçmiş gönderilmiş)');

-- 1) Cihaz kaydı ve erişim ------------------------------------------------
select p.kimlik('bb000001-0000-4000-8000-000000000001');
select public.push_cihazi_kaydet('ExponentPushToken[u1-cihaz]', 'android');
select p.bekle((select count(*) = 1 from public.push_cihazlari), 'U1 kendi cihazını görüyor');

select p.kimlik('bb000002-0000-4000-8000-000000000002');
select p.bekle((select count(*) = 0 from public.push_cihazlari), 'U2 U1''in cihazını göremiyor');
delete from public.push_cihazlari where token = 'ExponentPushToken[u1-cihaz]';
select p.yonetici();
select p.bekle((select count(*) = 1 from public.push_cihazlari where token = 'ExponentPushToken[u1-cihaz]'), 'U2 U1''in cihazını silemiyor');

select p.kimlik('bb000002-0000-4000-8000-000000000002');
do $$
begin
  insert into public.push_cihazlari (token, user_id, platform)
  values ('ExponentPushToken[sahte]', 'bb000001-0000-4000-8000-000000000001', 'android');
  raise exception 'DUSTU  doğrudan ekleme kapalı';
exception when insufficient_privilege then raise notice 'GECTI  doğrudan ekleme kapalı';
end $$;
do $$
begin
  perform public.push_cihazi_kaydet('gecersiz-adres', 'android');
  raise exception 'DUSTU  geçersiz adres reddi';
exception when check_violation then raise notice 'GECTI  geçersiz adres reddi';
end $$;

select p.anonim();
do $$
begin
  perform public.push_cihazi_kaydet('ExponentPushToken[anon]', 'android');
  raise exception 'DUSTU  anonim kayıt kapalı';
exception when insufficient_privilege then raise notice 'GECTI  anonim kayıt kapalı';
end $$;

-- 2) Kuyruk işlevleri kapalı ----------------------------------------------
select p.kimlik('bb000001-0000-4000-8000-000000000001');
do $$
declare f text;
begin
  foreach f in array array[
    'select public.push_kuyruktan_al(1, 1)',
    'select public.push_isaretle(gen_random_uuid(), true, null)',
    'select public.push_cihazi_sil(''x'')',
    'select public.push_tetik_dogrula(''x'')',
    'select public.push_tetik_cagir()'
  ] loop
    begin
      execute f;
      raise exception 'DUSTU  kullanıcı çağıramaz: %', f;
    exception when insufficient_privilege then raise notice 'GECTI  kullanıcı çağıramaz: %', f;
    end;
  end loop;
end $$;

-- 3) Satır yazılırken eleme ve çağrı ----------------------------------------
select p.yonetici();
create temp table istek_oncesi as select count(*) as n from net.http_request_queue;

insert into public.notifications (recipient_id, type, title)
values ('bb000001-0000-4000-8000-000000000001', 'baglanti_istegi', 'Bağlantı isteği');
select p.bekle((select push_son_hata = 'tur-disi' and push_gonderildi_at is not null from public.notifications where type = 'baglanti_istegi' and recipient_id = 'bb000001-0000-4000-8000-000000000001'), 'push türü olmayan kuyruğa girmiyor');

insert into public.notifications (recipient_id, type, title)
values ('bb000002-0000-4000-8000-000000000002', 'inceleniyor', 'Başvurun inceleniyor');
select p.bekle((select push_son_hata = 'cihaz-yok' from public.notifications where recipient_id = 'bb000002-0000-4000-8000-000000000002'), 'cihazı olmayan kuyruğa girmiyor');
select p.bekle((select count(*) from net.http_request_queue) = (select n from istek_oncesi), 'gerek yokken dışarıya çağrı yok');

insert into public.notifications (recipient_id, type, title, target_url)
values ('bb000001-0000-4000-8000-000000000001', 'inceleniyor', 'Başvurun inceleniyor', '/basvurularim');
select p.bekle((select count(*) from net.http_request_queue where url like '%/functions/v1/push-tetik') = 1, 'cihazı olana push çağrısı kuyrukta');
select p.bekle(public.push_bekleyen_var_mi(), 'zamanlayıcı bekleyeni görüyor');

-- 4) Kuyruk: tek sefer ---------------------------------------------------------
create temp table alinan as select * from public.push_kuyruktan_al(10, 5);
select p.bekle((select count(*) = 1 from alinan), 'kuyruktan bir satır');
select p.bekle((select tokenlar = array['ExponentPushToken[u1-cihaz]'] and baslik = 'Başvurun inceleniyor' from alinan), 'satır doğru alıcı adresiyle');
select p.bekle((select count(*) = 0 from public.push_kuyruktan_al(10, 5)), 'kilitli satır ikinci kez verilmiyor');
select public.push_isaretle((select id from alinan), true, null);
update public.notifications set push_sonraki_at = now() - interval '1 hour' where id = (select id from alinan);
select p.bekle((select count(*) = 0 from public.push_kuyruktan_al(10, 5)), 'gönderilen bir daha gelmiyor');
select p.bekle(not public.push_bekleyen_var_mi(), 'zamanlayıcı boşta çağırmıyor');

-- Başarısız gönderim yeniden denenir, sınırsız değil
insert into public.notifications (recipient_id, type, title) values ('bb000001-0000-4000-8000-000000000001', 'teklif', 'Teklif');
create temp table ikinci as select * from public.push_kuyruktan_al(10, 5);
select public.push_isaretle((select id from ikinci), false, 'kota');
select p.bekle((select push_gonderildi_at is null and push_sonraki_at > now() and push_denemeleri = 1 from public.notifications where id = (select id from ikinci)), 'hata sonrası bekleyerek yeniden deneme');

-- 5) Tercih kapalı ---------------------------------------------------------------
insert into public.bildirim_tercihleri (user_id, push_basvuru) values ('bb000001-0000-4000-8000-000000000001', false)
on conflict (user_id) do update set push_basvuru = false;
insert into public.notifications (recipient_id, type, title) values ('bb000001-0000-4000-8000-000000000001', 'olumsuz', 'Sonuç');
select p.bekle((select count(*) = 0 from public.push_kuyruktan_al(10, 5) where tur = 'olumsuz'), 'tercihi kapalıya gitmiyor');
select p.bekle((select push_son_hata = 'tercih-kapali' from public.notifications where type = 'olumsuz' and recipient_id = 'bb000001-0000-4000-8000-000000000001'), 'tercih kapalı olarak işaretlendi');

-- Hesap değişimi: aynı telefon başka hesaba geçer
select p.kimlik('bb000002-0000-4000-8000-000000000002');
select public.push_cihazi_kaydet('ExponentPushToken[u1-cihaz]', 'android');
select p.yonetici();
select p.bekle((select user_id = 'bb000002-0000-4000-8000-000000000002' from public.push_cihazlari where token = 'ExponentPushToken[u1-cihaz]'), 'aynı telefonda hesap değişince adres yeni hesaba geçiyor');

-- 6) Zamanlayıcı ve geri alma -------------------------------------------------
select p.bekle((select count(*) = 1 from cron.job where jobname = 'push-kuyrugu' and schedule = '*/5 * * * *'), 'zamanlayıcı kayıtlı');

select cron.unschedule('push-kuyrugu') where exists (select 1 from cron.job where jobname = 'push-kuyrugu');
drop trigger if exists push_tetik_bildirim on public.notifications;
drop trigger if exists push_satir_hazirla on public.notifications;
drop function if exists public.push_satir_hazirla();
drop function if exists public.push_tetikle_bildirim();
drop function if exists public.push_tetik_cagir();
drop function if exists public.push_bekleyen_var_mi();
drop function if exists public.push_kuyruktan_al(integer, integer);
drop function if exists public.push_isaretle(uuid, boolean, text);
drop function if exists public.push_cihazi_sil(text);
drop function if exists public.push_cihazi_kaydet(text, text);
drop function if exists public.push_tetik_dogrula(text);
drop function if exists public.push_turu_mu(text);
drop index if exists public.notifications_push_kuyrugu_idx;
alter table public.notifications drop column if exists push_gonderildi_at, drop column if exists push_denemeleri, drop column if exists push_sonraki_at, drop column if exists push_son_hata;
alter table public.bildirim_tercihleri drop column if exists push_basvuru, drop column if exists push_mesaj, drop column if exists push_uygun_ilan;
drop table if exists public.push_cihazlari;
delete from vault.secrets where name = 'push_tetik_anahtari';

select p.bekle(not exists (select 1 from pg_proc where proname like 'push\_%' and pronamespace = 'public'::regnamespace), 'geri alma: işlevler gitti');
select p.bekle(not exists (select 1 from information_schema.columns where table_schema = 'public' and column_name like 'push\_%'), 'geri alma: sütunlar ve tablo gitti');
select p.bekle(not exists (select 1 from cron.job where jobname = 'push-kuyrugu'), 'geri alma: zamanlayıcı gitti');
insert into public.notifications (recipient_id, type, title) values ('bb000001-0000-4000-8000-000000000001', 'inceleniyor', 'Geri alma sonrası');
select p.bekle(true, 'geri alma sonrası bildirim yazılabiliyor');

rollback;
