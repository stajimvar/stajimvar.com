import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sirketEslesmeleri } from '../src/lib/sirket-aramasi.mjs';

/* ARAMADA ŞİRKET PROFİLLERİ (30 Kasım 2026): ilanı olmayan şirket de aranınca bulunuyor. */
const S = [
  { name: 'STEMXR Yazılım ve Bilişim', slug: 'stemxr' },
  { name: 'Türk Telekom', slug: 'tt' },
  { name: 'Telekom İletişim', slug: 'ti' },
  { name: 'Slugsuz', slug: null },
];

test('Türkçe harf farkı yok; ada göre eşleşiyor; kısa arama boş', () => {
  assert.deepEqual(sirketEslesmeleri(S, 'STEMXR Yazılım ve Bilişim').map((x) => x.slug), ['stemxr']);
  assert.deepEqual(sirketEslesmeleri(S, 'stemxr yazilim').map((x) => x.slug), ['stemxr']);
  assert.deepEqual(sirketEslesmeleri(S, 's'), []);
  assert.deepEqual(sirketEslesmeleri(S, 'slugsuz'), []);
});

test('adı aramayla başlayan önce', () => {
  assert.deepEqual(sirketEslesmeleri(S, 'telekom').map((x) => x.slug), ['ti', 'tt']);
});

test('liste aramada şirket bloğunu çiziyor, ilan yokken de', () => {
  const v = readFileSync(new URL('../src/components/MatchedInternshipsView.tsx', import.meta.url), 'utf8');
  const blok = v.indexOf('<SirketSonuclari arama={searchQuery}');
  assert.ok(blok > 0 && blok < v.indexOf('{filteredListings.length === 0 ? ('));
});
