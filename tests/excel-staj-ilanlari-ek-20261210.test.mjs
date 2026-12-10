import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

/*
  EK EXCEL STAJ İLANLARI (10 Aralık 2026, yönetici teslimi:
  staj-ilanlari-ek-aralik-2026.xlsx)

  - Bosch Türkiye: 20 "Smart Start" uzun dönem stajı, mevcut doğrulanmış
    kaynağa (SmartRecruiters JobPosting). Program adı yalnız bu kaynakta
    erken kariyer sayılıyor (erken_kariyer_ifadeleri).
  - Citi ve Novartis Türkiye: yeni doğrulanmış (JSON-LD) kaynaklar, logolu.
  - ASELSAN a Yetenek 3: elle, logolu, resmî sayfaya yönlendiren ilan
    (20270302010000).
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270302010000_aselsan_a_yetenek_3.sql');
const KAYNAKLAR = JSON.parse(oku('automation/sources.json')).sources;
const kaynak = (id) => KAYNAKLAR.find((s) => s.id === id);

function png128(dosya) {
  const yol = new URL(`../public/isveren-logolari/${dosya}`, import.meta.url);
  assert.ok(existsSync(yol), dosya);
  const b = readFileSync(yol);
  assert.equal(b.toString('ascii', 1, 4), 'PNG');
  assert.equal(b.readUInt32BE(16), 128);
  assert.equal(b.readUInt32BE(20), 128);
}

test('logolar depoda ve 128×128 PNG', () => {
  for (const d of ['aselsan.png', 'citi.png']) png128(d);
  assert.match(GOC, /'\/isveren-logolari\/aselsan\.png'/);
});

test('Bosch: 20 Smart Start eklendi, program adı yalnız bu kaynakta', () => {
  const bosch = kaynak('bosch-tr-microdata');
  assert.equal(bosch.type, 'official_jsonld');
  assert.equal(bosch.urls.length, 26);
  assert.equal(new Set(bosch.urls).size, 26);
  assert.deepEqual(bosch.erken_kariyer_ifadeleri, ['Smart Start']);
  const kullanan = KAYNAKLAR.filter((k) => k.erken_kariyer_ifadeleri).map((k) => k.id);
  assert.deepEqual(kullanan, ['bosch-tr-microdata']);
});

test('Citi ve Novartis: doğrulanmış hat, logolu, Türkiye', () => {
  for (const id of ['citi-tr-official-jsonld', 'novartis-tr-official-jsonld']) {
    const k = kaynak(id);
    assert.equal(k.type, 'official_jsonld');
    assert.equal(k.country, 'TR');
    assert.ok(!k.aciklik_dogrulanmadi, 'JSON-LD açıklığı kanıtlıyor');
    assert.ok(k.logo_url && k.website, `${id} logolu ve siteli`);
    assert.equal(k.urls.length, 1);
  }
  /* Novartis mevcut şirket kaydına alan adıyla bağlanıyor. */
  assert.equal(kaynak('novartis-tr-official-jsonld').website, 'https://www.novartis.com.tr');
});

test('ASELSAN: dış başvuru şirketin sistemine, son tarih sayfadan, tekrar eklemiyor', () => {
  assert.match(GOC, /date '2026-12-21', 'published', 'manual', 'external',\s*\n\s*'https:\/\/login\.aselsan\.com\.tr\/Login\.aspx\?app=YETENEKBASVURU'/);
  assert.match(GOC, /son_tarih_kaynagi/);
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'aselsan'\)/);
  assert.match(GOC, /and not exists \(\s*select 1 from public\.listings l/);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /32065e10|c45398eb|b06a206a|1db9b3ef/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
  /* ASELSAN otomatik kaynak hattına eklenmedi. */
  assert.ok(!KAYNAKLAR.some((k) => /aselsan/i.test(`${k.name} ${k.company_name ?? ''}`)));
});
