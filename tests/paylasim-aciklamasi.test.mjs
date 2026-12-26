import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/*
  PAYLAŞIM AÇIKLAMASI (kullanıcı kararı, 26 Eylül 2026)

  Ağım akışında açıklama görselin altında (etkileşimlerden sonra, @ad
  ile); uzun metin kısa önizlemeyle başlıyor ve "daha fazla" ile
  açılıyor. Profil akışı (PaylasimGovdesi 'akis') da aynı bileşeni
  kullanıyor; diyalogda metin hep tam.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const yorumsuz = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const KART = yorumsuz(oku('src/components/sosyal/AkisKarti.tsx'));
const GOVDE = yorumsuz(oku('src/components/sosyal/PaylasimGovdesi.tsx'));
const ACIKLAMA = oku('src/components/sosyal/PaylasimAciklamasi.tsx');

test('akış kartında metin görselin ÜSTÜNDE, tek yerde (20 Aralık 2026 tasarımı)', () => {
  const gorsel = KART.indexOf('{paylasim.gorseller.map((g) => {');
  const aciklama = KART.indexOf('<PaylasimAciklamasi');
  assert.ok(aciklama > 0 && gorsel > aciklama, `${aciklama} < ${gorsel}`);
  assert.equal((KART.match(/<PaylasimAciklamasi/g) ?? []).length, 1);
  /* Beğeni sayısı kalbin yanında; ayrı "N beğeni" satırı yok. */
  assert.doesNotMatch(KART, /beğeni<\/p>/);
  assert.match(KART, /\{\(begeni\?\.adet \?\? 0\) > 0 && <span className="text-sm font-bold">\{begeni!\.adet\}<\/span>\}/);
});

test('profil akışında kısaltılıyor, diyalogda tam', () => {
  assert.match(GOVDE, /<PaylasimAciklamasi\s+metin=\{paylasim\.aciklama\}\s+kisaltilsin=\{!diyalog\}/);
});

test('"daha fazla" / "daha az" düğmesi, aria-expanded ve 95 harf eşiği', () => {
  assert.match(ACIKLAMA, /const ONIZLEME_UZUNLUGU = 95;/);
  assert.match(ACIKLAMA, /Array\.from\(tekSatir\)/);
  assert.match(ACIKLAMA, /aria-expanded=\{acik\}/);
  assert.match(ACIKLAMA, /\{acik \? 'daha az' : 'daha fazla'\}/);
  /* Açıkken de metinle düğme arasında boşluk var. */
  assert.match(ACIKLAMA, /\{acik \? ' ' : '… '\}/);
});
