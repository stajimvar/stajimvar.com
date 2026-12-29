import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  oneCikaniBasaAl,
  vitrinHataCumlesi,
} from '../src/lib/profil-vitrini.mjs';
import { disaridanGorunenler } from '../src/lib/disaridan-gorunum.mjs';

/* Profilde öne çıkan paylaşım (28 Aralık 2026). */

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const kod = (p) => oku(p).replace(/\/\*[\s\S]*?\*\//g, ' ');
const goc = oku('supabase/migrations/20270408010000_profil_yetenek_ve_one_cikan.sql');
const sorgu = kod('src/lib/queries/sosyal.ts');
const sayfa = kod('src/components/sosyal/SosyalProfilSayfasi.tsx');
const ids = (l) => l.map((x) => x.id);

test('öne çıkan başa geliyor, iki kez çıkmıyor, sayı değişmiyor', () => {
  const l = [{ id: '1' }, { id: '2' }, { id: '3' }];
  const s = oneCikaniBasaAl(l, '3');
  assert.deepEqual(ids(s.liste), ['3', '1', '2']);
  assert.equal(s.oneCikanId, '3');
  assert.deepEqual(ids(l), ['1', '2', '3']);
});

test('görünmeyen ya da arşivlenmiş öne çıkan iz bırakmıyor', () => {
  const l = [{ id: '1', kitle: 'baglantilarim' }, { id: '2', kitle: 'alan-toplulugum' }];
  assert.deepEqual(oneCikaniBasaAl(l, 'yok'), { liste: l, oneCikanId: null });
  assert.equal(oneCikaniBasaAl([{ id: '1', arsivAni: '2026-12-01' }], '1').oneCikanId, null);
  /* "Başkası gibi gör": yalnız bağlantılara açık olan öne çıkan görünmüyor. */
  assert.equal(oneCikaniBasaAl(disaridanGorunenler(l, 'alan'), '1').oneCikanId, null);
  assert.equal(oneCikaniBasaAl(disaridanGorunenler(l, 'alan'), '2').oneCikanId, '2');
});

test('göçteki öne çıkarma hatasının cümlesi var; yetenek kodları arayüzden kalktı', () => {
  const kodlar = [...goc.matchAll(/raise exception '(one-cikan[^']+)'/g)].map((m) => m[1]);
  assert.equal(kodlar.length, 1);
  for (const k of kodlar) assert.notEqual(vitrinHataCumlesi(k, 'yedek'), 'yedek', k);
  assert.equal(vitrinHataCumlesi('network', 'yedek'), 'yedek');
});

test('vitrin okunamazsa profil düşmüyor; kimlik okuma kuralından geçen gömmeden geliyor', () => {
  const kolonlar = sorgu.match(/const PROFIL_KOLONLARI =\s*'([^']+)'/)[1];
  assert.doesNotMatch(kolonlar, /gorunen_yetenekler|one_cikan/);
  const govde = sorgu.slice(sorgu.indexOf('async function profilVitriniGetir'), sorgu.indexOf('async function vitrinGuncelle'));
  assert.match(govde, /one_cikan:posts!one_cikan_post_id \( id \)/);
  assert.match(govde, /if \(error \|\| !data\) return null;/);
  assert.match(govde, /catch \{\s*return null;/);
});

test('ziyaretçi dallarında öne çıkarma yok; reddedilen seçim geri alınıyor', () => {
  for (const f of ['SosyalProfilGorunumu', 'DisaridanProfil', 'ZiyaretciYanSutun']) {
    assert.doesNotMatch(kod(`src/components/sosyal/${f}.tsx`), /onOneCikar|oneCikarma|SahipYetenekleri/, f);
  }
  assert.match(sayfa, /if \(!sahibiMi \|\| !gosterilenVitrin\) return;/);
  assert.match(sayfa, /setVitrin\(\(v\) => \(v \? \{ \.\.\.v, oneCikanId: eski \} : v\)\);\s*throw sorun;/);
});
