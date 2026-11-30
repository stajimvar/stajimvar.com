import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { konumCoz, konumEtiketiCoz, KONUM_DURUMU } from '../src/lib/konum-coz.mjs';
import { ilanIli } from '../src/lib/ilan-ili.mjs';
import { sozlukSql } from '../scripts/konum-sozlugu.mjs';

/*
  KONUM ÇÖZÜMLEME VE TEK SAYAÇ (20270130010000, 30 Kasım 2026)

  Canlıda /staj-ilanlari "İstanbul 111", /staj-raporu "İstanbul 51" diyordu;
  şehir dökümünde "Besiktas", "FABRIKA, İstanbul", "İstanbul, İzmir, Bursa,
  Ankara" ayrı şehirdi. Örnekler canlı `city` değerlerinden alındı.
*/

const GOC = fs.readFileSync('supabase/migrations/20270130010000_konum_cozumleme.sql', 'utf8').replace(/\r\n/g, '\n');
const DONEM_GOCU = fs.readFileSync('supabase/migrations/20270131010000_acik_donem.sql', 'utf8');

/* [ham metin, ülke, beklenen il, beklenen ilçe, beklenen durum] */
const ORNEKLER = [
  ['İstanbul', 'TR', 'İstanbul', null, 'il'],
  ['Istanbul', 'TR', 'İstanbul', null, 'il'],
  ['Besiktas, Istanbul Turkey', 'TR', 'İstanbul', 'Beşiktaş', 'il'],
  ['TUR-34 Istanbul Umraniye', 'TR', 'İstanbul', 'Ümraniye', 'il'],
  ['Beyoğlu', 'TR', 'İstanbul', 'Beyoğlu', 'il'],
  ['Şişli', 'TR', 'İstanbul', 'Şişli', 'il'],
  ['Umraniye', 'TR', 'İstanbul', 'Ümraniye', 'il'],
  ['Gayrettepe', 'TR', 'İstanbul', null, 'il'],
  ['İstanbul - Çamlıca', 'TR', 'İstanbul', null, 'il'],
  ['Turkey, Istanbul, Bilisim Vadisi', 'TR', 'İstanbul', null, 'il'],
  ['FABRIKA, İSTANBUL, Turkey', 'TR', 'İstanbul', null, 'il'],
  ['Turkey - Istanbul', 'TR', 'İstanbul', null, 'il'],
  ['TUR - Istanbul', 'TR', 'İstanbul', null, 'il'],
  ['Ceyhan', 'TR', 'Adana', 'Ceyhan', 'il'],
  ['Yunusemre', 'TR', 'Manisa', 'Yunusemre', 'il'],
  ['Ahlatlıbel', 'TR', 'Ankara', null, 'il'],
  ['Gebze', 'TR', 'Kocaeli', 'Gebze', 'il'],
  /* Çöp: şehir sayısına girmez, ilan yayında kalır. */
  ['İstanbul, İzmir, Ankara, Bursa', 'TR', null, null, 'okunamadi'],
  ['İstanbul, İzmir, Bursa, Ankara', 'TR', null, null, 'okunamadi'],
  ['FABRIKA', 'TR', null, null, 'okunamadi'],
  ['Bilisim Vadisi', 'TR', null, null, 'okunamadi'],
  ['Türkiye', 'TR', null, null, 'okunamadi'],
  ['Merkez Bina', 'TR', null, null, 'okunamadi'],
  ['???', 'TR', null, null, 'okunamadi'],
  ['', 'TR', null, null, 'bos'],
  [null, 'TR', null, null, 'bos'],
  /* Ülke kodu yok: il çıkarılıyor ama Türkiye sayısına katılmıyor. */
  ['İstanbul', null, 'İstanbul', null, 'ulkesiz'],
  [null, null, null, null, 'ulkesiz'],
  /* Yurt dışı: il yok, Türk ili adı geçse de. */
  ['Paris', 'FR', null, null, 'yurtdisi'],
  ['Istanbul', 'DE', null, null, 'yurtdisi'],
];

test('çöp konum örnekleri: il / ilçe / durum', () => {
  for (const [city, ulke, il, ilce, durum] of ORNEKLER) {
    const k = konumCoz({ city, country_code: ulke });
    assert.deepEqual([k.il, k.ilce, k.durum], [il, ilce, durum], `${city} / ${ulke}`);
  }
});

test('ilçe asla il değil; çöp metin şehir etiketi olmuyor; Türkçe yazım düzeliyor', () => {
  assert.equal(konumEtiketiCoz({ city: 'Besiktas, Istanbul Turkey', country_code: 'TR' }), 'Beşiktaş, İstanbul');
  assert.equal(konumEtiketiCoz({ city: 'Umraniye', country_code: 'TR' }), 'Ümraniye, İstanbul');
  for (const city of ['FABRIKA', 'İstanbul, İzmir, Bursa, Ankara', 'Türkiye', 'Bilisim Vadisi']) {
    assert.equal(konumEtiketiCoz({ city, country_code: 'TR' }), null, city);
    assert.equal(ilanIli({ city, country_code: 'TR' }), null, city);
  }
  assert.equal(KONUM_DURUMU.OKUNAMADI, 'okunamadi');
});

test('göçteki sözlük JS sözlüğüyle birebir aynı (elle yazılmadı)', () => {
  assert.ok(GOC.includes(sozlukSql()), 'node scripts/konum-sozlugu.mjs çıktısı göçte yok ya da eski');
});

/* ------------------------------------------------------------ SQL */

let db;
const SIRKET_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const SIRKET_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ALAN = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create table public.companies(id uuid primary key, name text);
    create table public.sectors(id uuid primary key, ad text, aktif boolean default true);
    create table public.listings(
      id serial primary key, company_id uuid, title text, city text, country_code text,
      status text default 'published', application_deadline date, work_type text default 'On-site',
      is_paid boolean, created_at timestamptz default now(), source_verified_at timestamptz,
      alan_idleri uuid[] default '{}', il text, ilce text,
      term text default 'All Year', origin text default 'scraped');
    insert into public.companies values ('${SIRKET_A}', 'A Şirketi'), ('${SIRKET_B}', 'B Şirketi');
    insert into public.sectors values ('${ALAN}', 'Yazılım', true);
    /* Göçten ÖNCE var olan, il'i eski toplu işle yanlış yazılmış satır. */
    insert into public.listings (company_id, title, city, country_code, il)
      values ('${SIRKET_A}', 'Eski', 'İstanbul, İzmir, Ankara, Bursa', 'TR', 'İstanbul');
  `);
  await db.exec(GOC);
  await db.exec(DONEM_GOCU);
});

const coz = async (city, ulke) =>
  (await db.query('select il, ilce, durum from public.konum_coz($1, $2)', [city, ulke])).rows[0];

test('SQL konum_coz her örnekte JS konumCoz ile aynı', async () => {
  for (const [city, ulke] of ORNEKLER) {
    const js = konumCoz({ city, country_code: ulke });
    const sql = await coz(city, ulke);
    assert.deepEqual([sql.il, sql.ilce, sql.durum], [js.il, js.ilce, js.durum], `${city} / ${ulke}`);
  }
});

test('geri doldurma eski yanlış ili düzeltti; tetikleyici ekleme ve değişiklikte yazıyor', async () => {
  const [eski] = (await db.query(`select il, konum_durumu from public.listings where title = 'Eski'`)).rows;
  assert.deepEqual(eski, { il: null, konum_durumu: 'okunamadi' });

  await db.query(`insert into public.listings (company_id, title, city, country_code)
                  values ($1, 'Yeni', 'Besiktas, Istanbul Turkey', 'TR')`, [SIRKET_A]);
  let [y] = (await db.query(`select il, ilce, konum_durumu from public.listings where title = 'Yeni'`)).rows;
  assert.deepEqual(y, { il: 'İstanbul', ilce: 'Beşiktaş', konum_durumu: 'il' });

  await db.query(`update public.listings set city = 'Paris', country_code = 'FR' where title = 'Yeni'`);
  [y] = (await db.query(`select il, ilce, konum_durumu from public.listings where title = 'Yeni'`)).rows;
  assert.deepEqual(y, { il: null, ilce: null, konum_durumu: 'yurtdisi' });
  await db.query(`delete from public.listings where title = 'Yeni'`);
});

test('tek sayaç: açık ilan, Türkiye/yurt dışı/belirsiz, il dağılımı katalogla aynı tanım', async () => {
  await db.exec(`delete from public.listings;`);
  const ekle = (city, ulke, ekler = '') => db.query(
    `insert into public.listings (company_id, title, city, country_code, application_deadline, status, source_verified_at, alan_idleri, work_type, is_paid)
     values ($1, 'x', $2, $3, ${ekler || 'null, \'published\', now(), \'{' + ALAN + '}\', \'Remote\', true'})`,
    [SIRKET_A, city, ulke]);
  await ekle('İstanbul', 'TR');
  await ekle('Besiktas', 'TR');
  await ekle('Umraniye', 'TR');
  await ekle('Ankara', 'TR');
  await ekle('İstanbul, İzmir, Ankara, Bursa', 'TR');
  await ekle('', 'TR');
  await ekle('Berlin', 'DE');
  await ekle('İstanbul', null);
  /* Son başvurusu geçmiş ve taslak: sayılmıyor. */
  await ekle('İstanbul', 'TR', `'2020-01-01', 'published', null, '{}', 'On-site', null`);
  await ekle('İstanbul', 'TR', `null, 'draft', null, '{}', 'On-site', null`);
  await db.query(`update public.listings set company_id = $1 where city = 'Berlin'`, [SIRKET_B]);

  const s = (await db.query('select public.ilan_sayaclari() as s')).rows[0].s;
  assert.equal(s.acik, 8);
  assert.equal(s.turkiye, 6);
  assert.equal(s.yurtdisi, 1);
  assert.equal(s.ulkesiz, 1);
  assert.deepEqual(s.iller, [{ il: 'İstanbul', adet: 3 }, { il: 'Ankara', adet: 1 }]);
  assert.equal(s.konumOkunamayan, 1);
  assert.equal(s.konumBos, 1);
  assert.equal(s.sirket, 2);
  assert.equal(s.kontrolEdilenTurkiye, 6);
  assert.ok(s.sonKontrolTurkiye);
  assert.deepEqual(s.ulkeler, [{ kod: 'DE', adet: 1 }]);
  assert.deepEqual(s.alanlar, [{ ad: 'Yazılım', adet: 8 }]);
  assert.equal(s.uzaktan, 8);
  assert.equal(s.ucretliBelirten, 8);
  /* 'All Year' kaynaktan gelmiyor (şirket formunda da kendiliğinden): dönem sayılmıyor (20270131010000). */
  assert.deepEqual(s.donemler, []);
  await db.query(`update public.listings set origin = 'employer_posted' where city = 'Umraniye'`);
  /* Açık dönem sayılıyor; bitmiş dönem yalnız son başvurusu gelecekteyse. */
  await db.query(`update public.listings set term = 'Summer 2099' where city = 'Ankara'`);
  await db.query(`update public.listings set term = 'Summer 2020' where city = 'Besiktas'`);
  await db.query(`update public.listings set term = 'Long-term 2020', application_deadline = '2099-01-01'
                   where city = 'İstanbul' and country_code = 'TR' and status = 'published' and application_deadline is null`);
  const s2 = (await db.query('select public.ilan_sayaclari() as s')).rows[0].s;
  assert.deepEqual(s2.donemler, [{ term: 'Long-term 2020', adet: 1 }, { term: 'Summer 2099', adet: 1 }]);
});
