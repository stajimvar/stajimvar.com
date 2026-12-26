import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import {
  takvimBulgulari,
  anaBulgular,
  ucretBulgusu,
  raporDonemi,
  raporHtml,
  raporOzetCumlesi,
  gunFarki,
  tlMetni,
} from '../src/lib/staj-sezonu.mjs';

async function tsYukle(dosya) {
  const r = await build({ entryPoints: [dosya], bundle: true, format: 'esm', write: false, platform: 'node' });
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
}

const { SEZON_2027 } = await tsYukle('src/data/stajSezonu2027.ts');

test('gün farkı iki günü de sayar', () => {
  assert.equal(gunFarki('2026-03-09', '2026-03-25'), 17);
  assert.equal(gunFarki('2026-12-31', '2027-01-01'), 2);
});

test('rapor sayıları dondurulmuş veriye kilitli (cümlelerdeki ekler bunlara göre)', () => {
  const t = takvimBulgulari(SEZON_2027);
  assert.equal(t.toplam, 27);
  assert.equal(t.martSonunaKadar, 16);
  assert.equal(t.nisanSonunaKadar, 22);
  assert.equal(t.pencereBilinen, 15);
  assert.equal(t.ortancaPencere, 32);
  assert.equal(t.dortHaftadanKisa, 4);
  assert.equal(t.enKisaPencere, 17);
  assert.equal(t.kapandi, 3);
  assert.equal(t.acik, 4);
  assert.deepEqual(
    t.ocaktaKapanan.map((o) => o.kapanis),
    ['2027-01-11', '2027-01-15', '2027-01-18'],
  );
});

test('ay dağılımı sezon sırasıyla ve toplamı programa eşit', () => {
  const t = takvimBulgulari(SEZON_2027);
  assert.equal(t.ayDagilimi[0].ay, 'Ekim');
  assert.equal(t.ayDagilimi.reduce((a, x) => a + x.adet, 0), 27);
});

test('staj ücreti alt sınırları net asgari ücretten', () => {
  const u = ucretBulgusu();
  assert.equal(tlMetni(u.buyuk.yeni), '10.956,33 TL');
  assert.equal(tlMetni(u.kucuk.yeni), '5.478,17 TL');
  assert.equal(tlMetni(u.buyuk.eski), '8.422,65 TL');
  assert.equal(u.buyuk.artis, 30.1);
});

test('bulgu cümleleri ve özet', () => {
  const b = anaBulgular(SEZON_2027);
  assert.equal(b.length, 4);
  assert.match(b[0], /27 büyük staj programının 16'sı/);
  assert.match(b[0], /22'ye/);
  assert.match(b[3], /%30,1/);
  assert.match(raporOzetCumlesi(SEZON_2027), /10\.956,33 TL/);
});

test('raporDonemi: 2027 dönemi varsa onu, yoksa öncekini alır', () => {
  const d = raporDonemi({
    slug: 'x', isveren: 'X', program: 'P',
    donem2027: { acilis: '2026-11-01', kapanis: '2026-12-01', kaynak: 'https://a' },
    oncekiDonem: { kapanis: '2025-12-01', kaynak: 'https://b' },
  });
  assert.equal(d.yil2027, true);
  assert.equal(d.kapanis, '2026-12-01');
  assert.equal(raporDonemi({ slug: 'y', isveren: 'Y', program: 'P', oncekiDonem: { kapanis: '2026-03-01', kaynak: 'k' } }).yil2027, false);
  assert.equal(raporDonemi({ slug: 'z', isveren: 'Z', program: 'P' }), null);
});

test('ön render gövdesi bulguları ve kaynakları içeriyor, HTML kaçırılıyor', () => {
  const html = raporHtml(SEZON_2027);
  assert.match(html, /16&#39;sı|16'sı/);
  assert.match(html, /resmigazete\.gov\.tr/);
  assert.match(html, /href="\/staj-takvimi"/);
  assert.doesNotMatch(html, /<script/);
});
