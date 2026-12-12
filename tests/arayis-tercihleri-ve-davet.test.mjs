import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  adaySayilari,
  adaySecenekleri,
  adaySuzgeceUyar,
  adaylariSuz,
  pozisyonlari,
} from '../src/lib/aday-suzgecleri.mjs';
import { guncellik, isOzeti, stajOzeti, tarihEtiketi } from '../src/lib/arayis-tercihleri.mjs';

/*
  STAJ / İŞ ARIYORUM — TERCİHLER, GÜNCELLİK, ŞİRKET SÜZGEÇLERİ VE
  GÖRÜŞME DAVETİ (20270310010000, kullanıcı isteği 12 Aralık 2026)

  Göç, canlıdaki tablo ve işlevlerin sade karşılıkları üzerinde PGlite'ta
  çalıştırılıyor. `mesaj_gonder` sadeleştirilmiş: gerçek kuralları
  (istek, engel, hız) ayrı testlerde; burada yalnız davetin ona
  bağlandığı sınanıyor.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const GOC_YOLU = new URL('../supabase/migrations/20270310010000_arayis_tercihleri_ve_davet.sql', import.meta.url);

/* ------------------------------------------------------------------ */
/* Saf işlevler                                                        */
/* ------------------------------------------------------------------ */

const LISTE = [
  { id: 'a', stajArayan: true, isArayan: false, okul: 'KTÜ', bolum: 'Bilgisayar', sinif: '3. Sınıf', sehir: 'Trabzon', beceriler: ['React'], hedefRoller: ['Yazılım Stajyeri'], stajCalismaSekli: ['Remote'] },
  { id: 'b', stajArayan: true, isArayan: true, okul: 'ODTÜ', bolum: 'Endüstri', sinif: '4. Sınıf', sehir: 'Ankara', beceriler: ['Python', 'react'], hedefRoller: [], isPozisyonlari: ['Veri Analisti'], isCalismaSekli: ['Hybrid'], stajCalismaSekli: [] },
  { id: 'c', stajArayan: false, isArayan: true, okul: 'KTÜ', bolum: 'Bilgisayar', sinif: 'Yüksek Lisans / Mezun', sehir: 'İstanbul', beceriler: [], hedefRoller: ['Yazılım Geliştirici'], isPozisyonlari: ['Yazılım Geliştirici'], isCalismaSekli: ['Remote'] },
];

test('toplam tekil: hem staj hem iş arayan bir kez sayılıyor', () => {
  assert.deepEqual(adaySayilari(LISTE, {}), { staj: 2, is: 2, ikisi: 1, toplam: 3 });
});

test('sekme sayıları diğer süzgeçlerle birlikte değişiyor', () => {
  assert.deepEqual(adaySayilari(LISTE, { universite: 'KTÜ' }), { staj: 1, is: 1, ikisi: 0, toplam: 2 });
  assert.deepEqual(adaySayilari(LISTE, { calisma: 'Remote' }), { staj: 1, is: 1, ikisi: 0, toplam: 2 });
  assert.deepEqual(adaySayilari(LISTE, { yetenek: 'React' }), { staj: 2, is: 1, ikisi: 1, toplam: 2 });
});

test('sekmeler: staj / iş / her ikisi', () => {
  assert.deepEqual(adaylariSuz(LISTE, 'staj', {}).map((o) => o.id), ['a', 'b']);
  assert.deepEqual(adaylariSuz(LISTE, 'is', {}).map((o) => o.id), ['b', 'c']);
  assert.deepEqual(adaylariSuz(LISTE, 'ikisi', {}).map((o) => o.id), ['b']);
});

test('pozisyon: hedef roller + iş pozisyonları, tekrarsız; seçenekler büyük/küçük harf birleşik', () => {
  assert.deepEqual(pozisyonlari(LISTE[2]), ['Yazılım Geliştirici']);
  assert.deepEqual(adaySecenekleri(LISTE, 'yetenek'), ['Python', 'React']);
  assert.ok(adaySuzgeceUyar(LISTE[1], { pozisyon: 'veri analisti' }));
  /* İş arayışı kapalıysa iş pozisyonu süzgece girmiyor. */
  assert.deepEqual(pozisyonlari({ isArayan: false, isPozisyonlari: ['X'], hedefRoller: [] }), []);
});

test('çalışma şekli yalnız açık arayışın tercihinden', () => {
  const o = { stajArayan: false, isArayan: true, stajCalismaSekli: ['On-site'], isCalismaSekli: ['Remote'] };
  assert.ok(!adaySuzgeceUyar(o, { calisma: 'On-site' }));
  assert.ok(adaySuzgeceUyar(o, { calisma: 'Remote' }));
});

test('güncellik şeridi: 30. günde soru, son gün onay + 45', () => {
  const simdi = Date.parse('2027-02-01T12:00:00Z');
  assert.equal(guncellik(true, '2027-01-10T12:00:00Z', simdi).durum, 'guncel');
  const g = guncellik(true, '2027-01-01T12:00:00Z', simdi);
  assert.equal(g.durum, 'soru');
  assert.equal(g.sonGun.toISOString(), '2027-02-15T12:00:00.000Z');
  assert.equal(guncellik(false, '2026-01-01T00:00:00Z', simdi).durum, 'kapali');
});

test('tercih özetleri boş alanı atlıyor', () => {
  assert.equal(tarihEtiketi('2027-06-15'), '15.06.2027');
  assert.deepEqual(stajOzeti({ stajTuru: 'zorunlu', stajSuresi: '30', stajCalismaSekli: ['Hybrid'] }), ['Zorunlu staj', 'Süre: 30 iş günü', 'Hibrit']);
  assert.deepEqual(isOzeti({ isTuru: ['part_time'], isBaslangic: null, isCalismaSekli: [] }), ['Part-time']);
});

/* ------------------------------------------------------------------ */
/* Arayüz ve rıza metni                                                */
/* ------------------------------------------------------------------ */

test('rıza metni yeni paylaşılan tercihleri sayıyor, eski cümleler duruyor', () => {
  const kart = oku('src/components/ArayisKartlari.tsx');
  assert.match(kart, /ilgilendiğin pozisyonlar, çalışma şekli/);
  assert.match(kart, /30 günde bir hâlâ arayıp aramadığını sorarız/);
  assert.match(kart, /Evet, hâlâ arıyorum/);
  assert.match(kart, /İsteğe bağlı/);
});

test('şirket ekranı tek liste: tumu, üç sekme, yedi süzgeç', () => {
  const ekran = oku('src/sirket/SirketAdaylar.tsx');
  assert.match(ekran, /yukleyici\('tumu'\)/);
  assert.match(ekran, /'Her ikisi'/);
  for (const k of ['Üniversite', 'Bölüm', 'Sınıf', 'Şehir', 'Pozisyon', 'Yetenek', 'Çalışma şekli']) {
    assert.ok(ekran.includes(`'${k}'`), `${k} süzgeci olmalı`);
  }
});

test('davet: profil formu ve sohbette kabul/ret, var olan mesajlaşma üzerinden', () => {
  const profil = oku('src/sirket/SirketAdayProfili.tsx');
  assert.match(profil, /Görüşme daveti gönder/);
  assert.match(profil, /gorusmeDavetiGonder\(adayId, ilanId, not\)/);
  const sohbet = oku('src/components/mesaj/SohbetEkrani.tsx');
  assert.match(sohbet, /Kabul et/);
  assert.match(sohbet, /Reddet/);
  assert.match(sohbet, /gorusmeDavetineYanit\(mesajId, kabul\)/);
  const q = oku('src/lib/queries/mesajlasma.ts');
  assert.match(q, /davet_ilan_id, davet_durumu, davet_yanit_at/);
  assert.match(q, /event: 'UPDATE', schema: 'public', table: 'mesajlar'/);
});

test('günlük iş akışı güncelliği ayrı çağrıyla koşuyor', () => {
  const betik = oku('scripts/ogrenci-ilan-bildirimleri.mjs');
  assert.match(betik, /rpc\/gunluk_bildirimler/);
  assert.match(betik, /rpc\/arayis_guncelligi/);
  assert.match(betik, /if \(!gunluk \|\| !guncellik\) process\.exit\(1\)/);
});

test('e-posta: arayis_onay iki göndericide de "Durumu güncelle"', () => {
  assert.match(oku('scripts/bildirim-epostasi.mjs'), /arayisOnayMi\(b\) \? 'Durumu güncelle'/);
  assert.match(oku('supabase/functions/eposta-tetik/index.ts'), /arayisOnay \? 'Durumu güncelle'/);
});

/* ------------------------------------------------------------------ */
/* Veritabanı                                                          */
/* ------------------------------------------------------------------ */

const OGR_A = '11111111-1111-4111-8111-111111111111'; // staj + iş
const OGR_B = '22222222-2222-4222-8222-222222222222'; // yalnız staj
const OGR_C = '33333333-3333-4333-8333-333333333333'; // kapalı
const IK = '44444444-4444-4444-8444-444444444444';    // doğrulanmış şirket üyesi
const IK2 = '55555555-5555-4555-8555-555555555555';   // doğrulanmamış şirket üyesi
const SIRKET = '66666666-6666-4666-8666-666666666666';
const SIRKET2 = '77777777-7777-4777-8777-777777777777';
const ILAN = '88888888-8888-4888-8888-888888888888';
const TASLAK = '99999999-9999-4999-8999-999999999999';
const ILAN2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
let db;

async function olarak(kimlik, sql, params = []) {
  await db.exec('set role authenticated');
  await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub');
  }
}

async function hataKodu(fn) {
  try {
    await fn();
  } catch (e) {
    return e.message;
  }
  return null;
}

/* Sunucu bayrağıyla (yalnız test kurulumu) onay damgasını geriye almak. */
async function onayiGeriAl(id, tur, gun) {
  await db.exec(`
    begin;
    select set_config('stajimvar.arayis_sunucu', '1', true);
    update public.student_profiles set ${tur}_onay_at = now() - interval '${gun} days' where id = '${id}';
    commit;
  `);
}

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
    grant usage on schema public to authenticated, anon, service_role;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);

    create table public.profiles (id uuid primary key, full_name text);
    create table public.companies (id uuid primary key, verified boolean not null default false);
    create table public.company_members (company_id uuid, user_id uuid);
    create table public.social_profiles (profile_id uuid primary key, username text, avatar_path text);
    create table public.student_profiles (
      id uuid primary key,
      is_arayan boolean not null default false, staj_arayan boolean not null default false,
      is_arayan_at timestamptz, staj_arayan_at timestamptz,
      university text, faculty text, department text, grade_level text, city text, graduation_year int,
      soft_skills text[], target_roles text[], cv_path text, bio text, linkedin_url text, github_username text, portfolio_url text
    );
    create table public.student_skills (student_id uuid, name text, level text, years_of_exp int);
    create table public.student_projects (student_id uuid, title text, description text, tech_stack text[], github_url text, live_url text, sort_order int, created_at timestamptz default now());
    create table public.listings (id uuid primary key, company_id uuid, title text, status text);
    create table public.sohbetler (id uuid primary key default gen_random_uuid(), kisi_a uuid, kisi_b uuid, baslatan uuid, durum text, kabul_at timestamptz, son_mesaj_at timestamptz, created_at timestamptz default now());
    create table public.mesajlar (id uuid primary key default gen_random_uuid(), sohbet_id uuid references public.sohbetler(id), gonderen uuid, metin text, created_at timestamptz default clock_timestamp());
    create table public.notifications (
      id uuid primary key default gen_random_uuid(), recipient_id uuid, type text, title text, body text, target_url text,
      read_at timestamptz, created_at timestamptz default clock_timestamp(), dedupe_key text,
      eposta_gonderildi_at timestamptz, eposta_son_hata text, eposta_denemeleri int not null default 0, eposta_sonraki_at timestamptz not null default now()
    );
    create unique index notifications_dedupe_key_idx on public.notifications (dedupe_key) where dedupe_key is not null;
    create table public.bildirim_tercihleri (user_id uuid, yeni_basvuru_eposta boolean, takip_ilan_eposta boolean, haftalik_ozet_eposta boolean, mesaj_eposta boolean);
    create table public.blocks (blocker_id uuid, blocked_id uuid);
    create table public.zamanlanmis_is_kayitlari (is_adi text, islenen int, ayrinti jsonb, created_at timestamptz default now());
    grant select, insert, update, delete on public.student_profiles to authenticated;
    grant select on public.mesajlar, public.notifications to authenticated;

    create function public.sirket_dogrulandi(c uuid) returns boolean language sql stable as $$ select coalesce((select verified from public.companies where id = c), false) $$;
    create function public.is_admin() returns boolean language sql stable as $$ select false $$;
    create function public.is_company_member(c uuid) returns boolean language sql stable as $$ select exists (select 1 from public.company_members where company_id = c and user_id = auth.uid()) $$;
    create function public.sirket_adaylarini_gorebilir(hedef uuid) returns boolean language sql stable security definer set search_path = public as $$ select public.is_company_member(hedef) and public.sirket_dogrulandi(hedef) $$;

    /* Sade mesaj_gonder: sohbet yoksa istek açar, mesajı yazar. */
    create function public.mesaj_gonder(p_alici uuid, p_metin text) returns public.mesajlar
    language plpgsql security definer set search_path = public as $$
    declare ben uuid := auth.uid(); s public.sohbetler%rowtype; m public.mesajlar%rowtype;
    begin
      select * into s from sohbetler where kisi_a = least(ben, p_alici) and kisi_b = greatest(ben, p_alici);
      if not found then
        insert into sohbetler (kisi_a, kisi_b, baslatan, durum) values (least(ben, p_alici), greatest(ben, p_alici), ben, 'istek') returning * into s;
      end if;
      insert into mesajlar (sohbet_id, gonderen, metin) values (s.id, ben, btrim(p_metin)) returning * into m;
      return m;
    end $$;
    create function public.eposta_tetik_cagir() returns void language sql as $$ select $$;

    /* Canlıdaki tetikleyici; işlevini göç değiştiriyor. */
    create function public.arayan_damgasi() returns trigger language plpgsql as $$
    begin
      if new.staj_arayan and not coalesce(old.staj_arayan, false) then new.staj_arayan_at := now(); end if;
      if new.is_arayan and not coalesce(old.is_arayan, false) then new.is_arayan_at := now(); end if;
      return new;
    end $$;
    create trigger student_profiles_arayan_damgasi before insert or update on public.student_profiles for each row execute function public.arayan_damgasi();
    create function public.eposta_tetikle_bildirim() returns trigger language plpgsql as $$ begin return null; end $$;
    create trigger eposta_tetik_bildirim after insert on public.notifications referencing new table as yeni_satirlar for each statement execute function public.eposta_tetikle_bildirim();

    insert into auth.users values
      ('${OGR_A}', 'a@ornek.test', now()), ('${OGR_B}', 'b@ornek.test', now()), ('${OGR_C}', 'c@ornek.test', null),
      ('${IK}', 'ik@ornek.test', now()), ('${IK2}', 'ik2@ornek.test', now());
    insert into public.profiles values ('${OGR_A}', 'Ayşe'), ('${OGR_B}', 'Burak'), ('${OGR_C}', 'Cem'), ('${IK}', 'İK'), ('${IK2}', 'İK2');
    insert into public.social_profiles values ('${OGR_A}', 'ayse', null), ('${OGR_B}', 'burak', null), ('${IK}', 'ornek-sirket', null);
    insert into public.companies values ('${SIRKET}', true), ('${SIRKET2}', false);
    insert into public.company_members values ('${SIRKET}', '${IK}'), ('${SIRKET2}', '${IK2}');
    insert into public.listings values
      ('${ILAN}', '${SIRKET}', 'Yazılım Stajyeri', 'published'),
      ('${TASLAK}', '${SIRKET}', 'Taslak', 'draft'),
      ('${ILAN2}', '${SIRKET2}', 'Başka Şirket İlanı', 'published');
    insert into public.student_profiles (id, staj_arayan, is_arayan, university, department, city) values
      ('${OGR_A}', true, true, 'KTÜ', 'Bilgisayar', 'Trabzon'),
      ('${OGR_B}', true, false, 'ODTÜ', 'Endüstri', 'Ankara'),
      ('${OGR_C}', false, false, 'KTÜ', 'Bilgisayar', 'Trabzon');
  `);
  await db.exec(await readFile(GOC_YOLU, 'utf8'));
});

test('göç: açık arayışların onayı yayın anına yazılıyor, kapalılarınki boş', async () => {
  const r = (await db.query(`select id, staj_onay_at is not null s, is_onay_at is not null i from public.student_profiles order by id`)).rows;
  assert.deepEqual(r.map((x) => [x.s, x.i]), [[true, true], [true, false], [false, false]]);
});

test('istemci onay ve otomatik pasif damgalarını yazamıyor', async () => {
  await olarak(OGR_A, `update public.student_profiles set staj_onay_at = '2020-01-01', is_otomatik_pasif_at = now() where id = '${OGR_A}'`);
  const [r] = (await db.query(`select staj_onay_at > now() - interval '1 hour' taze, is_otomatik_pasif_at from public.student_profiles where id = '${OGR_A}'`)).rows;
  assert.equal(r.taze, true);
  assert.equal(r.is_otomatik_pasif_at, null);
});

test('tercihler isteğe bağlı ve kısıtlı', async () => {
  await olarak(OGR_A, `update public.student_profiles set staj_turu = 'zorunlu', staj_suresi = '30', staj_calisma_sekli = '{Remote}', is_turu = '{part_time}', is_pozisyonlari = '{Veri Analisti}' where id = '${OGR_A}'`);
  assert.ok(await hataKodu(() => olarak(OGR_A, `update public.student_profiles set staj_turu = 'yaz' where id = '${OGR_A}'`)));
  assert.ok(await hataKodu(() => olarak(OGR_A, `update public.student_profiles set is_calisma_sekli = '{Any}' where id = '${OGR_A}'`)));
});

test('kapatınca onay silinir, açınca yeniden başlar', async () => {
  await olarak(OGR_B, `update public.student_profiles set staj_arayan = false where id = '${OGR_B}'`);
  let [r] = (await db.query(`select staj_onay_at from public.student_profiles where id = '${OGR_B}'`)).rows;
  assert.equal(r.staj_onay_at, null);
  await olarak(OGR_B, `update public.student_profiles set staj_arayan = true where id = '${OGR_B}'`);
  [r] = (await db.query(`select staj_onay_at from public.student_profiles where id = '${OGR_B}'`)).rows;
  assert.ok(r.staj_onay_at);
});

test('şirket listesi: doğrulanmamış şirket göremiyor; tumu tekil, tercih yalnız açık arayıştan', async () => {
  assert.match(await hataKodu(() => olarak(IK2, `select public.arayan_ogrenciler('tumu')`)), /dogrulanmis/);
  const [{ arayan_ogrenciler: l }] = await olarak(IK, `select public.arayan_ogrenciler('tumu')`);
  assert.equal(l.toplam, 2);
  assert.equal(l.herIkisi, 1);
  assert.equal(l.ogrenciler.length, 2);
  const a = l.ogrenciler.find((o) => o.id === OGR_A);
  assert.equal(a.stajTuru, 'zorunlu');
  assert.deepEqual(a.isPozisyonlari, ['Veri Analisti']);
  /* Eski çağrı çalışmaya devam ediyor. */
  const [{ arayan_ogrenciler: s }] = await olarak(IK, `select public.arayan_ogrenciler('staj')`);
  assert.equal(s.ogrenciler.length, 2);
  /* Kapalı arayışın tercihi dönmüyor. */
  const [{ aday_profili: b }] = await olarak(IK, `select public.aday_profili('${OGR_B}')`);
  assert.deepEqual(b.isPozisyonlari, []);
});

test('30. gün: soru bir kez; 45. gün: yalnız o arayış kapanıyor (staj ve iş ayrı)', async () => {
  await onayiGeriAl(OGR_A, 'staj', 46);
  await onayiGeriAl(OGR_A, 'is', 31);
  await onayiGeriAl(OGR_B, 'staj', 10);
  await db.exec('set role service_role');
  let r;
  try {
    r = (await db.query(`select public.arayis_guncelligi() s`)).rows[0].s;
  } finally {
    await db.exec('reset role');
  }
  assert.deepEqual(r, { staj_pasif: 1, is_pasif: 0, staj_soru: 0, is_soru: 1 });
  const [a] = (await db.query(`select staj_arayan, is_arayan, staj_otomatik_pasif_at is not null p from public.student_profiles where id = '${OGR_A}'`)).rows;
  assert.deepEqual(a, { staj_arayan: false, is_arayan: true, p: true });
  /* İkinci koşu aynı soruyu tekrar göndermiyor. */
  const ikinci = (await db.query(`select public.arayis_guncelligi() s`)).rows[0].s;
  assert.equal(ikinci.is_soru, 0);
  const n = (await db.query(`select title, target_url, body from public.notifications where type = 'arayis_onay'`)).rows;
  assert.equal(n.length, 1);
  assert.equal(n[0].title, 'Hâlâ iş arıyor musun?');
  assert.equal(n[0].target_url, '/profil');
  assert.match(n[0].body, /\d{2}\.\d{2}\.\d{4} tarihine kadar onaylamazsan/);
  /* Arayış kapanınca listeden düşüyor. */
  const [{ arayan_ogrenciler: l }] = await olarak(IK, `select public.arayan_ogrenciler('tumu')`);
  assert.equal(l.stajArayan, 1);
});

test('soru e-posta kuyruğuna giriyor; yanıtlanınca gitmiyor', async () => {
  const kuyruk = (await db.query(`select tur, alici from public.bildirim_eposta_kuyruktan_al(20, 10)`)).rows;
  assert.deepEqual(kuyruk.map((x) => x.tur), ['arayis_onay']);
  assert.equal(kuyruk[0].alici, 'a@ornek.test');
});

test('öğrenci "hâlâ arıyorum" diyor: onay tazeleniyor, soru okundu; kapalı arayış onaylanamıyor', async () => {
  await olarak(OGR_A, `select public.arayisi_onayla('is')`);
  const [r] = (await db.query(`select is_onay_at > now() - interval '1 minute' taze from public.student_profiles where id = '${OGR_A}'`)).rows;
  assert.equal(r.taze, true);
  const [n] = (await db.query(`select read_at from public.notifications where type = 'arayis_onay'`)).rows;
  assert.ok(n.read_at);
  assert.match(await hataKodu(() => olarak(OGR_A, `select public.arayisi_onayla('staj')`)), /arayis-kapali/);
});

test('yetkiler: günlük iş yalnız service_role, onay anon değil', async () => {
  const yetki = (await db.query(`
    select has_function_privilege('authenticated', 'public.arayis_guncelligi()', 'execute') g,
           has_function_privilege('anon', 'public.arayisi_onayla(text)', 'execute') o,
           has_function_privilege('anon', 'public.gorusme_daveti_gonder(uuid,uuid,text)', 'execute') d,
           has_function_privilege('authenticated', 'public.gorusme_davetine_yanit(uuid,boolean)', 'execute') y`)).rows[0];
  assert.deepEqual(yetki, { g: false, o: false, d: false, y: true });
});

test('görüşme daveti: kapılar, tek bekleyen davet, öğrencinin yanıtı ve bildirim', async () => {
  /* Doğrulanmamış şirket kendi ilanıyla bile gönderemiyor. */
  assert.match(await hataKodu(() => olarak(IK2, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${ILAN2}')`)), /davet-yetki-yok/);
  /* Başka şirketin ilanı ve taslak ilan olmuyor. */
  assert.match(await hataKodu(() => olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${ILAN2}')`)), /davet-yetki-yok/);
  assert.match(await hataKodu(() => olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${TASLAK}')`)), /davet-ilan-yok/);
  /* Arayışı kapalı öğrenci davet almıyor. */
  assert.match(await hataKodu(() => olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_C}', '${ILAN}')`)), /profil-gorunmuyor/);

  const [m] = await olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${ILAN}', 'Salı uygun mu?')`);
  assert.equal(m.davet_durumu, 'bekliyor');
  assert.equal(m.metin, 'Görüşme daveti: Yazılım Stajyeri\n\nSalı uygun mu?');
  assert.match(await hataKodu(() => olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${ILAN}')`)), /davet-zaten-var/);

  /* Gönderen kendi davetini yanıtlayamıyor; sohbete üye olmayan da. */
  assert.match(await hataKodu(() => olarak(IK, `select * from public.gorusme_davetine_yanit('${m.id}', true)`)), /davet-yok/);
  assert.match(await hataKodu(() => olarak(OGR_B, `select * from public.gorusme_davetine_yanit('${m.id}', true)`)), /davet-yok/);

  const [y] = await olarak(OGR_A, `select * from public.gorusme_davetine_yanit('${m.id}', true)`);
  assert.equal(y.davet_durumu, 'kabul');
  const [s] = (await db.query(`select durum from public.sohbetler where id = $1`, [m.sohbet_id])).rows;
  assert.equal(s.durum, 'acik');
  const [n] = (await db.query(`select recipient_id, title, target_url from public.notifications where type = 'gorusme_daveti_yanit'`)).rows;
  assert.deepEqual(n, { recipient_id: IK, title: 'Görüşme davetin kabul edildi', target_url: '/mesajlar/ayse' });
  /* İkinci yanıt yok; yanıtlanmış davetten sonra yeni davet gönderilebilir. */
  assert.match(await hataKodu(() => olarak(OGR_A, `select * from public.gorusme_davetine_yanit('${m.id}', false)`)), /davet-yok/);
  const [m2] = await olarak(IK, `select * from public.gorusme_daveti_gonder('${OGR_A}', '${ILAN}')`);
  const [r] = await olarak(OGR_A, `select * from public.gorusme_davetine_yanit('${m2.id}', false)`);
  assert.equal(r.davet_durumu, 'red');
});
