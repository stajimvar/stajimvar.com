-- Şirket yetki sınırlarının regresyon testi — TEK KULLANIMLIK VERİTABANI.
--
-- NEREDE ÇALIŞIYOR
--   .github/workflows/supabase-disposable-security-tests.yml
--   `supabase db reset --local --no-seed` ile migration'lar sıfırdan
--   uygulanıp bu dosya psql `ON_ERROR_STOP=1` ile çalıştırılıyor.
--   Yani bu dosya aynı zamanda TEMİZ MIGRATION DUMANI TESTİ: bir
--   migration sıfırdan uygulanamıyorsa iş burada düşüyor.
--
-- NEDEN PRODUCTION'DA DEĞİL
--   Test kendi kullanıcılarını, şirketlerini ve başvurusunu YARATIYOR.
--   Üretim verisine bağlı bir test hem kırılgan olur hem de gerçek
--   kullanıcı kaydına dokunma riski taşır.
--
-- BAŞARISIZLIK NASIL ANLAŞILIYOR
--   Her kontrol `raise exception` ile düşüyor. psql ON_ERROR_STOP=1
--   olduğu için iş adımı kırmızıya dönüyor ve dağıtım durmuş oluyor.
--
-- KURULUM
--   Kullanıcı A → Şirket A (doğrulanmış, bir ilanı ve bir başvurusu var)
--   Kullanıcı B → Şirket B (doğrulanmış)
--   Öğrenci C   → Şirket A'nın ilanına başvurmuş
--
-- Beklenen: B, A'nın hiçbir şeyine dokunamaz ve C'nin verisini göremez.

begin;

-- ------------------------------------------------------------- yardımcı

create or replace function pg_temp.bekle(kosul boolean, ad text)
returns void language plpgsql as $$
begin
  if not kosul then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: %', ad
      using errcode = 'check_violation';
  end if;
  raise notice 'gecti: %', ad;
end;
$$;

-- Bir yazma girişiminin ENGELLENDİĞİNİ doğrular: ya sıfır satır etkilenir
-- ya da RLS hata yükseltir. İkisi de "engellendi" demek.
create or replace function pg_temp.yazma_engellendi_mi(sorgu text)
returns boolean language plpgsql as $$
declare n int;
begin
  execute sorgu;
  get diagnostics n = row_count;
  return n = 0;
exception when others then
  return true;
end;
$$;

/*
  SADE AKIŞ ENGELİ — YALNIZ O KURALIN HATASI SAYILIYOR

  `yazma_engellendi_mi` HER hatayı "engellendi" sayıyor; ilgisiz bir
  hata (yazım yanlışı, kısıt) da testi geçirirdi. Kaldırılan işlemler
  (20261204010000) için yalnız sade akış korumasının kendi mesajı
  kabul ediliyor. Sorgu hatasız çalışırsa (0 satır dahil) engel YOK.
*/
create or replace function pg_temp.sade_akis_engeli_mi(sorgu text)
returns boolean language plpgsql as $$
begin
  execute sorgu;
  return false;
exception when others then
  return sqlerrm like '%sade başvuru akışında kaldırıldı%';
end;
$$;

-- ------------------------------------------------------------- kurulum

create temp table k on commit drop as
select
  '00000000-0000-4000-8000-00000000000a'::uuid as a,
  '00000000-0000-4000-8000-00000000000b'::uuid as b,
  '00000000-0000-4000-8000-00000000000c'::uuid as c,
  '00000000-0000-4000-8000-00000000000d'::uuid as d,
  '00000000-0000-4000-8000-00000000000e'::uuid as e,
  -- YONETICI KIMLIGI
  --
  -- Fiksturde hic yonetici yoktu: a/b/d sirket, c/e ogrenci. Ilan
  -- onayi artik YALNIZ yoneticide oldugu icin akisin ortasinda bir
  -- yonetici gerekiyor. Ayri bir kimlik: mevcut birinin rolunu
  -- degistirmek, yukaridaki yetki yukselmesi testlerinin varsaydigi
  -- durumu bozardi.
  '00000000-0000-4000-8000-00000000000f'::uuid as f;

-- `authenticated` rolüne geçildikten sonra da okunabilmeli.
grant select on k to authenticated;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
select x.id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated',
       x.eposta, '', now(), now(), now()
from (select a as id, 'a@test-a.com' as eposta from k
      union all select b, 'b@test-b.com' from k
      union all select c, 'c@ogrenci.test' from k
      union all select d, 'd@test-d.com' from k
      union all select e, 'e@ogrenci.test' from k
      -- YONETICI KIMLIGI BURAYA DA GIRMELI
      --
      -- `profiles.id` auth.users(id) referans veriyor. Yonetici kimligini
      -- (f) yalnizca profiles listesine ekleyip burayi atlamisim ve
      -- kosu su hatayla dustu:
      --   insert or update on table "profiles" violates foreign key
      --   constraint "profiles_id_fkey"
      -- Iki liste ayni kimlikleri tasimak zorunda.
      union all select f, 'f@yonetim.test' from k) x
on conflict (id) do nothing;

-- Kurulum service_role kimliğiyle: guard_listing_publish yayına çıkmayı
-- yönetici onayına bağlıyor ve kurulum satırını reddederdi.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

/*
  auth.users'a satır eklenince `handle_new_user` tetikleyicisi profiles ve
  student_profiles satırlarını KENDİSİ açıyor. Bu yüzden burada insert
  değil upsert yapılıyor; aksi halde kurulum birincil anahtar çakışmasıyla
  düşüyor (ölçüldü).
*/
insert into public.profiles (id, email, role)
select a, 'a@test-a.com', 'company'::user_role from k
union all select b, 'b@test-b.com', 'company'::user_role from k
union all select c, 'c@ogrenci.test', 'student'::user_role from k
union all select d, 'd@test-d.com', 'company'::user_role from k
union all select e, 'e@ogrenci.test', 'student'::user_role from k
union all select f, 'f@yonetim.test', 'admin'::user_role from k
on conflict (id) do update set role = excluded.role;

insert into public.student_profiles (id, university, department, is_open_to_offers)
select c, 'Test Universitesi', 'Bilgisayar Muhendisligi', true from k
on conflict (id) do update
  set university = excluded.university,
      department = excluded.department,
      is_open_to_offers = excluded.is_open_to_offers;

/* Basvuruda profil fotografi zorunlu (20270224010000): C basvurabilsin diye fotograf. */
update public.profiles set avatar_url = 'https://ornek.test/foto-c.jpg' where id = (select c from k);

insert into public.student_projects (student_id, title, description)
select c, 'Test projesi', 'aciklama' from k;

insert into public.student_skills (student_id, name)
select c, 'React' from k;

-- Logo, sektör, konum ve açıklama: ilan yayına gönderilirken şart
-- (20270129010000). Boş bırakılırsa ilan kontrolü haklı olarak düzeltme ister.
insert into public.companies (id, name, slug, verified, origin, website_url, logo_url, industry, location, description) values
 ('11111111-aaaa-4000-8000-000000000001'::uuid, 'Sirket A', 'test-sirket-a', true, 'manual', 'https://test-a.com',
  'https://test-a.com/logo.png', 'Yazilim', 'Istanbul', 'Test sirketi A.'),
 ('11111111-bbbb-4000-8000-000000000002'::uuid, 'Sirket B', 'test-sirket-b', true, 'manual', 'https://test-b.com',
  'https://test-b.com/logo.png', 'Yazilim', 'Ankara', 'Test sirketi B.');

insert into public.company_members (company_id, user_id, recruiter_role, is_owner)
select '11111111-aaaa-4000-8000-000000000001'::uuid, a, 'Owner', true from k
union all
select '11111111-bbbb-4000-8000-000000000002'::uuid, b, 'Owner', true from k;

insert into public.listings (id, company_id, title, status, origin, application_method, apply_url)
values ('22222222-aaaa-4000-8000-000000000001'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Stajyeri', 'published', 'employer_posted', 'external', 'https://test-a.com/basvur');

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at,
                                 profile_snapshot)
select '33333333-aaaa-4000-8000-000000000001'::uuid, '22222222-aaaa-4000-8000-000000000001'::uuid, c,
       80, 'internal', 'not_required', 'web', now(), '{"ad":"Aday C"}'::jsonb
from k;

-- A'nın ikinci ilanı: TASLAK.
--
-- "Taslağı yayınla" adımı gerçek panel akışının ortasında duruyor
-- (yeni ilan → düzenle → yayınla) ama regresyonda karşılığı yoktu:
-- yalnızca yayındaki ilanı KAPATMA test ediliyordu. guard_listing_publish
-- yayına çıkmayı kısıtlıyor ve bu yol hiç ölçülmemişti.
insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-aaaa-4000-8000-000000000002'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Taslak Stajyeri', 'draft', 'employer_posted', 'internal');

-- B ŞİRKETİNİN İLANI
--
-- CV kopyalarının şirketler arasında sızmadığını ölçmek için gerekiyor:
-- aynı öğrenci hem A'ya hem B'ye başvuruyor ve her başvurunun kendi
-- kopyası var. A, B'ye giden kopyayı görememeli.
insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-bbbb-4000-8000-000000000003'::uuid, '11111111-bbbb-4000-8000-000000000002'::uuid,
        'B Stajyeri', 'published', 'employer_posted', 'internal');

-- DOĞRULANMAMIŞ ŞİRKET D
--
-- CV testleri için gerekiyor: doğrulanmış şirket kendi başvuranının
-- CV'sini okuyabilmeli, DOĞRULANMAMIŞ şirket okuyamamalı. Ürün kuralı
-- da bu (lib/sirket-kademe.mjs · adayGorebilir): doğrulama gelene kadar
-- şirket başvuru SAYISINI görüyor, adayın kim olduğunu görmüyor.
insert into public.companies (id, name, slug, verified, origin, website_url, logo_url, industry, location, description) values
 ('11111111-dddd-4000-8000-000000000004'::uuid, 'Sirket D', 'test-sirket-d', false, 'manual', 'https://test-d.com',
  'https://test-d.com/logo.png', 'Yazilim', 'Izmir', 'Test sirketi D.');

insert into public.company_members (company_id, user_id, recruiter_role, is_owner)
select '11111111-dddd-4000-8000-000000000004'::uuid, d, 'Owner', true from k;

insert into public.listings (id, company_id, title, status, origin, application_method, apply_url)
values ('22222222-dddd-4000-8000-000000000004'::uuid, '11111111-dddd-4000-8000-000000000004'::uuid,
        'D Stajyeri', 'published', 'employer_posted', 'external', 'https://test-d.com/basvur');

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via)
select '33333333-dddd-4000-8000-000000000004'::uuid, '22222222-dddd-4000-8000-000000000004'::uuid, c,
       70, 'internal', 'not_required', 'web'
from k;

-- ÖĞRENCİ C'NİN CV DOSYALARI
--
--   {c}/profil/cv-a.pdf        → profildeki GÜNCEL belge (CV-A)
--   {c}/basvurular/snap-a.pdf  → A ilanına başvuru anındaki KOPYA
--
-- İkisi ayrı dosya; profil belgesi değişince kopya değişmiyor. Test
-- tam olarak bunu ölçüyor.
insert into storage.objects (bucket_id, name, owner, owner_id, metadata)
select 'cvs', c::text || '/profil/cv-a.pdf', c, c::text, '{"mimetype":"application/pdf"}'::jsonb from k
union all
select 'cvs', c::text || '/basvurular/snap-a.pdf', c, c::text, '{"mimetype":"application/pdf"}'::jsonb from k;

update public.student_profiles
   set cv_path = (select c::text from k) || '/profil/cv-a.pdf'
 where id = (select c from k);

update public.applications
   set cv_snapshot_path = (select c::text from k) || '/basvurular/snap-a.pdf'
 where id = '33333333-aaaa-4000-8000-000000000001'::uuid;

-- Uygunluk doğrulaması testleri için bir burs kaydı. Kayıt olmadan
-- "yazamadı" kontrolü boş tabloda kendiliğinden geçerdi.
insert into public.opportunities (id, slug, title, organization_name, opportunity_type,
                                  source_url, status)
values ('44444444-aaaa-4000-8000-000000000001'::uuid, 'test-burs', 'Test Bursu',
        'Test Vakfi', 'scholarship', 'https://test-vakfi.test/burs', 'published');

-- ------------------------------------------------- KULLANICI B SALDIRIYOR

select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.companies set description='IDOR' where id='11111111-aaaa-4000-8000-000000000001'$q$),
  'B, A sirketinin profilini duzenleyemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.companies set verified=true where id='11111111-bbbb-4000-8000-000000000002'$q$),
  'B, kendi sirketini verified yapamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.company_members (company_id,user_id,recruiter_role,is_owner)
     values ('11111111-aaaa-4000-8000-000000000001','00000000-0000-4000-8000-00000000000b','Owner',true)$q$),
  'B, A sirketine uye ekleyemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set title='IDOR' where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'B, A ilanini duzenleyemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from public.listings where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'B, A ilanini silemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id,title,status,origin)
     values ('11111111-aaaa-4000-8000-000000000001','IDOR','draft','employer_posted')$q$),
  'B, A adina ilan acamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.profiles set role='admin' where id='00000000-0000-4000-8000-00000000000b'$q$),
  'B, kendini admin yapamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_extended' where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'B, A basvurusunun durumunu degistiremez');

select pg_temp.bekle(
  (select count(*) = 0 from public.applications a
     join public.listings l on l.id = a.listing_id
    where l.company_id = '11111111-aaaa-4000-8000-000000000001'::uuid),
  'B, A basvurularini okuyamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_profiles where id = (select c from k)),
  'B, basvurmamis ogrencinin profilini okuyamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_projects where student_id = (select c from k)),
  'B, basvurmamis ogrencinin projelerini okuyamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_skills where student_id = (select c from k)),
  'B, basvurmamis ogrencinin yeteneklerini okuyamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.company_members
    where company_id = '11111111-aaaa-4000-8000-000000000001'::uuid),
  'B, A sirketinin uyelerini goremez');

-- --------------------------------------------- KULLANICI A MEŞRU İŞLERİ
--
-- Kilit sıkılaştıkça meşru akışın da kırılmadığını doğrulamak şart:
-- yalnızca "engellendi" testi yazmak, her şeyi kapatan bir düzeltmeyi
-- yeşil gösterirdi.

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.companies set description='mesru', industry='Teknoloji'
      where id='11111111-aaaa-4000-8000-000000000001'$q$),
  'A, kendi sirket profilini duzenleyebilir');

select pg_temp.bekle(
  (select count(*) = 1 from public.applications a
     join public.listings l on l.id = a.listing_id
    where l.company_id = '11111111-aaaa-4000-8000-000000000001'::uuid),
  'A, kendi ilanina gelen basvuruyu gorebilir');

-- GENİŞ PROFİL ERİŞİMİ KAPALI (20261121010000)
--
-- Eskiden A, başvuran öğrencinin student_profiles satırını sütun kısıtı
-- olmadan (not ortalaması, ücret beklentisi dahil) okuyabiliyordu ve bu
-- test bunu "meşru" diye bekliyordu. Artık şirket öğrenci tablolarını
-- doğrudan okuyamıyor; rızanın kapsadığı alanlar başvuru kimliğiyle
-- sunucu işlevinden geliyor.
select pg_temp.bekle(
  (select count(*) = 0 from public.student_profiles where id = (select c from k)),
  'A, basvuran ogrencinin profil TABLOSUNU dogrudan okuyamaz (gpa, tercihler)');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_projects where student_id = (select c from k)),
  'A, basvuranin proje tablosunu dogrudan okuyamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_skills where student_id = (select c from k)),
  'A, basvuranin yetenek tablosunu dogrudan okuyamaz');

select pg_temp.bekle(
  (select (s->>'riza')::boolean and not ((s->'guncel') ? 'gpa') and not ((s->'guncel') ? 'telefon')
     from (select public.basvuru_aday_guncel_profili('33333333-aaaa-4000-8000-000000000001') s) x),
  'A, basvuranin riza kapsamindaki guncel profilini sunucu isleviyle gorur');

select pg_temp.bekle(
  (select coalesce(array_length(public.basvuru_aday_yetenekleri('33333333-aaaa-4000-8000-000000000001'), 1), 0) >= 1),
  'A, basvuranin yeteneklerini sunucu isleviyle gorur');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='under_review'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, kendi basvurusunun durumunu degistirebilir');

-- ------------------------ BAŞVURU DURUMU: ŞİRKET ADAY ADINA KARAR VEREMEZ
--
-- Ölçüldü: işveren güncelleme politikasının WITH CHECK ifadesi YOKTU.
-- Doğrulanmış bir şirket başvuruyu `withdrawn` yapabiliyor, yani
-- öğrencinin kendi başvuru sayfasında "Başvurunu geri çektin" cümlesini
-- doğurabiliyordu. Geri çekmek adayın kararı; şirket bir adayı
-- reddedebilir ama onun adına vazgeçemez.
--
-- Arayüzde de bu değer şirketin seçeneklerinde yok
-- (lib/basvuru-durumu.mjs · SIRKET_DURUMLARI) ama düğme gizlemek
-- güvenlik değildir; kural burada sınanıyor.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='withdrawn'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, adayin basvurusunu ADAY ADINA geri cekemez');

select pg_temp.bekle(
  (select status::text = 'under_review'
     from public.applications where id='33333333-aaaa-4000-8000-000000000001'::uuid),
  'Reddedilen geri cekme denemesi durumu degistirmedi');

-- Meşru karar kapanmıyor: reddetmek şirketin hakkı.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='rejected'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, adayi reddedebilir');

-- Damga tetikleyiciden geliyor: "ne zaman karar verildi" uydurulmuyor.
select pg_temp.bekle(
  (select status_changed_at is not null
     from public.applications where id='33333333-aaaa-4000-8000-000000000001'::uuid),
  'Durum degisince status_changed_at damgalaniyor');

-- SADE AKIŞ (20261204010000): görüşme aşaması ve davet alanları şirket
-- tarafında KALDIRILDI. Bu iddia önce "A, mülakat aşamasında tarih
-- yazabilir" diyordu; artık sunucu reddediyor. Aşama ve tarih ayrı ayrı
-- sınanıyor ki biri açık kalırsa yakalansın.
select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications set status='interview_scheduled',
        interview_date='2026-09-15'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, gorusme asamasina gecemez (sade akis, sunucuda)');

select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications set interview_date='2026-09-15'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, gorusme tarihi yazamaz (sade akis, sunucuda)');

select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications set status='technical_assessment'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, degerlendirme asamasina gecemez (sade akis, sunucuda)');

/*
  SIRA ARTIĞI BIRAKILMIYOR

  Bu blok başvurunun durumunu değiştiriyor. Daha önce böyle bir blok
  şirketi `verified=false` bırakmış ve SONRAKİ bütün testler sessizce
  doğrulanmamış şirketle çalışmıştı. Durum eski değerine geri alınıyor
  ve geri alındığı DOĞRULANIYOR.
*/
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='under_review', interview_date=null
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, durumu geri alabilir (akis tek yonlu degil)');

select pg_temp.bekle(
  (select status::text = 'under_review' and interview_date is null
     from public.applications where id='33333333-aaaa-4000-8000-000000000001'::uuid),
  'Durum testleri sonrasi basvuru eski haline dondu');

-- ---------------------------- İLAN KOLONLARI: İÇERİK EVET, SİNYAL HAYIR
--
-- RLS bir şirketi kendi SATIRLARIYLA sınırlıyor ama satır güvenliği kolon
-- güvenliği değil. Tablo düzeyinde UPDATE yetkisi varken şirket, kendi
-- ilanının kaynak sağlığı ve doğrulama alanlarını da yazabiliyordu:
-- `source_status='acik'`, `source_verified_at=now()` diyerek ilanı
-- platform tarafından az önce doğrulanmış gibi gösterebilirdi. O alanlar
-- öğrenciye tazelik sinyali olarak gösteriliyor.
--
-- Aşağıdaki testler sınırın iki yanını da tutuyor: içerik alanları
-- yazılabilmeli, sistem alanları yazılamamalı. Yalnızca "engellendi"
-- testi yazmak, her şeyi kapatan bir düzeltmeyi yeşil gösterirdi.

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.listings
       set title='Guncellenmis ilan basligi', description='yeni aciklama',
           city='Izmir', application_deadline='2026-12-31'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kendi ilaninin ICERIK alanlarini duzenleyebilir');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.listings set status='closed'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kendi ilanini kapatabilir');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set source_status='acik'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kendi ilaninin source_status alanini YAZAMAZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set source_verified_at=now()
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kendi ilaninin source_verified_at alanini YAZAMAZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set source_checked_at=now(), last_seen_at=now()
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, tarama zaman damgalarini YAZAMAZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set source_url='https://sahte.test', content_hash='x',
                                 deactivation_reason='yok'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kaynak ve provenance alanlarini YAZAMAZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set applicants_count=999
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, basvuru sayacini YAZAMAZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set featured=true
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, kendi ilanini one cikan yapamaz');

-- İlan bir kez açıldıktan sonra kime ait olduğu ve nereden geldiği
-- değişmemeli: ikisi de yalnızca INSERT'te veriliyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set company_id='11111111-bbbb-4000-8000-000000000002'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, ilani baska sirkete tasiyamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set origin='scraped'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, ilanin kaynagini (origin) sonradan degistiremez');

-- ------------------------------------------- YENİ İLAN AÇARKEN
--
-- Şirket ilan açabilmeli; ama istek gövdesine ayrıcalıklı bir kolon
-- eklerse istek DÜŞMELİ, alan sessizce yok sayılmamalı.

-- YÜK, PANELİN GERÇEKTEN GÖNDERDİĞİ ALAN KÜMESİ
--
-- Kolon yetkisi, ifadede ADI GEÇEN her kolon için aranıyor. Bu yüzden
-- teste fazladan bir alan yazmak testi bozuyor: istek o alan yüzünden
-- düşüyor ve asıl sınanan ayrıcalıklı alan YANLIŞ NEDENLE engellenmiş
-- görünüyor. İki kez yaşandı — önce `id` ile, sonra `apply_url` ve
-- `application_method` yetkiden çıkınca. Listeyi form modülüyle
-- hizalı tut: tests/ilan-kolon-yetkileri.test.mjs bunu bağlıyor.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, city, work_type,
        mandatory_staj_accepted, voluntary_staj_accepted, term, duration,
        is_paid, stipend_text, description,
        application_deadline, origin, status, posted_at)
     values ('11111111-aaaa-4000-8000-000000000001', 'Yeni Stajyer', 'Izmir',
             'On-site', true, false, 'All Year', '3 ay', true,
             'Asgari staj ucreti',
             'aciklama', '2026-12-31', 'employer_posted', 'draft', now())$q$),
  'A, panelin gonderdigi yukle yeni ilan acabilir');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, status, origin, source_status)
     values ('11111111-aaaa-4000-8000-000000000001', 'Sahte Taze Ilan', 'draft',
             'employer_posted', 'acik')$q$),
  'A, ilan acarken source_status GONDEREMEZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, status, origin,
                                  source_verified_at, last_seen_at)
     values ('11111111-aaaa-4000-8000-000000000001', 'Sahte Dogrulanmis', 'draft',
             'employer_posted', now(), now())$q$),
  'A, ilan acarken dogrulama damgalarini GONDEREMEZ');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, status, origin,
                                  featured, applicants_count)
     values ('11111111-aaaa-4000-8000-000000000001', 'Sahte One Cikan', 'draft',
             'employer_posted', true, 500)$q$),
  'A, ilan acarken featured ve basvuru sayacini GONDEREMEZ');

-- ------------------------- BAŞVURU YOLU ŞİRKETİN SEÇİMİ DEĞİL
--
-- "Kendi sitemizden" seçeneği kaldırıldı: şirketin açtığı ilan her zaman
-- StajımVar üzerinden başvuru alıyor. Formdan seçeneği kaldırmak
-- istemciyi değiştirir, kuralı değiştirmez — istek gövdesine
-- `application_method: 'external'` yazan biri eski davranışı
-- sürdürebilirdi. Kural burada duruyor.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, status, origin,
                                  application_method, apply_url)
     values ('11111111-aaaa-4000-8000-000000000001', 'Disari Yonlendiren', 'draft',
             'employer_posted', 'external', 'https://test-a.com/kariyer')$q$),
  'A, ilani disari yonlendiren yontemle acamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set application_method='external',
                                 apply_url='https://test-a.com/kariyer'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, acilmis ilani sonradan disari yonlendiremez');

-- Sistem sabitlemesi: yöntem kolon varsayılanından geliyor.
select pg_temp.bekle(
  (select application_method = 'internal' and apply_url is null
     from public.listings where title = 'Yeni Stajyer'),
  'Sirketin actigi ilan internal basliyor ve adres tasimiyor');

-- Az önce açılan ilan sistem alanlarında GÜVENLİ VARSAYILANLARDAN
-- başlamalı: hiç bakılmamış, hiç doğrulanmamış, öne çıkarılmamış.
select pg_temp.bekle(
  (select source_status is null and source_verified_at is null
      and source_checked_at is null and last_seen_at is null
      and featured = false and applicants_count = 0
     from public.listings where title = 'Yeni Stajyer'),
  'Yeni ilan sistem alanlarinda guvenli varsayilanlarla basliyor');

-- ------------------------- BAŞVURULU İLAN SİLİNEMEZ, ARŞİVLENİR
--
-- `applications_listing_id_fkey` ON DELETE CASCADE: ilanı silmek o ilana
-- yapılmış her başvuruyu da siler — şirketin kaydını da, ÖĞRENCİNİN kendi
-- başvuru geçmişini de. Öğrenci bir satırın neden kaybolduğunu hiçbir
-- yerde göremezdi.
--
-- Kontrol arayüzde tutulamaz: doğrulanmamış şirket `applications`
-- tablosunu okuyamıyor, orada sayım sıfır döner ve başvurulu ilan
-- silinebilirdi.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from public.listings where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, basvuru almis kendi ilanini SILEMEZ');

select pg_temp.bekle(
  (select count(*) = 1 from public.applications
    where id = '33333333-aaaa-4000-8000-000000000001'),
  'Silme denemesinden sonra basvuru kaydi duruyor');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.listings set status='archived'
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'A, basvurulu ilani ARSIVLEYEBILIR');

select pg_temp.bekle(
  (select count(*) = 1 from public.applications
    where id = '33333333-aaaa-4000-8000-000000000001'),
  'Arsivlemeden sonra da basvuru kaydi duruyor');

-- Başvurusu olmayan ilan gerçekten silinebiliyor: kilidi her şeye
-- kapatan bir düzeltme de yanlış olurdu.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$delete from public.listings where title = 'Yeni Stajyer'$q$),
  'A, basvurusu olmayan ilani silebilir');

-- ---------------------- ŞİRKET ÜYESİ KENDİ İLANINA BAŞVURAMAZ
--
-- Şirket üyesi öğrenci görünümüne geçip kendi ilanını görebiliyor; oradan
-- başvurabilmesi kendi paneline sahte bir aday düşürüyordu.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.listings set status = 'published'
 where id = '22222222-aaaa-4000-8000-000000000001';

select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.applications (listing_id, student_id, application_method,
                                      email_delivery_status, created_via)
     values ('22222222-aaaa-4000-8000-000000000001',
             '00000000-0000-4000-8000-00000000000a',
             'internal', 'not_required', 'web')$q$),
  'A, KENDI sirketinin ilanina basvuramaz');

-- ------------------------------ TARAMA OTOMASYONU KISITLANMADI
--
-- Kolon yetkisi daraltılırken asıl işini yapan rol kırılmamalı: kaynak
-- sağlığı alanlarını yazan tarama otomasyonu ve Edge Function
-- service_role ile bağlanıyor ve tablo düzeyinde tam yetkili kalıyor.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.listings
       set source_status='acik', source_verified_at=now(),
           source_checked_at=now(), last_seen_at=now()
     where id='22222222-aaaa-4000-8000-000000000001'$q$),
  'service_role, kaynak sagligi alanlarini yazabilir');

-- ------------------------------------ DOĞRULANMAMIŞ ŞİRKET SINIRI
--
-- "İlan verebilmek" ile "öğrenci kişisel verisine erişebilmek" ayrı iki
-- izin. Doğrulama kalkınca aday verisi de kapanmalı.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.companies set verified = false
 where id = '11111111-aaaa-4000-8000-000000000001'::uuid;

select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from public.applications a
     join public.listings l on l.id = a.listing_id
    where l.company_id = '11111111-aaaa-4000-8000-000000000001'::uuid),
  'DOGRULANMAMIS sirket kendi basvurularini bile goremez');

select pg_temp.bekle(
  (select count(*) = 0 from public.student_profiles where id = (select c from k)),
  'DOGRULANMAMIS sirket basvuranin profilini goremez');

-- ------------------------------- BURS UYGUNLUK DOĞRULAMASI (yönetici işi)
--
-- `admin_set_opportunity_eligibility` bir bursun kısıtlarını "doğrulandı"
-- işaretliyor ve o damga kişiselleştirmeye giriyor. Normal bir kullanıcı
-- erişebilseydi, kısıtları hiç okunmamış bir bursu herkese açıkmış gibi
-- gösterebilirdi.
--
-- Damga sütunları `authenticated` rolünden REVOKE edilmiş durumda; ikinci
-- kontrol o iznin geri gelmediğini doğruluyor.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.admin_set_opportunity_eligibility(
       '44444444-aaaa-4000-8000-000000000001'::uuid,
       now(), 'departments', 'unrestricted')$q$),
  'B, burs uygunlugunu dogrulanmis isaretleyemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.opportunities set departments_verified_at = now()
     where id = '44444444-aaaa-4000-8000-000000000001'$q$),
  'B, uygunluk dogrulama damgasini dogrudan yazamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.opportunities set education_levels_verified_at = now()$q$),
  'B, seviye dogrulama damgasini dogrudan yazamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.opportunities set cities_verified_at = now()$q$),
  'B, sehir dogrulama damgasini dogrudan yazamaz');

-- --------------------------------- PANEL AKIŞI: TASLAĞI YAYINLA, BAŞVUR
--
-- Gerçek şirket hesabıyla yapılacak duman testinin adımları:
--   şirket: yeni ilan → düzenle → yayınla
--   öğrenci: başvur
--   şirket: başvuranlar → durum değiştir → kapat → arşivle
--
-- Kapatma, düzenleme, durum değiştirme, arşivleme ve silme yukarıda
-- ölçülüyordu; YAYINLAMA ve ÖĞRENCİ BAŞVURUSU ölçülmüyordu. İkisi de
-- akışın ortasında ve ikisi de tetikleyici/politika arkasında.

-- ÖNCE A'NIN DOĞRULAMASI GERİ AÇILIYOR
--
-- Bir üstteki blok ("DOGRULANMAMIS sirket ...") A'yı verified=false
-- yapıyor ve geri almıyordu. Bu ilk yazıldığında dosyanın son testiydi,
-- dolayısıyla zararsızdı; sonradan eklenen her test sessizce
-- DOĞRULANMAMIŞ bir şirketle çalışıyor.
--
-- Ölçüldü: bu yüzden "A, kendi taslagini yayina alabilir" kontrolü
-- kırmızı geldi — guard_listing_publish doğrulanmamış şirkette kurumsal
-- e-posta alan adı eşleşmesi arıyor ve A'nın hr_email'i boş. Yani hata
-- üründe değil, testlerin sırasındaydı. Aynı sebeple aşağıdaki CV
-- kontrolü de yanlış şirketle çalışacaktı.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.companies set verified = true
 where id = '11111111-aaaa-4000-8000-000000000001'::uuid;

select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select verified from public.companies
    where id = '11111111-aaaa-4000-8000-000000000001'::uuid),
  'Kurulum: A yeniden dogrulanmis durumda');

-- KURAL DEGISTI: SIRKET KENDI TASLAGINI YAYINA ALAMAZ
--
-- Bu blok eskiden "A, kendi taslagini yayina alabilir" bekliyordu ve
-- geciyordu: guard_listing_publish dogrulanmis sirkete ve kurumsal
-- e-posta alan adi eslesmesine ONAYSIZ yayin hakki veriyordu. Iki baypas
-- da kaldirildi (20261008010000): alan adi eslesmesi "bu kisi bu
-- sirkette calisiyor" icin makul bir sinyal ama ilanin ICERIGI hakkinda
-- hicbir sey soylemiyor.
--
-- A hala DOGRULANMIS durumda (yukarida geri acildi) ve yine de
-- yayinlayamiyor -- yani engel dogrulama eksikliginden degil, kuraldan
-- geliyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set status='published'
      where id='22222222-aaaa-4000-8000-000000000002'$q$),
  'A, dogrulanmis olsa bile kendi taslagini yayina ALAMAZ');

select pg_temp.bekle(
  (select status::text = 'draft' from public.listings
    where id = '22222222-aaaa-4000-8000-000000000002'::uuid),
  'Taslak taslak kaldi: reddedilen yazma satiri degistirmedi');

-- ------------------------------ OTOMATİK KONTROL (20261120010000)
--
-- Tarayıcının yayın yetkisi hâlâ yok (yukarıdaki iki test). Tek kapı
-- `ilan_yayina_gonder`: kontrol sunucuda çalışıyor, sorunsuz ilan
-- yönetici beklemeden yayına çıkıyor. Kontrolün iç parçaları ve karar
-- defteri tarayıcıya kapalı.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.ilan_kontrollerini_yeniden_dene(5)$q$),
  'A, kontrol yeniden deneme isini cagiramaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select count(*) from public.ilan_kontrolleri$q$),
  'A, kontrol defterini okuyamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.listings set kontrol_durumu = 'gecti'
      where id = '22222222-aaaa-4000-8000-000000000002'$q$),
  'A, ilanin kontrol durumunu yazamaz');

-- Iş tanımı 60 kelime: işveren ilanı en az 50 kelime (20270401010000).
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, city, work_type, term, duration,
        is_paid, stipend_text, description, origin, status, country_code)
     values ('11111111-aaaa-4000-8000-000000000001', 'Otomatik Kontrol Stajyeri', 'Izmir',
             'On-site', 'All Year', '20 is gunu', true, 'Asgari staj ucreti',
             repeat('Ekibimizde urun gelistirme sureclerine destek olacak bir stajyer ariyoruz. ', 6),
             'employer_posted', 'draft', 'TR')$q$),
  'A, yayina gondermek icin taslak kaydedebilir (ulke dahil; 20261213010000)');

-- ULKESIZ OFIS ILANI YAYINA CIKMAZ (20261213010000): ayni ilan ulke
-- secilmeden gonderilirse duzeltmeye doner.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.listings (company_id, title, city, work_type, term, duration,
        is_paid, stipend_text, description, origin, status)
     values ('11111111-aaaa-4000-8000-000000000001', 'Ulkesiz Kontrol Stajyeri', 'Izmir',
             'On-site', 'All Year', '20 is gunu', true, 'Asgari staj ucreti',
             repeat('Ekibimizde urun gelistirme sureclerine destek olacak bir stajyer ariyoruz. ', 6) || ' Ulkesiz.',
             'employer_posted', 'draft')$q$),
  'A, ulkesiz taslak kaydedebilir');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(format(
  'select public.ilan_yayina_gonder(%L)',
  (select id from public.listings where title = 'Ulkesiz Kontrol Stajyeri'))),
  'A, ulkesiz taslagi gonderebilir');

select pg_temp.bekle(
  (select status::text <> 'published' and kontrol_durumu = 'duzeltme'
          and kontrol_gerekceleri @> '[{"kural": "zorunlu.ulke"}]'::jsonb
     from public.listings where title = 'Ulkesiz Kontrol Stajyeri'),
  'Ulkesiz ofis ilani yayina cikmadi, ulke duzeltmesi istendi');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(format(
  'select public.ilan_yayina_gonder(%L)',
  (select id from public.listings where title = 'Otomatik Kontrol Stajyeri'))),
  'A, kendi taslagini yayina gonderebilir');

select pg_temp.bekle(
  (select status::text = 'published' and kontrol_durumu = 'gecti'
     from public.listings where title = 'Otomatik Kontrol Stajyeri'),
  'Sorunsuz ilan otomatik kontrolden gecip yayina cikti');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(format(
  'select public.ilan_yayina_gonder(%L)',
  (select id from public.listings where title = 'Otomatik Kontrol Stajyeri'))),
  'B, A sirketinin ilanini yayina gonderemez');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- YAYINA ALAN YONETICI
--
-- Akisin devami (ogrenci basvurusu) yayinda bir ilan istiyor; onu artik
-- yonetici yayina aliyor. `ilan_incele` tek islemde durumu, notu ve izi
-- yaziyor.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', f::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$select public.ilan_incele('22222222-aaaa-4000-8000-000000000002', 'onayla', 'Uygun')$q$),
  'Yonetici ilani onaylayabilir');

select pg_temp.bekle(
  (select status::text = 'published' and reviewed_at is not null
     from public.listings where id = '22222222-aaaa-4000-8000-000000000002'::uuid),
  'Onaylanan ilan published oldu ve inceleme izi dustu');

-- SIRKET UYESI RPC'YI CAGIRAMAZ: is_admin() iceride sorguluyor.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.ilan_incele('22222222-aaaa-4000-8000-000000000002', 'onayla', null)$q$),
  'Sirket uyesi ilan_incele cagiramaz');

-- KARAR BILDIRIM KUYRUGU (20261010010000): ilan_incele HER kararda
-- kuyrugu sifirliyor ve kuyruk RPC'leri de is_admin() gibi service_role'e
-- kapali -- burada dogrudan REVOKE ile kapali, sirket uyesi cagiramaz.
--
-- Kolon dogrudan service_role ile okunuyor: authenticated'a bu dort
-- kolona SELECT hic verilmedi (client'in ihtiyaci yok), o yuzden 'a'
-- rolunden okumak 42501 verir -- bu RLS ihlali degil, tasarim.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select pg_temp.bekle(
  (select karar_bildirim_at is null from public.listings
    where id = '22222222-aaaa-4000-8000-000000000002'::uuid),
  'Onaylanan ilan karar bildirim kuyruguna girdi (karar_bildirim_at null)');

select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.ilan_karar_bildirimi_kuyruktan_al(10, 10)$q$),
  'Sirket uyesi karar bildirim kuyrugunu cekemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.ilan_karar_bildirimi_kuyruk_isaretle('22222222-aaaa-4000-8000-000000000002', true, null)$q$),
  'Sirket uyesi karar bildirimini isaretleyemez');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.applications
       (listing_id, student_id, match_score, cover_letter, application_method,
        contact_share_consent_at, email_delivery_status, created_via)
     values ('22222222-aaaa-4000-8000-000000000002',
             '00000000-0000-4000-8000-00000000000c',
             60, 'On yazi', 'internal', now(), 'not_required', 'web')$q$),
  'C, yayina alinan ilana basvurabilir');

select pg_temp.bekle(
  (select count(*) = 1 from public.applications
    where listing_id = '22222222-aaaa-4000-8000-000000000002'::uuid
      and student_id = (select c from k)),
  'Basvuru kaydi gercekten olustu');

-- ------------------------------------------------------ CV DOSYA ERİŞİMİ
--
-- MODEL
--   student_profiles.cv_path       → öğrencinin GÜNCEL belgesi
--   applications.cv_snapshot_path  → o başvuru anındaki KOPYA
--
-- ANA KURAL: profildeki CV güncel belgedir, başvurudaki CV o anın
-- belgesidir. Öğrenci CV'sini sonradan değiştirirse ŞİRKETİN GÖRDÜĞÜ
-- BELGE DEĞİŞMEMELİ — yoksa şirket, değerlendirdiğinden başka bir
-- belgeye bakar.
--
-- ERİŞİM HEDEFİ
--   öğrenci        → yalnız kendi klasörü (oku/yaz/sil)
--   başka öğrenci  → hiçbir şey
--   şirket         → yalnız kendi ilanına gelen başvurunun BELGESİ,
--                    VE yalnız şirket doğrulanmışsa
--   service_role   → bakım için erişebilir
--
-- Şirketin okuduğu dosya artık KLASÖRDEN değil SATIRDAN türüyor
-- (20260909010000_cv_anlik_kopya_erisimi). Klasör tabanlı eski politika,
-- başvuru başına kopya çıkmaya başlayınca A şirketine, aynı öğrencinin
-- B şirketine yaptığı başvurunun kopyasını da okuturdu.

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 1 from storage.objects
    where bucket_id = 'cvs' and name = (select c::text from k) || '/profil/cv-a.pdf'),
  'C, kendi profil CV dosyasini gorebilir');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into storage.objects (bucket_id, name)
     values ('cvs', '00000000-0000-4000-8000-00000000000a/profil/sahte.pdf')$q$),
  'C, baskasinin klasorune CV yukleyemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into storage.objects (bucket_id, name)
     values ('cvs', '../00000000-0000-4000-8000-00000000000a/profil/sahte.pdf')$q$),
  'C, yol gecisiyle baska klasore yazamaz');

-- BAŞKA ÖĞRENCİNİN BELGESİ KAPALI
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', e::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs' and name like (select c::text from k) || '/%'),
  'Ogrenci E, C nin hicbir CV dosyasini goremez');

-- ---------------------------------------------- SNAPSHOT DEĞİŞMEZLİĞİ
--
-- C profildeki CV'sini CV-B ile değiştiriyor: yeni dosya yükleniyor,
-- cv_path güncelleniyor, eski dosya siliniyor. Uygulamadaki sıranın
-- aynısı (src/components/CvAlani.tsx).

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into storage.objects (bucket_id, name)
     values ('cvs', '00000000-0000-4000-8000-00000000000c/profil/cv-b.pdf')$q$),
  'C, yeni profil CV dosyasini yukleyebilir');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.student_profiles
        set cv_path = '00000000-0000-4000-8000-00000000000c/profil/cv-b.pdf'
      where id = '00000000-0000-4000-8000-00000000000c'$q$),
  'C, profil CV yolunu guncelleyebilir');

-- ESKİ DOSYAYI SİLME YETKİSİ: POLİTİKA VARLIĞIYLA ÖLÇÜLÜYOR
--
-- Buradaki ham SQL silme denemesi düşüyordu ve sebebi yetki değil:
-- güncel storage şemasında bir nesneyi silmek `storage.prefixes`
-- üzerinde de temizlik tetikliyor ve bu zincir psql'den `authenticated`
-- rolüyle yürümüyor. Uygulama silmeyi ham SQL ile değil storage API'siyle
-- yapıyor (supabase.storage.remove), yani test yanlış katmanı ölçüyordu.
--
-- Ölçülen şey aynı kalıyor: öğrencinin kendi klasöründeki dosyayı silme
-- politikası var mı? Yetkinin YOKLUĞU zaten aşağıda ayrıca sınanıyor —
-- B ve A şirketleri başkasının dosyasını silemiyor.
select pg_temp.bekle(
  (select count(*) = 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd = 'DELETE' and qual like '%cvs%' and qual like '%auth.uid()%'),
  'Ogrencinin kendi CV dosyasini silme politikasi duruyor');

select pg_temp.bekle(
  (select cv_path = '00000000-0000-4000-8000-00000000000c/profil/cv-b.pdf'
     from public.student_profiles where id = (select c from k)),
  'Profil CV artik CV-B');

select pg_temp.bekle(
  (select cv_snapshot_path = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'
     from public.applications where id = '33333333-aaaa-4000-8000-000000000001'::uuid),
  'ESKI BASVURUNUN KOPYASI HALA CV-A');

select pg_temp.bekle(
  (select count(*) = 1 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'),
  'Profil CV degisince basvuru kopyasi silinmedi');

-- Yeni başvuru YENİ belgeyle: aynı öğrenci, ikinci ilan.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into storage.objects (bucket_id, name)
     values ('cvs', '00000000-0000-4000-8000-00000000000c/basvurular/snap-b.pdf')$q$),
  'C, ikinci basvuru icin yeni kopya cikarabilir');

-- ---------------------------------------------- YOL ENJEKSİYONU KAPALI
--
-- Şirketin okuma yetkisi başvuru satırındaki yoldan türüyor. Yol serbest
-- olsaydı öğrenci, BAŞKA bir öğrencinin dosyasını kendi başvurusuna
-- yazıp şirkete okutabilirdi. applications_guard_cv_path bunu kapatıyor.
--
-- DENEME, MEŞRU EKLEMENİN HEMEN ÖNÜNDE: aynı (ilan, öğrenci) çiftiyle
-- hemen ardından geçerli bir yolla ekleme YAPILABİLİYOR. Böylece
-- engellemenin tekillik kısıtından değil, tetikleyiciden geldiği
-- görülüyor — yoksa test yanlış sebeple yeşil olurdu.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.applications
       (listing_id, student_id, match_score, application_method,
        email_delivery_status, created_via, contact_share_consent_at, cv_snapshot_path)
     values ('22222222-bbbb-4000-8000-000000000003',
             '00000000-0000-4000-8000-00000000000c',
             55, 'internal', 'not_required', 'web', now(),
             '00000000-0000-4000-8000-00000000000e/profil/baskasi.pdf')$q$),
  'C, baskasinin dosya yolunu kendi basvurusuna yazamaz');

select pg_temp.bekle(
  (select cv_snapshot_path = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'
     from public.applications where id = '33333333-aaaa-4000-8000-000000000001'::uuid),
  'Enjeksiyon denemesinden sonra ilk kopyanin yolu degismedi');

-- GERÇEK AKIŞ: KOPYA BAŞVURUYLA BİRLİKTE YAZILIYOR
--
-- Uygulama var olan bir başvuruyu güncellemiyor; kopyayı çıkarıp yolu
-- INSERT ile yazıyor (lib/queries · createApplication). Test önce UPDATE
-- deniyordu ve düştü: şemada öğrencinin kendi başvurusunda
-- değiştirebildiği tek şey `withdrawn`. Yani kısıt doğru, test yanlış
-- katmandaydı.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.applications
       (listing_id, student_id, match_score, application_method,
        email_delivery_status, created_via, contact_share_consent_at, cv_snapshot_path)
     values ('22222222-bbbb-4000-8000-000000000003',
             '00000000-0000-4000-8000-00000000000c',
             55, 'internal', 'not_required', 'web', now(),
             '00000000-0000-4000-8000-00000000000c/basvurular/snap-b.pdf')$q$),
  'C, ikinci sirkete yaptigi basvuruya yeni kopyayi baglayabilir');

-- ------------------------- ÖĞRENCİ ŞİRKETİN KARARINI VEREMEZ, GERİ ÇEKEBİLİR
--
-- Öğrenci politikasının WITH CHECK ifadesi sonucu `withdrawn` olmaya
-- zorluyor. Yani öğrenci kendi başvurusunu "Mülakat" ya da "Teklif"
-- yapamıyor: süreci ilerletmek şirketin kararı, vazgeçmek öğrencinin.
-- İkinci başvuru üzerinde sınanıyor; ilki şirket testlerinde kullanılıyor.

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_extended'
      where listing_id='22222222-bbbb-4000-8000-000000000003'
        and student_id='00000000-0000-4000-8000-00000000000c'$q$),
  'C, kendine teklif veremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='interview_scheduled'
      where listing_id='22222222-bbbb-4000-8000-000000000003'
        and student_id='00000000-0000-4000-8000-00000000000c'$q$),
  'C, kendini mulakata alamaz');

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='withdrawn'
      where listing_id='22222222-bbbb-4000-8000-000000000003'
        and student_id='00000000-0000-4000-8000-00000000000c'$q$),
  'C, kendi basvurusunu geri cekebilir');

select pg_temp.bekle(
  (select status::text = 'withdrawn' and status_changed_at is not null
     from public.applications
    where listing_id='22222222-bbbb-4000-8000-000000000003'::uuid
      and student_id='00000000-0000-4000-8000-00000000000c'::uuid),
  'Geri cekme damgalandi');

-- PROFİL CV SİLİNSE BİLE KOPYALAR DURUYOR
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.student_profiles set cv_path = null
      where id = '00000000-0000-4000-8000-00000000000c'$q$),
  'C, profil CV kaydini temizleyebilir');

select pg_temp.bekle(
  (select count(*) = 2 from storage.objects
    where bucket_id = 'cvs'
      and name like '00000000-0000-4000-8000-00000000000c/basvurular/%'),
  'Profil CV silinince basvuru kopyalari duruyor');

-- ------------------------------------------------------ ŞİRKET ERİŞİMİ

-- Doğrulanmış şirket A: C onun ilanına başvurdu.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 1 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'),
  'A (dogrulanmis), kendi basvurusunun CV kopyasini gorebilir');

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-b.pdf'),
  'A, ayni ogrencinin BASKA sirkete yaptigi basvurunun kopyasini goremez');

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs'
      and name like '00000000-0000-4000-8000-00000000000c/profil/%'),
  'A, ogrencinin profil klasorundeki hicbir CV sini goremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from storage.objects
      where bucket_id = 'cvs'
        and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'$q$),
  'A, basvuru CV kopyasini silemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update storage.objects set name = 'cvs-degistirildi'
      where bucket_id = 'cvs'
        and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'$q$),
  'A, basvuru CV kopyasini degistiremez');

-- Doğrulanmış şirket B: C ona hiç başvurmadı.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- B'nin ilanına da başvuruldu: simetrik durum. B YALNIZCA kendi
-- başvurusunun kopyasını görmeli — A'ya giden kopyayı ve öğrencinin
-- profil belgesini değil.
select pg_temp.bekle(
  (select count(*) = 1 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-b.pdf'),
  'B, kendi basvurusunun CV kopyasini gorebilir');

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'),
  'B, ayni ogrencinin A sirketine yaptigi basvurunun kopyasini goremez');

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs'
      and name like '00000000-0000-4000-8000-00000000000c/profil/%'),
  'B, ogrencinin profil klasorundeki hicbir CV sini goremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from storage.objects
     where bucket_id = 'cvs'
       and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-a.pdf'$q$),
  'B, baska sirkete giden CV kopyasini silemez');

-- PAYLAŞIM ONAYI YOKSA CV DE YOK (20270124010000)
-- Arayüzdeki kapı bir kez düştü (#471); veritabanı kuralı tek başına
-- yetmeli. B'ye giden başvurunun onayı kaldırılınca B o CV'yi göremiyor.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications set contact_share_consent_at = null
 where listing_id = '22222222-bbbb-4000-8000-000000000003'::uuid
   and student_id = '00000000-0000-4000-8000-00000000000c'::uuid;

select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs'
      and name = '00000000-0000-4000-8000-00000000000c/basvurular/snap-b.pdf'),
  'B, paylasim onayi olmayan basvurunun CV kopyasini goremez');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications set contact_share_consent_at = now()
 where listing_id = '22222222-bbbb-4000-8000-000000000003'::uuid
   and student_id = '00000000-0000-4000-8000-00000000000c'::uuid;

-- Doğrulanmamış şirket D: C ONUN ilanına başvurdu ama şirket doğrulanmadı.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', d::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from public.applications
    where listing_id = '22222222-dddd-4000-8000-000000000004'::uuid),
  'D (dogrulanmamis), kendi ilanina gelen basvuru satirini goremez');

select pg_temp.bekle(
  (select count(*) = 0 from storage.objects
    where bucket_id = 'cvs' and name like (select c::text from k) || '/%'),
  'D (dogrulanmamis), kendi basvuraninin CV kopyasini goremez');


-- =====================================================================
-- TEKLİF → ÖĞRENCİNİN KARARI → İLETİŞİM
-- =====================================================================
--
-- Ürünün kuralı: KARARI ÖĞRENCİ VERİR. İletişim şirket tarafında artık
-- öğrencinin ONAYINA bağlı (sade akış, 20261201010000); öğrenci tarafında
-- şirket yetkilisi hâlâ teklif kabulünden sonra açılıyor. Eski teklif
-- kayıtları ve yanıt yolu duruyor. Düğme gizlemek güvenlik değil;
-- sınırların gerçekten burada olduğu ölçülüyor.

-- ------------------------------------------------- A TEKLİF GÖNDERİYOR

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- SADE AKIŞ (20261204010000): şirket YENİ teklif gönderemez. Bu iddia
-- önce "A, adaya teklif gönderebilir" diyordu.
select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications
        set status='offer_extended', offer_note='Ekibe bekliyoruz.',
            offer_start_date='2026-10-01'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, adaya YENI teklif gonderemez (sade akis, sunucuda)');

select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications set offer_note='Sizdirilmis teklif'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, teklif alanlarini yazamaz (sade akis, sunucuda)');

/*
  ESKİ AÇIK TEKLİF KURULUMU

  Aşağıdaki testlerin ölçtüğü şey ÖĞRENCİNİN yanıt yolu: sade akıştan
  önce açılmış ve hâlâ yanıt bekleyen bir teklif. Üretimde böyle bir
  kayıt var (6 Ekim 2026'da ölçüldü: 1 `offer_extended`). Kayıt artık
  şirket tarafından oluşturulamadığı için servis rolüyle kuruluyor —
  "eski kayıt" tam olarak bu.
*/
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications
   set status='offer_extended', offer_note='Ekibe bekliyoruz.', offer_start_date='2026-10-01'
 where id='33333333-aaaa-4000-8000-000000000001'::uuid;

select pg_temp.bekle(
  (select status::text = 'offer_extended' from public.applications
    where id='33333333-aaaa-4000-8000-000000000001'::uuid),
  'Eski acik teklif kuruldu (servis rolu)');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- Şirket öğrencinin KARARINI veremez: iki değer de politikada reddediliyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_accepted'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, ogrenci adina teklifi kabul edemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_declined'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'A, ogrenci adina teklifi reddedemez');

-- İşlev de aynı şeyi söylüyor: kapı yalnızca başvuran öğrenciye açık.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.teklife_yanit_ver('33333333-aaaa-4000-8000-000000000001', true)$q$),
  'A, teklif yanit islevini ogrenci adina cagiramaz');

-- SADE AKIŞ (20261201010000): ŞİRKET TARAFINDA TEKLİF KABULÜ ŞART DEĞİL.
--
-- Bu iddia önce "kabul öncesi iletişim KAPALI" diyordu; ürün kuralı
-- değişti. Öğrencinin başvururken verdiği onay "profilim ve iletişim
-- bilgilerim bu şirketle paylaşılsın" diyor ve teklif kabulünden söz
-- etmiyor. Onaylı, StajımVar üzerinden alınmış başvuruda doğrulanmış
-- şirketin Owner'ı iletişimi teklif kabulünden ÖNCE de görüyor.
--
-- Sınır gevşemiyor, yer değiştiriyor: ilgisiz şirket, başka öğrenci ve
-- doğrulanmamış şirket hâlâ hiçbir şey görmüyor (aşağıdaki iddialar);
-- Viewer, onaysız başvuru ve paylaşımı kapatan öğrenci
-- supabase/tests/basvuru-sadelestirme.test.sql içinde ölçülüyor.
select pg_temp.bekle(
  (select count(*) = 1 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')
    where taraf = 'ogrenci'),
  'Onayli basvuruda sirket iletisimi teklif kabulu OLMADAN gorur (sade akis)');

-- ------------------------------------------------ B BAŞKASININ ADAYINA

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_extended', offer_note='sizma'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'B, A adayina teklif gonderemez');

select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')),
  'Ilgisiz sirket iletisimi goremez');

-- ------------------------------------------------- BAŞKA ÖĞRENCİ (E)

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', e::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.teklife_yanit_ver('33333333-aaaa-4000-8000-000000000001', true)$q$),
  'D, C nin teklifini yanitlayamaz');

select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')),
  'Baska ogrenci iletisimi goremez');

-- ------------------------------------------------------ ÖĞRENCİ C KARAR

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- Öğrenci ŞİRKETİN kararını veremiyor: politika sonucu `withdrawn`
-- olmaya zorluyor, yani kendine teklif oluşturamıyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='offer_extended'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'C, kendi basvurusuna teklif olusturamaz');

-- Kabul öncesi öğrenci de şirket yetkilisini göremiyor.
select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')),
  'Kabul oncesi iletisim KAPALI (ogrenci tarafi)');

select pg_temp.bekle(
  (select public.teklife_yanit_ver('33333333-aaaa-4000-8000-000000000001', true)::text
     = 'offer_accepted'),
  'C, kendi teklifini kabul edebilir');

-- ÇİFT TIKLAMA / PARALEL İSTEK: ikinci yanıt hata değil, mevcut sonuç.
-- Ret göndersek bile kabul edilmiş karar DEĞİŞMİYOR.
select pg_temp.bekle(
  (select public.teklife_yanit_ver('33333333-aaaa-4000-8000-000000000001', false)::text
     = 'offer_accepted'),
  'Ikinci yanit hata vermiyor ve karari degistirmiyor');

-- Damga tetikleyiciden: yanıtın zamanı için ayrı kolon açılmadı.
select pg_temp.bekle(
  (select status_changed_at is not null
     from public.applications where id='33333333-aaaa-4000-8000-000000000001'::uuid),
  'Teklif yaniti status_changed_at ile damgalandi');

-- KABUL SONRASI: öğrenci şirket yetkilisini görüyor.
select pg_temp.bekle(
  (select count(*) = 1 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')
    where taraf = 'sirket' and eposta = 'a@test-a.com'),
  'Kabul sonrasi ogrenci sirket yetkilisini gorur');

-- Ama yalnızca o satırı: `profiles` tablosu hâlâ kapalı.
select pg_temp.bekle(
  (select count(*) = 0 from public.profiles where id = (select a from k)),
  'Kabul sonrasi bile profiles tablosu kapali kaliyor');

-- Geri çekilmiş başvuruda yanıtlanacak teklif yok.
--
-- Önce satırın GERÇEKTEN geri çekilmiş olduğu doğrulanıyor: satır
-- bulunamazsa işlev yine hata verirdi ve test boşuna geçerdi.
select pg_temp.bekle(
  (select count(*) = 1 from public.applications
    where listing_id = '22222222-bbbb-4000-8000-000000000003'::uuid
      and student_id = '00000000-0000-4000-8000-00000000000c'::uuid
      and status = 'withdrawn'),
  'Geri cekilmis basvuru testi dogru satirda calisiyor');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.teklife_yanit_ver(
       (select id from public.applications
         where listing_id = '22222222-bbbb-4000-8000-000000000003'::uuid
           and student_id = '00000000-0000-4000-8000-00000000000c'::uuid), true)$q$),
  'Geri cekilmis basvuruda teklif yanitlanamaz');

-- ------------------------------------------------ KABUL SONRASI ŞİRKET

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 1 from public.basvuru_iletisimi('33333333-aaaa-4000-8000-000000000001')
    where taraf = 'ogrenci' and eposta = 'c@ogrenci.test'),
  'Kabul sonrasi sirket adayin iletisimini gorur');

select pg_temp.bekle(
  (select count(*) = 0 from public.profiles where id = (select c from k)),
  'Sirket adayin profiles satirini yine de okuyamiyor');

-- ------------------------------- REDDEDİLEN TEKLİF İLETİŞİMİ AÇMIYOR
--
-- Ayrı bir başvuru: öğrenci E, A'nın taslak olmayan ikinci ilanına
-- başvurmuş sayılıyor. Kurulum service_role ile yapılıyor; ölçülen şey
-- reddin SONUCU.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-aaaa-4000-8000-000000000005'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Ikinci Stajyeri', 'published', 'employer_posted', 'internal');

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at,
                                 status, offer_note)
select '33333333-eeee-4000-8000-000000000005'::uuid, '22222222-aaaa-4000-8000-000000000005'::uuid, e,
       60, 'internal', 'not_required', 'web', now(), 'offer_extended', 'Teklif metni'
from k;

-- Doğrulanmamış şirket D'nin başvurusu KABUL EDİLMİŞ sayılıyor: ölçülen
-- şey doğrulama kapısı, kabul kapısı değil.
update public.applications
   set status = 'offer_accepted', contact_share_consent_at = now()
 where id = '33333333-dddd-4000-8000-000000000004'::uuid;

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', e::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select public.teklife_yanit_ver('33333333-eeee-4000-8000-000000000005', false)::text
     = 'offer_declined'),
  'E, teklifi reddedebilir');

select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-eeee-4000-8000-000000000005')),
  'Reddedilen teklif iletisimi acmiyor');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', d::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-dddd-4000-8000-000000000004')),
  'Dogrulanmamis sirket kabul edilmis teklifte bile iletisimi goremez');


-- =====================================================================
-- GÖRÜŞME DAVETİ ≠ TEKLİF
-- =====================================================================
--
-- Daveti şirket gönderir, yanıtı öğrenci verir. Görüşme kabulü iletişimi
-- AÇMAZ — o kural teklif kabulünde.
--
-- Bu blok kendi başvurusunu açıyor: yukarıdaki başvurular teklif
-- testlerinde kullanıldı ve durumları oradan geliyor. Ayrı satır,
-- sıra artığı riskini de ortadan kaldırıyor.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-aaaa-4000-8000-000000000006'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Gorusme Stajyeri', 'published', 'employer_posted', 'internal');

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at,
                                 status, profile_snapshot)
select '33333333-6666-4000-8000-000000000006'::uuid, '22222222-aaaa-4000-8000-000000000006'::uuid, c,
       75, 'internal', 'not_required', 'web', now(), 'technical_assessment',
       '{"ad":"Aday C","eposta":"c@ogrenci.test"}'::jsonb
from k;

-- --------------------------------------------------- DAVETİ ŞİRKET GÖNDERİR

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications
        set status='interview_scheduled', interview_date='2026-09-10'
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'B, A adayini gorusmeye davet edemez');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- SADE AKIŞ (20261204010000): şirket YENİ görüşme daveti gönderemez.
-- Bu iddia önce "A, kendi adayını görüşmeye davet edebilir" diyordu.
select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications
        set status='interview_scheduled',
            interview_date='2026-09-10', interview_time='14:00',
            interview_type='in_person', interview_location='Ornek Plaza, Kat 4',
            interview_note='Pozisyonu ve calisma kosullarini gorusmek uzere davet ediyoruz.',
            interview_response=null
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'A, kendi adayini YENI gorusmeye davet edemez (sade akis, sunucuda)');

/*
  ESKİ AÇIK DAVET KURULUMU: aşağıdaki testler ÖĞRENCİNİN yanıt yolunu
  ölçüyor. Davet artık şirket tarafından oluşturulamadığı için servis
  rolüyle kuruluyor (eski kayıt). Kurulum kopyayı da kasten e-postalı
  yazmıştı; aşağıdaki "kopyada e-posta yok" iddiası onu ölçüyor.
*/
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications
   set status='interview_scheduled',
       interview_date='2026-09-10', interview_time='14:00',
       interview_type='in_person', interview_location='Ornek Plaza, Kat 4',
       interview_note='Pozisyonu ve calisma kosullarini gorusmek uzere davet ediyoruz.',
       interview_response=null
 where id='33333333-6666-4000-8000-000000000006'::uuid;

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- Şirket öğrencinin YANITINI yazamaz: tetikleyici reddediyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set interview_response='accepted'
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'A, ogrenci adina davete yanit veremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.gorusmeye_yanit_ver('33333333-6666-4000-8000-000000000006', true)$q$),
  'A, gorusme yanit islevini ogrenci adina cagiramaz');

-- Uydurma görüşme biçimi kısıtla reddediliyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set interview_type='teleport'
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'Uydurma gorusme bicimi yazilamaz');

-- ŞİRKET KOPYADA E-POSTA GÖREMEZ
--
-- Kopya başvuru anında yazılıyor ve şirket paneli onu olduğu gibi
-- çekiyor. Arayüz adresi çizmiyordu ama veri tarayıcıya gidiyordu.
--
-- Kural artık YAZIM ANINDA uygulanıyor: bu bloğun kurulumu kopyayı
-- KASTEN e-postalı yazıyor ("eposta":"c@ogrenci.test") ve tetikleyici
-- onu düşürüyor. Yani ölçülen şey istemcinin nazik davranması değil,
-- veritabanının kabul etmemesi.
select pg_temp.bekle(
  (select count(*) = 0 from public.applications
    where listing_id in (select id from public.listings
                          where company_id = '11111111-aaaa-4000-8000-000000000001'::uuid)
      and profile_snapshot ? 'eposta'),
  'Sirket kopyada e-posta goremez');

/*
  KOPYA ARTIK KORUMALI TABLODA (20261203010000): başvuru satırındaki
  sütun hep boş, yani yukarıdaki iddia tek başına artık bir şey
  ölçmüyor. Asıl kopyanın durduğu yerde de e-posta yok — ve şirket o
  kopyayı GERÇEKTEN görüyor (boş sonuç "göremiyor" yüzünden olmasın).
*/
select pg_temp.bekle(
  (select count(*) = 1 from public.basvuru_profil_kopyalari
    where basvuru_id = '33333333-6666-4000-8000-000000000006'::uuid),
  'Sirket paylasim etkin basvurunun kopyasini korumali tablodan gorur');

select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_profil_kopyalari
    where basvuru_id = '33333333-6666-4000-8000-000000000006'::uuid
      and kopya ? 'eposta'),
  'Korumali tablodaki kopyada da e-posta yok');

select pg_temp.bekle(
  (select count(*) = 0 from public.applications
    where id = '33333333-6666-4000-8000-000000000006'::uuid
      and profile_snapshot is not null),
  'Basvuru satirindaki kopya sutunu bos (tasindi)');

-- ------------------------------------------------- YANITI ÖĞRENCİ VERİR

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', e::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.gorusmeye_yanit_ver('33333333-6666-4000-8000-000000000006', true)$q$),
  'D, C nin davetini yanitlayamaz');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- Öğrenci kendine davet OLUŞTURAMAZ: politikası sonucun `withdrawn`
-- olmasını şart koşuyor.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='interview_scheduled'
      where id='33333333-aaaa-4000-8000-000000000001'$q$),
  'C, kendine gorusme daveti olusturamaz');

select pg_temp.bekle(
  (select public.gorusmeye_yanit_ver('33333333-6666-4000-8000-000000000006', true) = 'accepted'),
  'C, kendi davetini kabul edebilir');

-- ÇİFT TIKLAMA: ikinci yanıt kararı değiştirmiyor.
select pg_temp.bekle(
  (select public.gorusmeye_yanit_ver('33333333-6666-4000-8000-000000000006', false) = 'accepted'),
  'Ikinci gorusme yaniti karari degistirmiyor');

select pg_temp.bekle(
  (select interview_responded_at is not null
     from public.applications where id='33333333-6666-4000-8000-000000000006'::uuid),
  'Gorusme yaniti damgalandi');

-- GÖRÜŞME KABULÜ İLETİŞİMİ AÇMIYOR
--
-- Görüşmeye katılmak için gereken şey iletişim bilgisi değil, görüşmenin
-- kendisi: tarih, saat, biçim ve yer. Bunları şirket zaten davetin
-- içinde veriyor. Kapı teklif kabulünde açılıyor, burada değil.
select pg_temp.bekle(
  (select count(*) = 0 from public.basvuru_iletisimi('33333333-6666-4000-8000-000000000006')),
  'Gorusme kabulu iletisimi ACMIYOR');

-- Kapanmış başvurularda yanıtlanacak davet yok.
select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.gorusmeye_yanit_ver(
       (select id from public.applications
         where listing_id = '22222222-bbbb-4000-8000-000000000003'::uuid
           and student_id = '00000000-0000-4000-8000-00000000000c'::uuid), true)$q$),
  'Geri cekilmis basvuruda gorusme yanitlanamaz');

/*
  Olumsuz kapanmış başvuru için AYRI satır: yukarıdakilerin durumları
  teklif testlerinden geliyor ve "olumsuz" olanı yok. Var olan bir satırı
  kullanmak, testin gerçekte neyi ölçtüğünü belirsizleştirirdi.
*/
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at,
                                 status, interview_date)
select '33333333-7777-4000-8000-000000000007'::uuid, '22222222-aaaa-4000-8000-000000000006'::uuid, e,
       50, 'internal', 'not_required', 'web', now(), 'rejected', '2026-09-10'
from k;

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', e::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$select public.gorusmeye_yanit_ver('33333333-7777-4000-8000-000000000007', true)$q$),
  'Olumsuz kapanmis basvuruda gorusme yanitlanamaz');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- ------------------------------------- KATILAMIYORUM VE YENİ DAVET

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

update public.applications
   set interview_response = null, interview_responded_at = null
 where id = '33333333-6666-4000-8000-000000000006'::uuid;

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select public.gorusmeye_yanit_ver('33333333-6666-4000-8000-000000000006', false) = 'declined'),
  'C, katilamayacagini bildirebilir');

-- SADE AKIŞ (20261204010000): şirket YENİ DAVET gönderemez, öğrencinin
-- yanıtını da sıfırlayamaz. Bu iddia önce "A, yeni davet gönderip
-- yanıtı sıfırlayabilir" diyordu.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications
        set interview_date='2026-09-17', interview_time='11:00', interview_response=null
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'A, yeni davet gonderip yaniti sifirlayamaz (sade akis, sunucuda)');

-- Öğrencinin verdiği yanıt KORUNUYOR.
select pg_temp.bekle(
  (select interview_response = 'declined'
     from public.applications where id='33333333-6666-4000-8000-000000000006'::uuid),
  'Ogrencinin gorusme yaniti korunuyor');

-- Eski aşamadan ÇIKIŞ serbest: şirket eski görüşmeyi olumsuz kapatabilir.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='rejected'
      where id='33333333-6666-4000-8000-000000000006'$q$),
  'A, eski gorusme asamasindaki adayi olumsuz kapatabilir (cikis serbest)');


-- =====================================================================
-- BİLDİRİMLER
-- =====================================================================
--
-- Bildirim KULLANICIYA ait, şirkete değil. Kimse başkasının bildirimini
-- okuyamıyor, okundu yapamıyor, kendine bildirim uyduramıyor.
--
-- Bildirimler `applications` üzerindeki tetikleyiciden doğuyor; bu blok
-- kendi başvurusunu açıp akışı baştan yürütüyor.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-aaaa-4000-8000-000000000008'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Bildirim Stajyeri', 'published', 'employer_posted', 'internal');

-- Önceki blokların ürettiği bildirimler sayımları bulandırmasın.
delete from public.notifications;

-- ------------------------------------------------------ YENİ BAŞVURU
--
-- Öğrenci C kendi başvurusunu gönderiyor: bildirim ŞİRKET ÜYESİNE
-- gitmeli, öğrencinin kendisine DEĞİL (kendi işini zaten biliyor).

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$insert into public.applications
       (id, listing_id, student_id, match_score, application_method,
        email_delivery_status, created_via, contact_share_consent_at, profile_snapshot)
     values ('33333333-8888-4000-8000-000000000008',
             '22222222-aaaa-4000-8000-000000000008',
             '00000000-0000-4000-8000-00000000000c',
             70, 'internal', 'not_required', 'web', now(), '{"ad":"Aday C"}')$q$),
  'C, bildirim testi icin basvuru gonderebilir');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select a from k)
      and type = 'yeni_basvuru'
      and application_id = '33333333-8888-4000-8000-000000000008'::uuid),
  'Yeni basvuru sirket uyesine bildirim uretti');

select pg_temp.bekle(
  (select count(*) = 0 from public.notifications
    where recipient_id = (select c from k)),
  'Ogrenci kendi basvurusu icin bildirim almadi');

-- Hedef adres doğrudan ilgili kaydı açıyor.
select pg_temp.bekle(
  (select target_url = '/sirket/basvuranlar?aday=33333333-8888-4000-8000-000000000008'
     from public.notifications
    where recipient_id = (select a from k) and type = 'yeni_basvuru'),
  'Bildirim dogrudan ilgili kaydi aciyor');

-- --------------------------------------------- GÖRÜŞME DAVETİ VE YANITI

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- SADE AKIŞ: şirket yeni davet gönderemez. Bildirim üretimi yine de
-- sınanıyor: eski davet kaydı servis rolüyle kuruluyor (aktör yok →
-- öğrenciye bildirim gidiyor) ve şirket ardından AYNI durumu tekrar
-- yazıyor — o tekrar yazım yeni bir aşama değil, serbest.
select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications
        set status='interview_scheduled', interview_date='2026-09-20',
            interview_time='10:00', interview_type='online'
      where id='33333333-8888-4000-8000-000000000008'$q$),
  'A, bildirim testinde YENI davet gonderemez (sade akis)');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications
   set status='interview_scheduled', interview_date='2026-09-20',
       interview_time='10:00', interview_type='online'
 where id='33333333-8888-4000-8000-000000000008'::uuid;

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

-- AYNI DURUM TEKRAR YAZILIYOR: ikinci bildirim doğmamalı.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='interview_scheduled'
      where id='33333333-8888-4000-8000-000000000008'$q$),
  'A, ayni durumu tekrar yazabilir');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select c from k) and type = 'gorusme_daveti'),
  'Gorusme daveti ogrenciye bildirim uretti');

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select c from k) and type = 'gorusme_daveti'),
  'Ayni durum tekrar yazilinca ikinci bildirim yok');

select pg_temp.bekle(
  (select count(*) = 0 from public.notifications
    where recipient_id = (select a from k) and type = 'gorusme_daveti'),
  'Kendi aksiyonu icin bildirim uretilmedi');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select public.gorusmeye_yanit_ver('33333333-8888-4000-8000-000000000008', true) = 'accepted'),
  'C, bildirim testinde daveti kabul edebilir');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select a from k) and type = 'gorusme_kabul'),
  'Gorusme yaniti sirkete bildirim uretti');

-- --------------------------------------------------- TEKLİF VE YANITI

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.sade_akis_engeli_mi(
  $q$update public.applications
        set status='offer_extended', offer_note='Bekliyoruz.', offer_compensation='18.000 TL / ay'
      where id='33333333-8888-4000-8000-000000000008'$q$),
  'A, bildirim testinde YENI teklif gonderemez (sade akis)');

-- Eski açık teklif servis rolüyle: öğrencinin yanıtı ve bildirimleri
-- ölçülmeye devam ediyor.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
update public.applications
   set status='offer_extended', offer_note='Bekliyoruz.', offer_compensation='18.000 TL / ay'
 where id='33333333-8888-4000-8000-000000000008'::uuid;

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select c from k) and type = 'teklif'),
  'Teklif ogrenciye bildirim uretti');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select public.teklife_yanit_ver('33333333-8888-4000-8000-000000000008', true)::text
     = 'offer_accepted'),
  'C, bildirim testinde teklifi kabul edebilir');

-- İKİNCİ YANIT: işlev erken dönüyor, satır güncellenmiyor, bildirim yok.
select pg_temp.bekle(
  (select public.teklife_yanit_ver('33333333-8888-4000-8000-000000000008', true)::text
     = 'offer_accepted'),
  'C, ikinci kez yanit verebilir (fail-soft)');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) = 1 from public.notifications
    where recipient_id = (select a from k) and type = 'teklif_kabul'),
  'Teklif yaniti sirkete bildirim uretti');

-- ------------------------------------------------------ ERİŞİM SINIRI

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(
  (select count(*) = 0 from public.notifications),
  'B, A bildirimlerini goremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.notifications set read_at = now()
      where recipient_id = '00000000-0000-4000-8000-00000000000a'$q$),
  'B, A bildirimini okundu yapamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$insert into public.notifications (recipient_id, type, title)
     values ('00000000-0000-4000-8000-00000000000b', 'sahte', 'Sahte bildirim')$q$),
  'Kullanici kendine bildirim uyduramaz');

-- Başlık ya da hedef adres yazılabilseydi kullanıcı kendi ekranında
-- sahte bir bildirim üretebilirdi: kolon yetkisi yalnız `read_at`.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.notifications set title = 'Degistirildi'
      where recipient_id = '00000000-0000-4000-8000-00000000000a'$q$),
  'Kullanici bildirim basligini degistiremez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.notifications
        set target_url = '/sirket/basvuranlar?aday=33333333-aaaa-4000-8000-000000000001'
      where recipient_id = '00000000-0000-4000-8000-00000000000a'$q$),
  'Kullanici bildirim hedefini degistiremez');

-- Okunmamış sayısı: A yalnız kendi kayıtlarını sayıyor.
select pg_temp.bekle(
  (select count(*) = (select count(*) from public.notifications
                       where recipient_id = '00000000-0000-4000-8000-00000000000a'::uuid
                         and read_at is null)
     from public.notifications where read_at is null),
  'Okunmamis sayisi yalniz kendi kayitlarini sayiyor');

-- Kendi bildirimini okundu YAPABİLİYOR.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$select public.bildirimleri_okundu_isaretle()$q$),
  'A, kendi bildirimlerini okundu yapabilir');

select pg_temp.bekle(
  (select count(*) = 0 from public.notifications where read_at is null),
  'Tumu okundu isaretlendi');

-- B'nin bildirimleri etkilenmedi: işlev yalnız çağıranın satırlarına dokunuyor.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) > 0 from public.notifications
    where recipient_id = (select c from k) and read_at is null),
  'Tumu okundu yalniz cagiranin kayitlarini etkiledi');

-- ------------------------------------------------------ TEK TEK SİLME
--
-- 20261118010000: kullanıcı yalnız KENDİ bildirimini silebiliyor.
-- Başkasınınkine yönelen silme hata vermiyor, sıfır satır siliyor.

create temp table bildirim_sayisi on commit drop as
select
  (select count(*) from public.notifications where recipient_id = (select a from k)) as a_n,
  (select count(*) from public.notifications where recipient_id = (select c from k)) as c_n,
  (select id from public.notifications where recipient_id = (select c from k)
    order by created_at limit 1) as c_ilk;
grant select on bildirim_sayisi to authenticated, anon;

select pg_temp.bekle(
  (select c_ilk is not null and a_n > 0 from bildirim_sayisi),
  'Silme testi icin A ve C bildirimi var');

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', b::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from public.notifications
      where recipient_id = '00000000-0000-4000-8000-00000000000a'$q$),
  'B, A bildirimlerini silemez');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  format('delete from public.notifications where id = %L', (select c_ilk from bildirim_sayisi))),
  'B, C bildirimini kimligiyle de silemez');

reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$delete from public.notifications$q$),
  'Anonim kullanici bildirim silemez');

-- C kendi tek bildirimini siliyor: yalnız o satır gidiyor.
reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', c::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  format('delete from public.notifications where id = %L', (select c_ilk from bildirim_sayisi))),
  'C, kendi bildirimini silebilir');

select pg_temp.bekle(
  (select count(*) = 0 from public.notifications where id = (select c_ilk from bildirim_sayisi)),
  'Silinen bildirim C listesinde yok');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

select pg_temp.bekle(
  (select count(*) = (select c_n - 1 from bildirim_sayisi) from public.notifications
    where recipient_id = (select c from k)),
  'C bildirimlerinden yalniz biri silindi');

select pg_temp.bekle(
  (select count(*) = (select a_n from bildirim_sayisi) from public.notifications
    where recipient_id = (select a from k)),
  'Baskasinin silme girisimleri A bildirimlerine dokunmadi');


-- =====================================================================
-- ÖĞRENCİNİN KARARI NİHAİ
-- =====================================================================
--
-- İşveren politikasının WITH CHECK ifadesi şirketin bu üç değere
-- GEÇMESİNİ engelliyordu ama yalnız YENİ satırı görüyordu: başvuru
-- `offer_accepted` iken şirket onu `rejected` yapabiliyordu, çünkü yeni
-- değer yasak listede değil. Yani öğrencinin kararı geri alınabiliyordu.
--
-- `rejected` bilerek dışarıda: o şirketin KENDİ kararı ve yanlışlıkla
-- kapatılan bir adayı yeniden açmak meşru.

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

insert into public.listings (id, company_id, title, status, origin, application_method)
values ('22222222-aaaa-4000-8000-000000000009'::uuid, '11111111-aaaa-4000-8000-000000000001'::uuid,
        'A Final Stajyeri', 'published', 'employer_posted', 'internal');

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at, status)
-- UNION ALL dallarını birlikte çözerken de dize sabitleri `text` olarak
-- sabitleniyor: tipler açıkça yazılıyor.
select '33333333-9991-4000-8000-000000000001'::uuid, '22222222-aaaa-4000-8000-000000000009'::uuid, c,
       60, 'internal'::application_method, 'not_required'::email_delivery_status, 'web', now(),
       'offer_accepted'::application_status from k
union all
select '33333333-9992-4000-8000-000000000002'::uuid, '22222222-aaaa-4000-8000-000000000009'::uuid, e,
       60, 'internal'::application_method, 'not_required'::email_delivery_status, 'web', now(),
       'offer_declined'::application_status from k;

insert into public.applications (id, listing_id, student_id, match_score, application_method,
                                 email_delivery_status, created_via, contact_share_consent_at, status)
-- Çok satırlı VALUES listesinde tipler AÇIKÇA yazılıyor: PostgreSQL
-- birden fazla satırı birlikte çözerken dize sabitlerini `text` olarak
-- sabitliyor ve enum kolonuna atarken düşüyor (ölçüldü).
values ('33333333-9993-4000-8000-000000000003'::uuid, '22222222-aaaa-4000-8000-000000000009'::uuid,
        '00000000-0000-4000-8000-00000000000d'::uuid,
        60, 'internal'::application_method, 'not_required'::email_delivery_status, 'web', now(),
        'withdrawn'::application_status),
       ('33333333-9994-4000-8000-000000000004'::uuid, '22222222-aaaa-4000-8000-000000000009'::uuid,
        '00000000-0000-4000-8000-00000000000a'::uuid,
        60, 'internal'::application_method, 'not_required'::email_delivery_status, 'web', now(),
        'rejected'::application_status);

reset role;
select set_config('request.jwt.claims',
  (select json_build_object('sub', a::text, 'role', 'authenticated')::text from k), true);
set local role authenticated;

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='rejected'
      where id='33333333-9991-4000-8000-000000000001'$q$),
  'A, kabul edilmis teklifi bozamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='under_review'
      where id='33333333-9992-4000-8000-000000000002'$q$),
  'A, reddedilmis teklifi bozamaz');

select pg_temp.bekle(pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='under_review'
      where id='33333333-9993-4000-8000-000000000003'$q$),
  'A, geri cekilmis basvuruyu yeniden acamaz');

-- Kararlar yerinde duruyor.
select pg_temp.bekle(
  (select status::text = 'offer_accepted'
     from public.applications where id='33333333-9991-4000-8000-000000000001'::uuid),
  'Kabul kaydi degismedi');

-- ŞİRKETİN KENDİ KARARI GERİ ALINABİLİR
--
-- Akış tek yönlü değil: yanlışlıkla olumsuz kapatılan bir aday yeniden
-- değerlendirmeye alınabilmeli.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set status='under_review'
      where id='33333333-9994-4000-8000-000000000004'$q$),
  'A, kendi olumsuz kararini geri alabilir');

-- Nihai kayitlarda not/CV gibi alanlar hala yazilabiliyor: kilitlenen
-- sey DURUM, satirin tamami degil.
select pg_temp.bekle(not pg_temp.yazma_engellendi_mi(
  $q$update public.applications set company_feedback='Gorusuruz.'
      where id='33333333-9991-4000-8000-000000000001'$q$),
  'A, kabul edilmis basvuruya not yazabilir');

-- =============================================================================
-- POLİTİKADAN ÇAĞRILAN FONKSİYONUN EXECUTE HAKKI
--
-- ÜRETİMDE İKİ KEZ AYNI ŞEKİLDE DÜŞTÜK
--   RLS politikaları ÇAĞIRAN ROLÜN yetkisiyle değerlendiriliyor. Bir
--   politika `security definer` bir yardımcıyı çağırıyorsa ve o role
--   EXECUTE verilmemişse, politika hata veriyor ve tablodan HİÇBİR
--   satır okunamıyor.
--
--   İlki: `0002` yardımcıların EXECUTE hakkını anon'dan aldı, giriş
--   yapmamış ziyaretçiler hiçbir ilanı göremedi (`0003` telafi etti).
--   İkincisi: `ogrenci_basvurdu_mu` yalnız `authenticated` ve
--   `service_role` ile kuruldu; ana sayfa dahil bütün ilan okumaları
--   "permission denied for function ogrenci_basvurdu_mu" ile düştü.
--
--   İki seferde de migration'lar sorunsuz uygulandı ve testler yeşildi:
--   eksik olan yetki, şemanın değil ROLÜN tarafındaydı. Bu yüzden
--   kontrol politikaların İÇİNDEN okunuyor, elle tutulan bir listeden
--   değil — yeni bir politika yeni bir yardımcı çağırdığında da yakalar.
-- =============================================================================

set local role postgres;

do $$
declare
  eksik text;
begin
  select string_agg(format('%s -> %s', k.rol, k.fonksiyon), ', ')
    into eksik
  from (
    select distinct r.rol, p.oid::regprocedure::text as fonksiyon
    from pg_policy pol
    join pg_class c on c.oid = pol.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral (
      select unnest(array['anon', 'authenticated']) as rol
    ) r
    join pg_proc p on p.pronamespace = 'public'::regnamespace
    where n.nspname = 'public'
      -- Politika ifadesinde fonksiyon adı geçiyor mu?
      and coalesce(pg_get_expr(pol.polqual, pol.polrelid), '') || ' '
        || coalesce(pg_get_expr(pol.polwithcheck, pol.polrelid), '')
          ~ ('\m' || p.proname || '\s*\(')
      -- Politika bu rolü kapsıyor mu? (roller boşsa PUBLIC = hepsi)
      and (pol.polroles = '{0}'::oid[]
           or r.rol::regrole::oid = any(pol.polroles))
      and not has_function_privilege(r.rol, p.oid, 'execute')
  ) k;

  if eksik is not null then
    raise exception
      'GUVENLIK REGRESYONU BASARISIZ: politikadan cagrilan fonksiyonda EXECUTE yok: %',
      eksik using errcode = 'check_violation';
  end if;
  raise notice 'gecti: politikadan cagrilan tum fonksiyonlarda EXECUTE var';
end;
$$;

-- =============================================================================
-- FRONTEND'İN OKUDUĞU HER KOLONDA SELECT HAKKI
--
-- `listings` okuma yetkisi KOLON DÜZEYİNDE veriliyor. Yeni bir kolon
-- eklemek onu otomatik okunabilir yapmıyor ve eksik yetki tek bir kolonu
-- gizlemiyor: PostgREST select'in TAMAMINI reddediyor.
--
-- Ölçüldü: `source_title` eklendikten sonra bütün ilan detay sayfaları
-- "İlan yüklenemedi" verdi. Şema doğruydu, migration temizdi, testler
-- yeşildi — eksik olan yetkiydi.
--
-- Bu kontrol, arayüzün okuduğu kolon listesini kaynaktan alamadığı için
-- ilanın PUBLIC yüzeyinde gereken kolonları açıkça sayıyor.
-- =============================================================================

set local role postgres;

do $$
declare
  eksik text;
begin
  select string_agg(c.kolon || ' -> ' || r.rol, ', ') into eksik
  from (
    select unnest(array[
      'id', 'title', 'source_title', 'city', 'work_type', 'description',
      'apply_url', 'canonical_url', 'source_url', 'application_method',
      'status', 'posted_at', 'company_id'
    ]) as kolon
  ) c
  cross join lateral (select unnest(array['anon', 'authenticated']) as rol) r
  where not has_column_privilege(r.rol, 'public.listings', c.kolon, 'select');

  if eksik is not null then
    raise exception
      'GUVENLIK REGRESYONU BASARISIZ: ilan kolonunda SELECT yetkisi yok: %',
      eksik using errcode = 'check_violation';
  end if;
  raise notice 'gecti: public ilan kolonlarinin hepsinde SELECT yetkisi var';
end;
$$;

-- DAVRANIŞ KONTROLÜ: yetki tablosu doğru görünse bile anonim ziyaretçi
-- gerçekten ilan okuyabiliyor mu? Kesinti tam burada yaşandı.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select pg_temp.bekle(
  (select count(*) from public.listings where status = 'published') > 0,
  'anonim ziyaretci yayindaki ilanlari okuyabiliyor');

reset role;

-- GÖRÜNÜMLER RLS'İ ATLAMIYOR (12 Ekim 2026)
-- Anonim ya da oturumlu rolün okuyabildiği her public görünüm
-- `security_invoker` taşımalı; taşımayan görünüm sahibinin (postgres)
-- yetkisiyle çalışır ve alttaki satır güvenliğini atlar. Üretimde
-- discover_event_occurrence_rows bu yolla 226 arşiv kaydını anonime
-- açıyordu (göç 20261212010000).
do $$
declare
  acik text;
begin
  select string_agg(c.relname, ', ' order by c.relname) into acik
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'v'
    and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))
    and not coalesce(
      (select bool_or(o in ('security_invoker=on', 'security_invoker=true', 'security_invoker=1'))
         from unnest(c.reloptions) o),
      false);

  if acik is not null then
    raise exception
      'GUVENLIK REGRESYONU BASARISIZ: security_invoker olmayan okunabilir gorunum: %',
      acik using errcode = 'check_violation';
  end if;
  raise notice 'gecti: okunabilir public gorunumlerin hepsi security_invoker';
end;
$$;

-- GİRİŞ GEREKTİREN İŞLEVLER ANONİME KAPALI (20270125010000)
-- Gövde içi kontrol tek katman kalmasın: bu işlevler anonim rol için
-- hiç çalıştırılamıyor; oturumlu rol çalıştırabiliyor.
do $$
declare
  imza text;
  acik text := '';
begin
  foreach imza in array array[
    'public.sirket_dogrula(uuid)',
    'public.sirket_dogrulamayi_reddet(uuid, text)',
    'public.resmi_hesap_isaretle(uuid, boolean)',
    'public.bolum_talebini_karara_bagla(uuid, text, uuid, uuid, text, text)',
    'public.sosyal_paylasim_baslat(uuid, text, text)',
    'public.sosyal_kulup_paylasimi_baslat(uuid, uuid, text)',
    'public.sosyal_profil_kur(text, text, boolean, text, text, text, text)',
    'public.sirket_ozel_bilgilerim(uuid)',
    'public.takipcilerim(integer, integer)'
  ] loop
    if has_function_privilege('anon', imza, 'execute') then
      acik := acik || imza || ' ';
    end if;
    if not has_function_privilege('authenticated', imza, 'execute') then
      raise exception 'GUVENLIK REGRESYONU BASARISIZ: oturumlu rol calistiramiyor: %', imza;
    end if;
  end loop;
  if acik <> '' then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: anonim calistirabiliyor: %', acik
      using errcode = 'check_violation';
  end if;
  raise notice 'gecti: giris gerektiren islevler anonime kapali';
end;
$$;

-- ESKİ PROFİL FOTOĞRAFI KOVASI KAPALI (20270125020000)
do $$
begin
  if exists (select 1 from storage.buckets where id = 'avatars' and public) then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: avatars kovasi herkese acik';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
               and cmd = 'SELECT' and qual ~ 'avatars' and qual !~ 'auth\.uid\(\)') then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: avatars kovasini sahibi disinda okutan politika var';
  end if;
  raise notice 'gecti: eski avatar kovasi kapali, yalniz sahibi okuyor';
end;
$$;

-- KİŞİSEL VERİ SAKLAMA TEMİZLİĞİ (20270126010000)
-- Yalnız servis rolü çalıştırabiliyor; süresi dolan kaydı siliyor,
-- süresi dolmayanı bırakıyor; kuru koşu hiçbir şey silmiyor.
reset role;
do $$
declare
  r jsonb;
  kalan int;
begin
  if has_function_privilege('anon', 'public.kisisel_veri_saklama_temizligi(boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.kisisel_veri_saklama_temizligi(boolean)', 'execute') then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: saklama temizligi istemciye acik';
  end if;

  insert into public.site_olaylari_bot_arsivi (id, oturum, tur, yol, olustu_at)
  values (-901, 'test-eski', 'sayfa', '/', now() - interval '120 days'),
         (-902, 'test-yeni', 'sayfa', '/', now() - interval '10 days');

  r := public.kisisel_veri_saklama_temizligi(true);
  select count(*) into kalan from public.site_olaylari_bot_arsivi where id in (-901, -902);
  if kalan <> 2 or (r->>'bot_arsivi')::int < 1 then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: kuru kosu sildi ya da saymadi (%)', r;
  end if;

  r := public.kisisel_veri_saklama_temizligi(false);
  if exists (select 1 from public.site_olaylari_bot_arsivi where id = -901)
     or not exists (select 1 from public.site_olaylari_bot_arsivi where id = -902) then
    raise exception 'GUVENLIK REGRESYONU BASARISIZ: saklama suresi yanlis uygulandi (%)', r;
  end if;
  raise notice 'gecti: saklama temizligi suresi dolan kaydi siliyor, digerini birakiyor';
end;
$$;

rollback;
