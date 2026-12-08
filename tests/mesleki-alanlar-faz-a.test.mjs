import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  MESLEKİ ALANLAR — FAZ A (20270226010000), canlı onayı 8 Aralık 2026

  Kullanıcı kararları (8 Aralık 2026): 45 alan, 10 üst kategori, 84 iki
  yönlü ilişki, 656 bölüm (1 bölüm bekliyor). Göç yalnız YENİ tablolar
  ekliyor. Bu dosya mevcut tabloların (24 alan, 657 eşleşme, profiller,
  bağlantılar, mesajlar) satır satır aynı kaldığını ölçüyor.

  Bölüm listesi canlıdan alındı (tests/veri/bolumler-2026-12-08.json:
  657 bölümün slug'ı ve eski alanı).
*/

const GOC = new URL('../supabase/migrations/20270226010000_mesleki_alanlar.sql', import.meta.url);
const BOLUMLER = JSON.parse(readFileSync(new URL('./veri/bolumler-2026-12-08.json', import.meta.url), 'utf8'));
const OGRENCI = '11111111-1111-4111-8111-111111111111';
const OGRENCI2 = '22222222-2222-4222-8222-222222222222';
const YONETICI = '99999999-9999-4999-8999-999999999999';
let db;
let once;

const ozet = async () =>
  (await db.query(`select
     (select md5(coalesce(string_agg(id::text || slug || ad || aktif::text, ',' order by slug), '')) from public.sectors) sektor,
     (select md5(coalesce(string_agg(department_id::text || sector_id::text, ',' order by department_id), '')) from public.department_sectors) esleme,
     (select md5(coalesce(string_agg(profile_id::text || coalesce(sector_id::text, '-') || coalesce(department_id::text, '-'), ',' order by profile_id), '')) from public.social_profiles) profil,
     (select count(*) from public.connections) baglanti,
     (select count(*) from public.mesajlar) mesaj`)).rows[0];

async function olarak(kimlik, sql, params = []) {
  await db.exec('set role authenticated');
  await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub');
  }
}

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema sosyal_gizli;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    create function public.is_admin() returns boolean language sql stable as $$ select auth.uid() = '${YONETICI}'::uuid $$;
    grant execute on function public.is_admin() to anon, authenticated;
    create table public.sectors (id uuid primary key default gen_random_uuid(), slug text unique, ad text, aktif boolean default true);
    create table public.departments (id uuid primary key default gen_random_uuid(), slug text unique, ad text);
    create table public.department_sectors (department_id uuid primary key references public.departments(id), sector_id uuid references public.sectors(id));
    create table public.social_profiles (profile_id uuid primary key, department_id uuid references public.departments(id), sector_id uuid references public.sectors(id), sirket_id uuid);
    create table public.connections (requester_id uuid, addressee_id uuid, durum text);
    create table public.mesajlar (id serial primary key, metin text);
  `);
  const alanlar = [...new Set(BOLUMLER.map((b) => b.alan))];
  for (const a of alanlar) await db.query('insert into public.sectors (slug, ad) values ($1, $1)', [a]);
  for (const b of BOLUMLER) {
    await db.query('insert into public.departments (slug, ad) values ($1, $1)', [b.slug]);
    await db.query(
      `insert into public.department_sectors select d.id, s.id from public.departments d, public.sectors s where d.slug = $1 and s.slug = $2`,
      [b.slug, b.alan],
    );
  }
  await db.query(`insert into public.social_profiles select $1, d.id, ds.sector_id, null from public.departments d join public.department_sectors ds on ds.department_id = d.id where d.slug = 'matematik-muhendisligi'`, [OGRENCI]);
  await db.query(`insert into public.social_profiles select $1, d.id, ds.sector_id, null from public.departments d join public.department_sectors ds on ds.department_id = d.id where d.slug = 'muhendislik-ve-doga-bilimleri-programlari'`, [OGRENCI2]);
  await db.exec(`insert into public.connections values ('${OGRENCI}', '${OGRENCI2}', 'kabul'); insert into public.mesajlar (metin) values ('merhaba');`);
  once = await ozet();
  await db.exec(await readFile(GOC, 'utf8'));
});

test('sayılar: 45 alan, 10 üst kategori, 84 ilişki, 656 bölüm', async () => {
  const r = (await db.query(`select (select count(*)::int from public.mesleki_alanlar) alan,
    (select count(distinct ust_kategori)::int from public.mesleki_alanlar) ust,
    (select count(*)::int from public.mesleki_alan_iliskileri) iliski,
    (select count(*)::int from public.bolum_mesleki_alanlari) esleme`)).rows[0];
  assert.deepEqual(r, { alan: 45, ust: 10, iliski: 84, esleme: 656 });
});

test('mevcut veri satır satır aynı: 24 alan, 657 eşleşme, profiller, bağlantı, mesaj', async () => {
  assert.deepEqual(await ozet(), once);
  assert.equal((await db.query('select count(*)::int n from public.department_sectors')).rows[0].n, 657);
});

test('kararlar: Matematik Müh. temel bilimler, 17 değişiklik örnekleri, bekleyen bölüm uygulanmadı', async () => {
  const alan = async (slug) =>
    (await db.query(`select m.slug, b.kaynak from public.bolum_mesleki_alanlari b join public.departments d on d.id = b.department_id
                     join public.mesleki_alanlar m on m.id = b.alan_id where d.slug = $1`, [slug])).rows[0] ?? null;
  assert.deepEqual(await alan('matematik-muhendisligi'), { slug: 'temel-bilimler', kaynak: 'kullanici-karari' });
  assert.deepEqual(await alan('fotonik'), { slug: 'elektrik-elektronik-enerji', kaynak: 'kullanici-degisikligi' });
  assert.deepEqual(await alan('tarim-ekonomisi'), { slug: 'tarim-hayvancilik', kaynak: 'kullanici-degisikligi' });
  assert.deepEqual(await alan('turkoloji'), { slug: 'dil-edebiyat-ceviri', kaynak: 'kullanici-degisikligi' });
  assert.equal(await alan('muhendislik-ve-doga-bilimleri-programlari'), null);
  const kaynak = (await db.query('select kaynak, count(*)::int n from public.bolum_mesleki_alanlari group by 1 order by 1')).rows;
  assert.deepEqual(Object.fromEntries(kaynak.map((k) => [k.kaynak, k.n])),
    { kural: 577, 'kullanici-degisikligi': 17, 'kullanici-karari': 1, 'kullanici-onayi': 61 });
});

test('eski ilan alanı her eşleşmede kayıtlı', async () => {
  const n = (await db.query(`select count(*)::int n from public.bolum_mesleki_alanlari b
    join public.department_sectors ds on ds.department_id = b.department_id where b.eski_sector_id = ds.sector_id`)).rows[0].n;
  assert.equal(n, 656);
});

test('ilişkiler iki yönlü ve tekil; Matematik Müh. ilişkileri yazılım ve veri', async () => {
  const r = await db.query(`select
     sosyal_gizli.alanlar_iliskili(a.id, b.id) ab, sosyal_gizli.alanlar_iliskili(b.id, a.id) ba,
     sosyal_gizli.alanlar_iliskili(a.id, v.id) av, sosyal_gizli.alanlar_iliskili(t.id, f.id) tf
     from public.mesleki_alanlar a, public.mesleki_alanlar b, public.mesleki_alanlar v, public.mesleki_alanlar t, public.mesleki_alanlar f
     where a.slug = 'temel-bilimler' and b.slug = 'yazilim-gelistirme' and v.slug = 'veri-yapay-zeka'
       and t.slug = 'tekstil-moda' and f.slug = 'finans-bankacilik-sigorta'`);
  assert.deepEqual(r.rows[0], { ab: true, ba: true, av: true, tf: false });
});

test('öğrencinin mesleki alanı bölümden türüyor; bekleyen bölümde NULL', async () => {
  const r = (await db.query(`select (select slug from public.mesleki_alanlar where id = sosyal_gizli.mesleki_alan($1)) a,
                                    sosyal_gizli.mesleki_alan($2) b`, [OGRENCI, OGRENCI2])).rows[0];
  assert.deepEqual(r, { a: 'temel-bilimler', b: null });
});

test('yetki: herkes okur, yalnız yönetici yazar', async () => {
  const okunan = await olarak(OGRENCI, 'select count(*)::int n from public.mesleki_alanlar');
  assert.equal(okunan[0].n, 45);
  await assert.rejects(olarak(OGRENCI, `insert into public.mesleki_alanlar (slug, ad, ust_kategori) values ('deneme', 'Deneme', 'is')`));
  await olarak(YONETICI, `insert into public.mesleki_alanlar (slug, ad, ust_kategori) values ('deneme-alan', 'Deneme', 'is')`);
  await olarak(YONETICI, `delete from public.mesleki_alanlar where slug = 'deneme-alan'`);
});

test('geri alma: başlıktaki komutlar göçü tümüyle kaldırıyor, eski veri aynı kalıyor', async () => {
  const s = readFileSync(GOC, 'utf8');
  const blok = s.slice(s.indexOf('GERİ ALMA'), s.indexOf('*/', s.indexOf('GERİ ALMA')));
  const komutlar = blok.split('\n').map((x) => x.trim()).filter((x) => x.startsWith('drop '));
  assert.equal(komutlar.length, 5);
  /* Aynı veritabanını bozmamak için geri almayı bir işlem içinde deneyip geri sarıyoruz. */
  await db.exec('begin');
  try {
    for (const k of komutlar) await db.exec(k);
    const kalan = (await db.query(`select count(*)::int n from pg_class where relname in ('mesleki_alanlar','mesleki_alan_iliskileri','bolum_mesleki_alanlari')`)).rows[0].n;
    assert.equal(kalan, 0);
    const fonk = (await db.query(`select count(*)::int n from pg_proc where proname in ('mesleki_alan','alanlar_iliskili')`)).rows[0].n;
    assert.equal(fonk, 0);
    assert.deepEqual(await ozet(), once);
  } finally {
    await db.exec('rollback');
  }
});

test('göç: mevcut tabloya yazmıyor, silmiyor; yorumlarda ; yok', () => {
  const s = readFileSync(GOC, 'utf8');
  const kod = s.replace(/\/\*[\s\S]*?\*\//g, '');
  /* Yalnız komut başları: "grant ... update" ve "on delete cascade" yetki/kısıt tanımı. */
  assert.doesNotMatch(kod, /^\s*(update|delete\s+from|truncate|drop)\b/im);
  assert.doesNotMatch(kod, /alter table public\.(sectors|department_sectors|social_profiles|connections|community_members|listings|mesajlar|sohbetler)\b/i);
  assert.doesNotMatch(kod, /insert into public\.(sectors|department_sectors|social_profiles|connections|community_members|listings)\b/i);
  for (const y of s.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
});
