import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { bildirimPlani, haritaOku, kapanisTuru, sayfaPlani, EN_AZ_SAYFA } from '../scripts/arama-motoru-bildirimi.mjs';

/* ARAMA MOTORU BİLDİRİMİ (28 Kasım 2026) */
const KOK = path.resolve(import.meta.dirname, '..');

test('plan: yeni açık ilan bildirilir, bildirilmiş açık tekrar gitmez, kümeden çıkan kapanış olur', () => {
  const acik = new Set(['https://stajimvar.com/ilan/a', 'https://stajimvar.com/ilan/b']);
  const kayitlar = [
    { url: 'https://stajimvar.com/ilan/a', durum: 'acik', google_at: '2026-11-28T00:00:00Z' },
    { url: 'https://stajimvar.com/ilan/c', durum: 'acik', google_at: '2026-11-20T00:00:00Z' },
    { url: 'https://stajimvar.com/ilan/d', durum: 'kapali', google_at: '2026-11-20T00:00:00Z' },
  ];
  const { acilan, kapanan } = bildirimPlani(acik, kayitlar);
  assert.deepEqual(acilan, ['https://stajimvar.com/ilan/b']);
  assert.deepEqual(kapanan, ['https://stajimvar.com/ilan/c']);
});

test('Google gitmemiş açık kayıt yeniden denenir', () => {
  const acik = new Set(['https://stajimvar.com/ilan/a']);
  const { acilan } = bildirimPlani(acik, [{ url: 'https://stajimvar.com/ilan/a', durum: 'acik', google_at: null }]);
  assert.deepEqual(acilan, ['https://stajimvar.com/ilan/a']);
});

test('IndexNow anahtar dosyası yayında; Google anahtarı yalnız adım ortamında; boş harita toplu kapanışı durduruyor', () => {
  const betik = readFileSync(path.join(KOK, 'scripts/arama-motoru-bildirimi.mjs'), 'utf8');
  const anahtar = betik.match(/INDEXNOW_ANAHTARI = '([0-9a-f]{32})'/)[1];
  const dosya = path.join(KOK, 'public', `${anahtar}.txt`);
  assert.ok(existsSync(dosya));
  assert.equal(readFileSync(dosya, 'utf8').trim(), anahtar);
  assert.match(betik, /if \(acik\.size === 0\) throw/);
  const is = readFileSync(path.join(KOK, '.github/workflows/arama-motoru-bildirimi.yml'), 'utf8');
  assert.match(is, /- name: Arama motorlarına ilan bildirimi\n        env:\n          GOOGLE_INDEXING_SA_JSON: \$\{\{ secrets\.GOOGLE_INDEXING_SA_JSON \}\}/);
  assert.doesNotMatch(is.split('- name: Arama motorlarına ilan bildirimi')[0], /GOOGLE_INDEXING_SA_JSON/);
  const gunluk = readFileSync(path.join(KOK, '.github/workflows/ilan-baglanti-kontrolu.yml'), 'utf8');
  assert.doesNotMatch(gunluk, /GOOGLE_INDEXING_SA_JSON|run: node scripts\/arama-motoru-bildirimi/);
});

/* 17 Aralık 2026: güncellenen ilan, kapanan ilanda URL_DELETED, günde birkaç koşu */
test('harita okunur: adres ve lastmod günü', () => {
  const xml = `<urlset><url><loc>https://stajimvar.com/ilan/a</loc><lastmod>2026-12-17</lastmod></url>
  <url><loc>https://stajimvar.com/ilan/b</loc></url></urlset>`;
  const h = haritaOku(xml);
  assert.equal(h.size, 2);
  assert.equal(h.get('https://stajimvar.com/ilan/a'), '2026-12-17');
  assert.equal(h.get('https://stajimvar.com/ilan/b'), null);
});

test('içeriği bildirimden sonra değişen açık ilan yeniden bildirilir', () => {
  const acik = new Map([
    ['https://stajimvar.com/ilan/a', '2026-12-17'], // eski kayıt, Google'a 16'sında gitti → güncellendi
    ['https://stajimvar.com/ilan/b', '2026-12-16'], // aynı gün → değişmedi
    ['https://stajimvar.com/ilan/c', '2026-12-17'], // bildirilen_lastmod 17 → değişmedi
    ['https://stajimvar.com/ilan/d', '2026-12-18'], // bildirilen_lastmod 17 → güncellendi
    ['https://stajimvar.com/ilan/e', null], // lastmod yok → yeniden gönderilmez
    ['https://stajimvar.com/ilan/f', '2026-12-17'], // hiç bildirilmemiş → açılan, güncellenen değil
  ]);
  const kayitlar = [
    { url: 'https://stajimvar.com/ilan/a', durum: 'acik', google_at: '2026-12-16T15:59:03Z', bildirilen_lastmod: null },
    { url: 'https://stajimvar.com/ilan/b', durum: 'acik', google_at: '2026-12-16T15:59:03Z', bildirilen_lastmod: null },
    { url: 'https://stajimvar.com/ilan/c', durum: 'acik', google_at: '2026-12-17T09:00:00Z', bildirilen_lastmod: '2026-12-17' },
    { url: 'https://stajimvar.com/ilan/d', durum: 'acik', google_at: '2026-12-17T09:00:00Z', bildirilen_lastmod: '2026-12-17' },
    { url: 'https://stajimvar.com/ilan/e', durum: 'acik', google_at: '2026-12-01T00:00:00Z', bildirilen_lastmod: null },
  ];
  const { acilan, guncellenen, kapanan } = bildirimPlani(acik, kayitlar);
  assert.deepEqual(acilan, ['https://stajimvar.com/ilan/f']);
  assert.deepEqual(guncellenen, ['https://stajimvar.com/ilan/a', 'https://stajimvar.com/ilan/d']);
  assert.deepEqual(kapanan, []);
});

test('yeniden açılan (önce kapalı bildirilmiş) ilan açılan sayılır, güncellenen değil', () => {
  const acik = new Map([['https://stajimvar.com/ilan/a', '2026-12-17']]);
  const { acilan, guncellenen } = bildirimPlani(acik, [
    { url: 'https://stajimvar.com/ilan/a', durum: 'kapali', google_at: '2026-12-10T00:00:00Z', bildirilen_lastmod: null },
  ]);
  assert.deepEqual(acilan, ['https://stajimvar.com/ilan/a']);
  assert.deepEqual(guncellenen, []);
});

test('kapanış türü: 404/410 kaldırma, açılan sayfa güncelleme', () => {
  assert.equal(kapanisTuru(410), 'URL_DELETED');
  assert.equal(kapanisTuru(404), 'URL_DELETED');
  assert.equal(kapanisTuru(200), 'URL_UPDATED');
  assert.equal(kapanisTuru(null), 'URL_UPDATED');
});

test('kapanış türü: başka sayfaya 301 kaldırma, aynı ilanın yeni adresine 301 güncelleme', () => {
  const eski = 'https://stajimvar.com/ilan/pazarlama-stajyeri-b96176ca';
  /* Kapanan ilan ilgili sayfaya yönleniyor (#682): ilan artık yok. */
  assert.equal(kapanisTuru(301, '/istanbul-staj-ilanlari', eski), 'URL_DELETED');
  assert.equal(kapanisTuru(301, 'https://stajimvar.com/sirket/lalamove', eski), 'URL_DELETED');
  assert.equal(kapanisTuru(301, '/ilan/baska-ilan-12345678', eski), 'URL_DELETED');
  assert.equal(kapanisTuru(301, null, eski), 'URL_DELETED');
  /* Başlık değişti, ilan açık: aynı kimlik önekiyle yeni adres. */
  assert.equal(kapanisTuru(301, '/ilan/pazarlama-stajyeri-istanbul-b96176ca', eski), 'URL_UPDATED');
  assert.equal(kapanisTuru(308, 'https://stajimvar.com/ilan/yeni-baslik-b96176ca', eski), 'URL_UPDATED');
});

test('iş akışı günde birkaç kez çalışıyor; kota son 24 saate göre', () => {
  const is = readFileSync(path.join(KOK, '.github/workflows/arama-motoru-bildirimi.yml'), 'utf8');
  assert.match(is, /cron: "25 \*\/3 \* \* \*"/);
  const betik = readFileSync(path.join(KOK, 'scripts/arama-motoru-bildirimi.mjs'), 'utf8');
  assert.match(betik, /GUNLUK_SINIR - son24/);
});

/* İLAN DIŞI SAYFALAR YALNIZ INDEXNOW'A (27 Aralık 2026) */
const S = 'https://stajimvar.com';

test('sayfa planı: yeni, güncellenen ve haritadan çıkan sayfa; ilan adresi karışmıyor', () => {
  const harita = new Map([
    [`${S}/rehber/a`, '2026-12-20'],
    [`${S}/rehber/b`, '2026-12-27'],
    [`${S}/bolum/c`, '2026-12-01'],
    [`${S}/universite-staj/d`, null],
    [`${S}/ilan/x`, '2026-12-27'],
  ]);
  const kayitlar = [
    { url: `${S}/rehber/b`, durum: 'acik', google_at: null, indexnow_at: '2026-12-21T00:00:00Z', bildirilen_lastmod: '2026-12-20' },
    { url: `${S}/bolum/c`, durum: 'acik', google_at: null, indexnow_at: '2026-12-21T00:00:00Z', bildirilen_lastmod: '2026-12-01' },
    { url: `${S}/firsatlar/eski`, durum: 'acik', google_at: null, indexnow_at: '2026-12-21T00:00:00Z', bildirilen_lastmod: null },
    { url: `${S}/firsatlar/zaten-kapali`, durum: 'kapali', google_at: null, indexnow_at: '2026-12-21T00:00:00Z', bildirilen_lastmod: null },
    { url: `${S}/ilan/kapanan`, durum: 'acik', google_at: '2026-12-21T00:00:00Z', indexnow_at: '2026-12-21T00:00:00Z' },
  ];
  const { yeni, guncellenen, kaldirilan } = sayfaPlani(harita, kayitlar);
  assert.deepEqual(yeni, [`${S}/rehber/a`, `${S}/universite-staj/d`]);
  assert.deepEqual(guncellenen, [`${S}/rehber/b`]);
  assert.deepEqual(kaldirilan, [`${S}/firsatlar/eski`]);
});

test('sayfa planı: IndexNow gitmemiş kayıt yeniden denenir', () => {
  const { yeni } = sayfaPlani(new Map([[`${S}/rehber/a`, null]]), [{ url: `${S}/rehber/a`, durum: 'acik', indexnow_at: null }]);
  assert.deepEqual(yeni, [`${S}/rehber/a`]);
});

test("sayfa kayıtları Google'a gitmiyor ve ilan planına kapanan ilan diye girmiyor", () => {
  const betik = readFileSync(path.join(KOK, 'scripts/arama-motoru-bildirimi.mjs'), 'utf8');
  const sayfaBolumu = betik.slice(betik.indexOf('async function sayfalariBildir'), betik.indexOf('async function main'));
  assert.doesNotMatch(sayfaBolumu, /googleBildir/);
  assert.match(sayfaBolumu, /google_at: null/);
  assert.match(betik, /const kayitlar = tumKayitlar\.filter\(\(k\) => ilanAdresiMi\(k\.url\)\)/);
  assert.ok(EN_AZ_SAYFA >= 50, 'kısa harita toplu kaldırma göndermesin');
  /* Örnek: sayfa kaydı ilan planında kapanış üretmiyor. */
  const ilanKayitlari = [{ url: `${S}/rehber/a`, durum: 'acik', google_at: null }].filter((k) => k.url.startsWith(`${S}/ilan/`));
  assert.deepEqual(bildirimPlani(new Set([`${S}/ilan/x`]), ilanKayitlari).kapanan, []);
});
