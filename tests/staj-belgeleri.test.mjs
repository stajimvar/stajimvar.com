import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { belgelerHtml, belgeMetni, docxYolu, kararliJson, tabloSatirlari } from '../src/lib/staj-belgeleri.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const { belgeler } = JSON.parse(oku('src/data/staj-belgeleri.json'));
const ozetler = JSON.parse(oku('public/staj-belgeleri/ozet.json'));

test('her şablonun Word dosyası var ve JSON ile güncel (betik çalıştırılmış)', () => {
  for (const b of belgeler) {
    assert.ok(existsSync(new URL(`../public${docxYolu(b.slug)}`, import.meta.url)), b.slug);
    const parca = { baslik: b.baslik, metin: b.metin ?? null, tablo: b.tablo ?? null };
    const ozet = createHash('sha256').update(kararliJson(parca)).digest('hex').slice(0, 16);
    assert.equal(ozetler[b.slug], ozet, `${b.slug}: JSON değişmiş, python3 scripts/staj-belgeleri-docx.py çalıştır`);
  }
});

test('kararlı JSON Python json.dumps(sort_keys=True) biçiminde', () => {
  assert.equal(kararliJson({ b: [1, 'ş'], a: null }), '{"a": null, "b": [1, "ş"]}');
});

test('şablon alanları eksiksiz, rehber bağlantıları site içi', () => {
  const sluglar = new Set();
  for (const b of belgeler) {
    assert.match(b.slug, /^[a-z0-9-]+$/);
    assert.ok(!sluglar.has(b.slug));
    sluglar.add(b.slug);
    assert.ok(b.baslik && b.kim && b.ne, b.slug);
    assert.ok(b.metin?.length || b.tablo, b.slug);
    if (b.rehber) assert.match(b.rehber.yol, /^\/rehber\/[a-z0-9-]+$/);
  }
});

test('tablo satırları sütun sayısına tamamlanıyor', () => {
  assert.deepEqual(tabloSatirlari({ sutunlar: ['a', 'b'], satirlar: [['x']] }), [['x', '']]);
  assert.equal(tabloSatirlari({ sutunlar: ['a'], bosSatir: 3 }).length, 3);
});

test('ön render gövdesi her şablonu, indirme bağlantısını ve uyarıyı içeriyor', () => {
  const html = belgelerHtml(belgeler);
  for (const b of belgeler) {
    assert.ok(html.includes(`id="${b.slug}"`), b.slug);
    assert.ok(html.includes(`href="${docxYolu(b.slug)}"`), b.slug);
  }
  assert.match(html, /Okulunun kendi formu/);
  assert.ok(html.includes('[Ad Soyad]'));
  assert.equal(belgeMetni({ metin: ['a', 'b'] }), 'a\nb');
});

test('sayfa rotada ve ön renderda', () => {
  assert.match(oku('src/App.tsx'), /temizYol === '\/staj-belgeleri'/);
  assert.match(oku('scripts/onrender.mjs'), /\[BELGELER_YOLU\]: belgelerHtml\(STAJ_BELGELERI\)/);
});
