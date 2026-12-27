import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ilanSecimiKur, metninBasi, secimKaydiEkle, secimKaydiOku } from '../src/lib/ilan-secimi.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const gorunum = oku('src/components/MatchedInternshipsView.tsx');
const yan = oku('src/components/IlanYanAyrinti.tsx');

test('açılışta ilk ilan, basınca basılan ilan seçili', () => {
  const s = ilanSecimiKur();
  assert.equal(s.oku(), null);
  s.listeyiYaz(['a', 'b', 'c']);
  assert.equal(s.oku(), 'a');
  s.sec('c');
  assert.equal(s.oku(), 'c');
});

test('seçili ilan listeden düşünce yeni ilk ilan; liste geri gelince eskiye sıçramıyor', () => {
  const s = ilanSecimiKur();
  s.listeyiYaz(['a', 'b', 'c']);
  s.sec('c');
  s.listeyiYaz(['c', 'a']);
  assert.equal(s.oku(), 'c', 'sıra değişti, ilan listede: seçim kalıyor');
  s.listeyiYaz(['b', 'a']);
  assert.equal(s.oku(), 'b');
  s.listeyiYaz(['a', 'b', 'c']);
  assert.equal(s.oku(), 'a');
  s.listeyiYaz([]);
  assert.equal(s.oku(), null);
});

test('geri dönüşte istenen ilan listeye sonradan girse de seçiliyor', () => {
  const s = ilanSecimiKur('c');
  s.listeyiYaz(['a', 'b']);
  assert.equal(s.oku(), 'a');
  s.listeyiYaz(['a', 'b', 'c']);
  assert.equal(s.oku(), 'c');
});

test('aboneye yalnız seçim gerçekten değişince haber gidiyor', () => {
  const s = ilanSecimiKur();
  let n = 0;
  const birak = s.abone(() => n++);
  s.listeyiYaz(['a', 'b']);
  s.listeyiYaz(['a', 'b', 'c']);
  s.sec('a');
  assert.equal(n, 1);
  s.sec('b');
  assert.equal(n, 2);
  birak();
  s.sec('a');
  assert.equal(n, 2);
});

test('geçmiş kaydı: öteki alanlar korunuyor, bozuk kayıt yok sayılıyor', () => {
  const d = secimKaydiEkle({ baska: 1 }, 'x', 120);
  assert.equal(d.baska, 1);
  assert.deepEqual(secimKaydiOku(d), { id: 'x', ust: 120 });
  assert.deepEqual(secimKaydiOku(secimKaydiEkle(d, 'y')), { id: 'y', ust: null });
  for (const bozuk of [null, undefined, 'x', {}, { ilanSecimi: { id: 5 } }]) assert.equal(secimKaydiOku(bozuk), null);
});

test('ilan metninin başı: kısa metin aynen, uzunu cümlede ya da kelimede kesiliyor', () => {
  assert.equal(metninBasi(null), '');
  assert.equal(metninBasi(' Kısa metin. '), 'Kısa metin.');
  assert.equal(metninBasi('Birinci cümle burada. İkinci cümle daha uzun sürüyor.', 30), 'Birinci cümle burada.');
  assert.equal(metninBasi('bir iki uc dort bes alti yedi', 12), 'bir iki uc…');
});

test('yan ayrıntı yalnız öğrenci listesinde, liste görünümünde ve 1280 px üstünde', () => {
  assert.match(gorunum, /const yatayKart = !anaGiris && gorunum === 'satir';/);
  assert.match(gorunum, /matchMedia\('\(min-width: 1280px\)'\)/);
  assert.match(gorunum, /const yanAyrinti = yatayKart && cokGenisEkran;/);
});

test('kompakt kart gerçek bağlantı; yan kutuda başvuru yapılmıyor', () => {
  assert.match(yan, /href=\{`\/ilan\/\$\{listingSlug\(ilan\)\}`\}/);
  assert.match(yan, /!e\.metaKey && !e\.ctrlKey && !e\.shiftKey && !e\.altKey/);
  assert.match(yan, /aria-current=/);
  assert.doesNotMatch(yan, /onApply|onQuickApply|disBasvuruBildir|applyUrl/);
});

test('"Sınıflandırılmadı" geniş ekranda yalnız seçiliyken görünüyor', () => {
  assert.match(gorunum, /tur\.id === 'siniflandirilmadi' && !ilanTipleri\.includes\(tur\.id\)/);
  assert.match(gorunum, /if \(dardaKalan\) return <div key=\{tur\.id\} className="lg:hidden">/);
});
