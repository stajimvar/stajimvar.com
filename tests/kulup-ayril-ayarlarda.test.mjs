/**
 * KULÜPTEN AYRILMA AYARLARDA (19 Aralık 2026, kullanıcı kararı): kartta ve
 * kulüp sayfasında "Ayrıl" yok; Profil → Ayarlar → Topluluk ve kulüpler'de
 * üç nokta menüsü + onay penceresi. Kurucu Üye rozeti kalıcı ve profilde.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const SAYFA = oku('src/components/sosyal/TopluluklarSayfasi.tsx');
const AYAR = oku('src/components/sosyal/KuluplerimSayfasi.tsx');
const KART = oku('src/components/ProfilBasligi.tsx');
const APP = oku('src/App.tsx');
const ARA = oku('functions/_middleware.ts');

test('kulüp kartı ve sayfasında Ayrıl yok; üyede Üye / Kurucu Üye etiketi', () => {
  assert.doesNotMatch(SAYFA, /'Ayrılıyor…' : 'Ayrıl'/);
  /* Kulüp sayfası (KulupSayfasi.tsx): üyeye düğme yok, uygun üye olmayana Katıl. */
  const DETAY = readFileSync(new URL('../src/components/sosyal/KulupSayfasi.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(DETAY, /'Ayrıl|>\s*Ayrıl|Kulüpten Ayrıl/);
  assert.match(DETAY, /\) : topluluk\.uygunMu \? \(\s*<button[^>]*onClick=\{onKatil\}/);
  assert.match(SAYFA, /\{kurucuMu \? 'Kurucu Üye' : 'Üye'\}/);
});

test('ayarlar: üç nokta menüsü, Kulüpten Ayrıl, onay penceresi; rozet kalıcı', () => {
  assert.match(AYAR, /aria-haspopup="menu"/);
  assert.match(AYAR, /role="menuitem"[\s\S]*?Kulüpten Ayrıl/);
  assert.match(AYAR, /role="alertdialog"/);
  assert.match(AYAR, /await sosyalTopluluktanAyril\(onay\.sektorId\)/);
  assert.match(AYAR, /Kurucu Üye rozetin profilinde kalır\./);
  assert.match(APP, /temizYol === '\/ayarlar\/kulupler'/);
  assert.match(ARA, /'\/ayarlar\/kulupler',/);
  assert.match(KART, /etiket: 'Topluluk ve kulüpler'/);
  assert.match(KART, /Kurucu Üye · \{ad\}/);
});
