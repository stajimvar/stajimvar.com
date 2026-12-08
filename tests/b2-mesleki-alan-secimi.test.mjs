import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  FAZ B-2 — MESLEKİ ALAN SEÇİMİ (20270228010000)

  Kullanıcı kararları (8 Aralık 2026): seçim zorunlu değil; bölümü
  katalogda olmayan alan seçemez (bölüm talebi); ortak program ilk seçimde
  beklemez, sonra 30 günde bir; bölümlü profiller ve bölüm kilidi aynen;
  yönetici düzeltmesi gerekçeli ve izli. Kilit ve alan fonksiyonlarının
  göç öncesi hâli geri alma dosyasından (canlıyla md5 eşit) kuruluyor.
*/

const GOC = new URL('../supabase/migrations/20270228010000_b2_mesleki_alan_secimi.sql', import.meta.url);
const GERI = new URL('../supabase/geri-al/20270228010000_b2_mesleki_alan_secimi.sql', import.meta.url);

const ESKI = '11111111-1111-4111-8111-111111111111';   // bölümlü (Tekstil)
const BOS = '22222222-2222-4222-8222-222222222222';    // bölümsüz
const ORTAK = '33333333-3333-4333-8333-333333333333';  // bölümsüz, ortak programı seçecek
const RESMI = '44444444-4444-4444-8444-444444444444';
const SIRKET = '55555555-5555-4555-8555-555555555555';
const YONETICI = '99999999-9999-4999-8999-999999999999';
const TEKSTIL = 'aaaaaaaa-0000-4000-8000-000000000001';
const YAZILIM = 'aaaaaaaa-0000-4000-8000-000000000002';
const D_MODA = 'bbbbbbbb-0000-4000-8000-000000000001';
const D_ORTAK = 'bbbbbbbb-0000-4000-8000-000000000002';
const S_ESKI = 'cccccccc-0000-4000-8000-000000000001';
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
const hataKodu = async (p) => {
  try {
    await p;
    return null;
  } catch (e) {
    return `${e.detail ?? ''}|${e.message}`;
  }
};
const alan = async (kim) => (await db.query('select sosyal_gizli.mesleki_alan($1) a', [kim])).rows[0].a;
const satirOzeti = async () =>
  (await db.query(`select md5(string_agg(profile_id::text || coalesce(department_id::text,'-') || coalesce(sector_id::text,'-'), ',' order by profile_id)) m from public.social_profiles`)).rows[0].m;

let oncekiOzet;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema sosyal_gizli;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public, sosyal_gizli to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    create function public.is_admin() returns boolean language sql stable as $$ select auth.uid() = '${YONETICI}'::uuid $$;
    grant execute on function public.is_admin() to anon, authenticated;

    create table public.profiles (id uuid primary key);
    create table public.sectors (id uuid primary key);
    create table public.departments (id uuid primary key, slug text unique, ad text, aktif boolean default true);
    create table public.department_sectors (department_id uuid primary key, sector_id uuid);
    create table public.mesleki_alanlar (id uuid primary key, slug text unique, ad text, aktif boolean default true);
    create table public.bolum_mesleki_alanlari (department_id uuid primary key, alan_id uuid references public.mesleki_alanlar(id));
    create table public.social_profiles (profile_id uuid primary key references public.profiles(id), username text, department_id uuid,
      sector_id uuid, sirket_id uuid, resmi_mi boolean default false, updated_at timestamptz);
    create table public.student_profiles (id uuid primary key, department text);
    create table public.social_profile_denetim (
      id bigserial primary key, profile_id uuid not null references public.profiles(id), alan text not null, eski_deger text, yeni_deger text,
      yapan uuid references public.profiles(id), gerekce text not null, created_at timestamptz not null default now(),
      constraint social_profile_denetim_alan_check check (alan = any (array['department_id', 'sector_id'])),
      constraint social_profile_denetim_gerekce_check check (length(btrim(gerekce)) >= 5 and length(btrim(gerekce)) <= 500));

    alter table public.social_profiles enable row level security;
    create policy "kendi sosyal profilini okur" on public.social_profiles for select using (profile_id = auth.uid());
    create policy "kendi sosyal profilini gunceller" on public.social_profiles for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());
    grant select, update on public.social_profiles to authenticated;

    insert into public.profiles values ('${ESKI}'), ('${BOS}'), ('${ORTAK}'), ('${RESMI}'), ('${SIRKET}'), ('${YONETICI}');
    insert into public.sectors values ('${S_ESKI}');
    insert into public.departments values ('${D_MODA}', 'moda-tasarimi', 'Moda Tasarımı', true), ('${D_ORTAK}', 'muhendislik-ve-doga-bilimleri-programlari', 'Mühendislik ve Doğa Bilimleri Programları', true);
    insert into public.department_sectors values ('${D_MODA}', '${S_ESKI}'), ('${D_ORTAK}', '${S_ESKI}');
    insert into public.mesleki_alanlar values ('${TEKSTIL}', 'tekstil-moda', 'Tekstil ve Moda', true), ('${YAZILIM}', 'yazilim-gelistirme', 'Yazılım Geliştirme', true);
    insert into public.bolum_mesleki_alanlari values ('${D_MODA}', '${TEKSTIL}');
    insert into public.social_profiles (profile_id, username, department_id, sector_id, resmi_mi, sirket_id) values
      ('${ESKI}', 'eski', '${D_MODA}', '${S_ESKI}', false, null),
      ('${BOS}', 'bos', null, null, false, null),
      ('${ORTAK}', 'ortak', null, null, false, null),
      ('${RESMI}', 'resmi', '${D_MODA}', '${S_ESKI}', true, null),
      ('${SIRKET}', 'sirket', null, null, false, '${SIRKET}');
    insert into public.student_profiles values ('${ESKI}', 'Moda Tasarımı'), ('${BOS}', null), ('${ORTAK}', '  ');
  `);
  /* Göç öncesi hâl: geri alma dosyasındaki eski kilit ve B-1 alan tanımı (canlıyla md5 eşit). */
  const geri = await readFile(GERI, 'utf8');
  /* Fonksiyonun başından gövdeyi kapatan ikinci `$function$` işaretine kadar. */
  const al = (bas) => {
    const a = geri.indexOf(bas);
    const ilk = geri.indexOf('$function$', a);
    const ikinci = geri.indexOf('$function$', ilk + 10);
    return geri.slice(a, ikinci + 10);
  };
  const a = geri.indexOf('create or replace function sosyal_gizli.mesleki_alan');
  await db.exec(geri.slice(a, geri.indexOf('$$;', a) + 3));
  await db.exec(al('CREATE OR REPLACE FUNCTION public.kimlik_kilidi'));
  await db.exec(`create trigger social_profiles_kimlik_kilidi before update on public.social_profiles for each row execute function public.kimlik_kilidi()`);
  oncekiOzet = await satirOzeti();
  await db.exec(await readFile(GOC, 'utf8'));
});

test('bölümlü profil değişmiyor; satırlar aynı; resmî ve şirket alansız', async () => {
  assert.equal(await satirOzeti(), oncekiOzet);
  assert.equal(await alan(ESKI), TEKSTIL);
  assert.equal(await alan(RESMI), null);
  assert.equal(await alan(SIRKET), null);
  assert.equal(await alan(BOS), null);
  const bos = (await db.query('select count(*)::int n from public.social_profiles where hedef_mesleki_alan_id is not null')).rows[0].n;
  assert.equal(bos, 0);
});

test('bölümsüz öğrenci bölümünü bir kez seçer; alan bölümden; CV metni boşsa dolar; iz düşer', async () => {
  const r = await olarak(BOS, `select public.sosyal_bolum_sec('moda-tasarimi') s`);
  assert.equal(r[0].s, 'tekstil-moda');
  assert.equal(await alan(BOS), TEKSTIL);
  const cv = (await db.query('select department from public.student_profiles where id = $1', [BOS])).rows[0].department;
  assert.equal(cv, 'Moda Tasarımı');
  const iz = (await db.query(`select alan, yeni_deger, yapan from public.social_profile_denetim where profile_id = $1`, [BOS])).rows;
  assert.deepEqual(iz, [{ alan: 'bolum_secimi', yeni_deger: 'moda-tasarimi', yapan: BOS }]);
  assert.match(await hataKodu(olarak(BOS, `select public.sosyal_bolum_sec('moda-tasarimi')`)), /bolum-kilitli/);
  assert.match(await hataKodu(olarak(ESKI, `select public.sosyal_bolum_sec('moda-tasarimi')`)), /bolum-kilitli/);
});

test('katalogda olmayan bölüm seçilemez; bölümsüz öğrenci doğrudan alan seçemez', async () => {
  assert.match(await hataKodu(olarak(ORTAK, `select public.sosyal_bolum_sec('olmayan-bolum')`)), /bolum-bulunamadi/);
  assert.match(await hataKodu(olarak(ORTAK, `select public.mesleki_alan_sec('yazilim-gelistirme')`)), /once-bolum/);
});

test('ortak program: ilk seçim beklemesiz, sonra 30 günde bir; 45 dışı alan yok', async () => {
  const r = await olarak(ORTAK, `select public.sosyal_bolum_sec('muhendislik-ve-doga-bilimleri-programlari') s`);
  assert.equal(r[0].s, null);
  assert.equal(await alan(ORTAK), null);
  assert.match(await hataKodu(olarak(ORTAK, `select public.mesleki_alan_sec('uydurma-alan')`)), /alan-bulunamadi/);
  await olarak(ORTAK, `select public.mesleki_alan_sec('yazilim-gelistirme')`);
  assert.equal(await alan(ORTAK), YAZILIM);
  assert.match(await hataKodu(olarak(ORTAK, `select public.mesleki_alan_sec('tekstil-moda')`)), /bekleme:\d{4}-\d{2}-\d{2}/);
  /* Aynı alan yeniden seçilirse işlem yok, hata yok. */
  await olarak(ORTAK, `select public.mesleki_alan_sec('yazilim-gelistirme')`);
  await db.exec(`update public.social_profile_denetim set created_at = now() - interval '31 days' where profile_id = '${ORTAK}' and alan = 'mesleki_alan'`);
  await olarak(ORTAK, `select public.mesleki_alan_sec('tekstil-moda')`);
  assert.equal(await alan(ORTAK), TEKSTIL);
  const iz = (await db.query(`select eski_deger, yeni_deger from public.social_profile_denetim where profile_id = $1 and alan = 'mesleki_alan' order by id`, [ORTAK])).rows;
  assert.deepEqual(iz, [{ eski_deger: null, yeni_deger: 'yazilim-gelistirme' }, { eski_deger: 'yazilim-gelistirme', yeni_deger: 'tekstil-moda' }]);
});

test('bölümü eşleşen öğrenci alan seçemez; resmî ve şirket seçemez', async () => {
  assert.match(await hataKodu(olarak(ESKI, `select public.mesleki_alan_sec('yazilim-gelistirme')`)), /alan-bolumden/);
  assert.match(await hataKodu(olarak(RESMI, `select public.mesleki_alan_sec('yazilim-gelistirme')`)), /ogrenci-degil/);
  assert.match(await hataKodu(olarak(SIRKET, `select public.sosyal_bolum_sec('moda-tasarimi')`)), /ogrenci-degil/);
});

test('istemci hedef alanı ve bölümü doğrudan yazamaz (kilit)', async () => {
  /* Gerçek bir değişiklik: mevcut değerden farklı (boşaltma da bir değişiklik). */
  assert.match(await hataKodu(olarak(ORTAK, `update public.social_profiles set hedef_mesleki_alan_id = null where profile_id = '${ORTAK}'`)), /alan-dogrudan-yazilamaz/);
  assert.match(await hataKodu(olarak(ESKI, `update public.social_profiles set department_id = '${D_ORTAK}' where profile_id = '${ESKI}'`)), /Bölüm seçildikten sonra değiştirilemez/);
  assert.equal(await alan(ESKI), TEKSTIL);
});

test('yönetici düzeltmesi: yalnız yönetici, gerekçe zorunlu, yalnız ortak program, iz düşer', async () => {
  assert.match(await hataKodu(olarak(ESKI, `select public.yonetici_mesleki_alan_duzelt('${ORTAK}', 'yazilim-gelistirme', 'gerekçe metni')`)), /yonetici-degil/);
  assert.match(await hataKodu(olarak(YONETICI, `select public.yonetici_mesleki_alan_duzelt('${ORTAK}', 'yazilim-gelistirme', 'kısa')`)), /gerekce-zorunlu/);
  assert.match(await hataKodu(olarak(YONETICI, `select public.yonetici_mesleki_alan_duzelt('${ESKI}', 'yazilim-gelistirme', 'öğrenci talebi')`)), /alan-bolumden/);
  await olarak(YONETICI, `select public.yonetici_mesleki_alan_duzelt('${ORTAK}', 'yazilim-gelistirme', 'Öğrencinin e-posta talebi üzerine')`);
  assert.equal(await alan(ORTAK), YAZILIM);
  const son = (await db.query(`select yapan, gerekce from public.social_profile_denetim where profile_id = $1 order by id desc limit 1`, [ORTAK])).rows[0];
  assert.deepEqual(son, { yapan: YONETICI, gerekce: 'Öğrencinin e-posta talebi üzerine' });
});

test('yetki: anon çağıramaz', async () => {
  for (const f of ['public.sosyal_bolum_sec(text)', 'public.mesleki_alan_sec(text)', 'public.yonetici_mesleki_alan_duzelt(uuid, text, text)']) {
    assert.equal((await db.query(`select has_function_privilege('anon', '${f}', 'execute') a`)).rows[0].a, false, f);
  }
});

test('göç: mevcut satır yazmıyor, yeni tablo yok; yorumlarda ; yok', () => {
  const s = readFileSync(GOC, 'utf8');
  const kod = s.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /create\s+table/i);
  /* Göç gövdesinde (fonksiyon dışı) update/insert/delete yok. */
  const fonksiyonsuz = kod.replace(/\$\$[\s\S]*?\$\$/g, '').replace(/\$function\$[\s\S]*?\$function\$/g, '');
  assert.doesNotMatch(fonksiyonsuz, /^\s*(update|insert|delete|truncate)\b/im);
  for (const y of s.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
});

test('geri alma: seçim varken onaysız reddeder; onayla eski hâle döner', async () => {
  const geri = await readFile(GERI, 'utf8');
  await assert.rejects(db.exec(geri), /once yedekle/);
  await db.exec('rollback').catch(() => {});
  const onayli = geri.replace('begin;', "begin;\nset local geri_al.onay = 'evet';");
  await db.exec(onayli);
  const r = (await db.query(`select
    (select count(*)::int from information_schema.columns where table_name = 'social_profiles' and column_name = 'hedef_mesleki_alan_id') sutun,
    (select count(*)::int from pg_proc where proname in ('sosyal_bolum_sec', 'mesleki_alan_sec', 'yonetici_mesleki_alan_duzelt')) rpc,
    (select md5(prosrc) from pg_proc where proname = 'kimlik_kilidi') kilit`)).rows[0];
  assert.deepEqual(r, { sutun: 0, rpc: 0, kilit: '10613b9fd88a67190f982d0f8a6118f3' });
  /* Bölüm seçimleri (öğrencinin kendi işlemi) yerinde; denetim kaydı korunuyor. */
  assert.equal(await alan(BOS), TEKSTIL);
  assert.ok((await db.query(`select count(*)::int n from public.social_profile_denetim where alan = 'mesleki_alan'`)).rows[0].n >= 2);
});
