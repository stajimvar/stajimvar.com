import test from 'node:test';
import assert from 'node:assert/strict';

import { aramaEslesiyorMu } from '../src/lib/kayitli-arama.mjs';

/*
  KELİME KELİME ARAMA (10 Aralık 2026, canlı arama testi)

  Canlıda 149 yeni ilanla 1219 arama denendi: "şirket + pozisyon"
  (Baykar yapay zeka) 149'unda da, noktalama farkı (UI UX ↔ UI/UX)
  58'inde, kısaltma ve dolgu kelimeleri (THY, aselsan staj) 13'ünde
  ilanı bulmuyordu. Düzeltmeden sonra 1219/1219.
*/

const ilan = (title, companyName, extra = {}) => ({
  id: title, title, companyName, city: 'İstanbul', requiredSkills: [], workType: 'On-site',
  countryCode: 'TR', departments: [], description: '', status: 'published', postedAt: null, ...extra,
});
const bulur = (i, q) => aramaEslesiyorMu(i, { q });

const BAYKAR_UI = ilan('2027 Yaz Dönemi Staj — UI/UX Tasarım', 'Baykar');
const BAYKAR_MOTOR = ilan('2027 Yaz Dönemi Staj — Motor Teknolojileri - Proje', 'Baykar');
const THY = ilan('Staj Programı 2026', 'Türk Hava Yolları');
const ASELSAN = ilan('a Yetenek 3 Programı', 'ASELSAN', { city: 'Ankara' });
const PG = ilan('Summer Internship 2027: Sales', 'Procter & Gamble');
const AYM = ilan('Hukuk Fakültesi Öğrencileri Kış Stajı 2027', 'Anayasa Mahkemesi', { city: 'Ankara' });

test('eski eşleşmeler aynen: tam başlık, küçük harf, Türkçe karaktersiz, şirket, kısaltma', () => {
  assert.ok(bulur(BAYKAR_UI, '2027 Yaz Dönemi Staj — UI/UX Tasarım'));
  assert.ok(bulur(BAYKAR_UI, 'ui/ux tasarim'));
  assert.ok(bulur(BAYKAR_UI, 'baykar'));
  assert.ok(bulur(PG, 'P&G'));
  assert.ok(bulur(PG, 'p & g'));
});

test('şirket + pozisyon birlikte ve sıra fark etmeden bulunuyor', () => {
  assert.ok(bulur(BAYKAR_UI, 'Baykar UI'));
  assert.ok(bulur(BAYKAR_UI, 'tasarım baykar'));
  assert.ok(bulur(ASELSAN, 'ankara aselsan'));
  assert.ok(!bulur(BAYKAR_UI, 'baykar pazarlama'), 'her kelime geçmeli');
});

test('noktalama ve bitişik yazım farkı önemsiz', () => {
  assert.ok(bulur(BAYKAR_UI, 'UI UX Tasarım'));
  assert.ok(bulur(BAYKAR_UI, 'uiux'));
  assert.ok(bulur(BAYKAR_MOTOR, 'Motor Teknolojileri Proje'));
  assert.ok(bulur(ASELSAN, 'ayetenek'));
});

test('dolgu kelimeleri (staj, intern) yanında başka kelime varsa şart değil', () => {
  assert.ok(bulur(ASELSAN, 'aselsan staj'));
  assert.ok(bulur(AYM, 'hukuk stajı'));
  assert.ok(bulur(THY, 'THY staj'));
  /* Yalnız dolgu: eski kural, tam metin. */
  assert.ok(bulur(THY, 'staj'));
  assert.ok(!bulur(ASELSAN, 'staj'));
});

test('takma adlar: THY, Turkish Airlines, Peak Games, AYM', () => {
  assert.ok(bulur(THY, 'thy'));
  assert.ok(bulur(THY, 'Turkish Airlines'));
  assert.ok(bulur(ilan('Product Intern', 'Peak'), 'peak games'));
  assert.ok(bulur(AYM, 'AYM'));
});

test('tek harfli parçalar her ilanı getirmiyor ("p&g" yalnız P&G)', () => {
  assert.ok(!bulur(BAYKAR_UI, 'p&g'));
  assert.ok(!bulur(THY, 'p & g'));
  assert.ok(!bulur(ASELSAN, 'x y'));
});
