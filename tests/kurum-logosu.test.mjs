import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KURUM_LOGO_YOLLARI, kurumLogosu } from '../src/lib/kurum-logosu.mjs';

test('her logo yolunun dosyası var', () => {
  assert.equal(KURUM_LOGO_YOLLARI.length, 63);
  for (const yol of KURUM_LOGO_YOLLARI) {
    assert.ok(existsSync(new URL(`../public${yol}`, import.meta.url)), `${yol} yok`);
  }
});

test('tam ad eşleşiyor: boşluk ve Türkçe harf büyüklüğü fark etmiyor', () => {
  assert.equal(kurumLogosu('Türkiye Cumhuriyet Merkez Bankası'), '/kurum-logolari/tcmb.png');
  assert.equal(kurumLogosu('  TÜRK  EĞİTİM VAKFI '), '/kurum-logolari/tev.png');
  assert.equal(kurumLogosu("L'Oréal Türkiye"), '/isveren-logolari/loreal.png');
  assert.equal(kurumLogosu("Türkiye Gençlik STK'ları Platformu (TGSP)"), '/kurum-logolari/tgsp.png');
  assert.equal(kurumLogosu('Technion – Israel Institute of Technology (Technion International)'), '/kurum-logolari/technion.png');
  assert.equal(kurumLogosu('Garanti BBVA'), '/isveren-logolari/garanti-bbva.png');
});

test('bilinmeyen, kısmi ve boş ad undefined', () => {
  for (const ad of ['Bilinmeyen Vakıf', 'İTÜ', 'Turkcell Akademi', '', null, undefined]) {
    assert.equal(kurumLogosu(ad), undefined);
  }
});

test('kayıttaki logo adresi öncelikli', () => {
  const kaynak = readFileSync(new URL('../src/lib/opportunities.ts', import.meta.url), 'utf8');
  assert.match(kaynak, /organizationLogoUrl: row\.organization_logo_url \|\| kurumLogosu\(row\.organization_name\)/);
});
