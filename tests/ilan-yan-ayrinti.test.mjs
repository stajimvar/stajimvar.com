import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sonGunMetni } from '../src/lib/ilan-kart-etiketleri.mjs';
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
  assert.match(oku('src/lib/ekran-genisligi.ts'), /const SORGU = '\(min-width: 1280px\)';/);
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

test('şehir, konu ve bölüm sayfaları aynı kartı, kutuyu ve seçimi kullanıyor; dar ekranda eski kartlar', () => {
  const ortak = oku('src/components/YanAyrintiliIlanlar.tsx');
  assert.match(ortak, /import \{ IlanYanAyrinti, KompaktIlanKarti \} from '\.\/IlanYanAyrinti';/);
  for (const kod of [ortak, gorunum]) assert.match(kod, /useIlanSecimi\(/);
  assert.match(oku('src/components/SehirIlanlari.tsx'), /cokGenis && bu\.length > 0 \? \([\s\S]+<SadeIlanKarti /);
  assert.match(oku('src/components/YazStajiIlanlari.tsx'), /\) : cokGenis \? \([\s\S]+<YanAyrintiliIlanlar/);
  const bolum = oku('src/components/BolumIlanlari.tsx');
  assert.match(bolum, /durum\.ilanlar\.length === 0 \? \([\s\S]+\) : Liste \? \([\s\S]+<SadeIlanKarti /);
  /* Ön render bu dosyayı Node'da çalıştırıyor: Supabase getiren parça yalnız efektte. */
  assert.match(bolum, /import type \{ KaydedilenYanAyrintiliIlanlar \} from '\.\/YanAyrintiliIlanlar';/);
});

test('kutu listeden uzun olmuyor: az ilanlı sayfada altında ekran boyu boşluk kalmıyor', () => {
  assert.match(oku('src/components/YanAyrintiliIlanlar.tsx'), /min-h-\[32rem\] min-w-0 \[contain:size\]/);
  assert.match(yan, /h-\[calc\(100vh-104px\)\] max-h-full/);
});

test('doğrulama işareti yalnız companies.verified; ana sayfadakiyle aynı; ad kısalır, işaret kalır', () => {
  const isaret = /aria-label="Onaylı şirket" title="Onaylı şirket" className="shrink-0">\s*<BadgeCheck className="h-4 w-4 fill-blue-600 text-white" aria-hidden \/>/;
  assert.match(yan, isaret);
  assert.match(oku('src/components/anasayfa/AnaSayfaVitrini.tsx'), isaret);
  assert.match(yan, /<span className="truncate">\{ad\}<\/span>/);
  assert.equal(yan.match(/<SirketAdi /g).length, 2, 'kart ve sağ kutu');
  const sorgu = oku('src/lib/queries/anasayfa.ts');
  const blok = sorgu.slice(sorgu.indexOf('export async function fetchOnayliIlanlar'));
  assert.match(blok, /\.eq\('companies\.verified', true\)/);
  assert.match(blok, /if \(error \|\| !data\) return new Set\(\);/);
  /* Kart kendisi istek atmıyor; sorgu liste düzeyinde. */
  assert.doesNotMatch(yan, /fetchOnayli/);
  assert.match(oku('src/components/YanAyrintiliIlanlar.tsx'), /onay\(i\) === true/);
});

test('son başvuru kutusu: yıl yalnız içinde bulunulan yıldan farklıysa yazılıyor', () => {
  assert.equal(sonGunMetni('2027-12-21', '2026-12-27'), '21 Aralık 2027');
  assert.equal(sonGunMetni('2027-01-04', '2026-12-27'), '4 Ocak 2027');
  assert.equal(sonGunMetni('2026-12-30', '2026-12-27'), '30 Aralık');
  assert.equal(sonGunMetni('', '2026-12-27'), null);
  /* Gün sayısı yılın yerine geçmiyor, yanına ekleniyor; uzun metin alt satıra iniyor. */
  assert.match(yan, /\[sonGunMetni\(ilan\.applicationDeadline, bugun\), uyari \?\? son\?\.kalanMetni\]/);
  assert.match(yan, /<dd className=\{`mt-1 break-words /);
});
