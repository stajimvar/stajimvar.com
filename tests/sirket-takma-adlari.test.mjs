import test from 'node:test';
import assert from 'node:assert/strict';
import { aranabilirAdlar, sirketAdiEslesiyor } from '../src/lib/sirket-takma-adlari.mjs';
import { aramaEslesiyorMu } from '../src/lib/kayitli-arama.mjs';
import { sirketEslesmeleri } from '../src/lib/sirket-aramasi.mjs';

/* 6 Aralık 2026: "P&g" araması Procter & Gamble ilanlarını bulmuyordu. */

const ilan = (companyName, title = 'Summer Internship 2027: Sales') => ({
  id: '1', title, companyName, city: 'İstanbul', requiredSkills: [], workType: 'On-site', countryCode: 'TR',
});

test('"&" içeren adın baş harfleri kısaltma sayılıyor', () => {
  const a = aranabilirAdlar('procter & gamble');
  assert.ok(a.includes('p&g'));
  assert.ok(a.includes('pg'));
});

test('ilan araması: P&g, p&g, P & G, PG Procter & Gamble ilanını buluyor', () => {
  for (const q of ['P&g', 'p&g', 'P & G', 'PG', 'procter']) {
    assert.equal(aramaEslesiyorMu(ilan('Procter & Gamble'), { q }), true, q);
  }
});

test('kısaltma başka şirketi yanlış eşleştirmiyor', () => {
  assert.equal(aramaEslesiyorMu(ilan('Pegasus Hava Yolları', 'Stajyer'), { q: 'P&G' }), false);
  assert.equal(sirketAdiEslesiyor('johnson & johnson', 'p&g'), false);
  assert.equal(aramaEslesiyorMu(ilan('Johnson & Johnson', 'Stajyer'), { q: 'j&j' }), true);
});

test('şirket sonuçları: P&G yazınca Procter & Gamble önde', () => {
  const s = sirketEslesmeleri(
    [{ name: 'Procter & Gamble', slug: 'pg' }, { name: 'PGM Yazılım', slug: 'pgm' }, { name: 'Türkiye İş Bankası', slug: 'is-bankasi' }],
    'P&g',
  );
  assert.equal(s[0].slug, 'pg');
  assert.ok(!s.some((x) => x.slug === 'is-bankasi'));
  assert.equal(sirketEslesmeleri([{ name: 'Türkiye İş Bankası', slug: 'is-bankasi' }], 'isbank')[0]?.slug, 'is-bankasi');
});

test('prototip adlı şirket aramayı çökertmiyor', () => {
  for (const ad of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.doesNotThrow(() => aranabilirAdlar(ad), ad);
    assert.equal(aramaEslesiyorMu(ilan(ad, 'Stajyer'), { q: 'p&g' }), false, ad);
  }
});
