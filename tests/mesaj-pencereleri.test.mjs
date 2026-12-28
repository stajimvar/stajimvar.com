import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pencereAc, pencereGizliMi, pencereGuncelle, pencereKapat, sohbetAdi } from '../src/lib/mesaj-pencereleri.mjs';
import { sohbetAra } from '../src/lib/mesaj-ekrani.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const adlar = (l) => l.map((p) => p.kullaniciAdi);

test('adres → kullanıcı adı: yalnız sohbet adresi', () => {
  assert.equal(sohbetAdi('/mesajlar/Ayse.K'), 'ayse.k');
  assert.equal(sohbetAdi('/mesajlar/ayse?x=1'), 'ayse');
  for (const y of ['/mesajlar', '/mesajlar/', '/mesajlar?kutu=istekler', '/profil/ayse', '/mesajlar/%E0%A4%A']) {
    assert.equal(sohbetAdi(y), null, y);
  }
});

test('/mesajlar ve şifre yenilemede pencere yok', () => {
  for (const y of ['/mesajlar', '/mesajlar/ayse', '/sifre-yenile']) assert.equal(pencereGizliMi(y), true, y);
  for (const y of ['/', '/agim', '/sirket/adaylar', '/mesajlarim']) assert.equal(pencereGizliMi(y), false, y);
});

test('en çok iki pencere; aynı kişi ikinci pencere açmıyor, küçükse büyüyor', () => {
  let l = pencereAc(pencereAc([], 'a', 2), 'b', 2);
  assert.deepEqual(adlar(l), ['a', 'b']);
  l = pencereGuncelle(l, 'a', { kucuk: true });
  l = pencereAc(l, 'a', 2);
  assert.deepEqual(adlar(l), ['a', 'b']);
  assert.equal(l[0].kucuk, false);
  assert.deepEqual(adlar(pencereAc(l, 'c', 2)), ['b', 'c']);
  assert.deepEqual(adlar(pencereAc(l, 'c', 1)), ['c']);
  assert.deepEqual(adlar(pencereKapat(l, 'a')), ['b']);
});

test('isimle arama Türkçe harfleri katlıyor', () => {
  const l = [{ karsiGorunenAd: 'Işık Öz', karsiKullaniciAdi: 'isikoz' }, { karsiGorunenAd: null, karsiKullaniciAdi: 'mert' }];
  assert.equal(sohbetAra(l, ' ').length, 2);
  assert.deepEqual(sohbetAra(l, 'IŞIK'), [l[0]]);
  assert.deepEqual(sohbetAra(l, 'oz'), [l[0]]);
  assert.deepEqual(sohbetAra(l, 'mer'), [l[1]]);
});

test('panel ve pencere kodu tembel; katman App kabuğunun kardeşi', () => {
  const app = oku('src/App.tsx');
  const katman = oku('src/components/mesaj/MesajPenceresiKatmani.tsx');
  const dugme = oku('src/components/mesaj/MesajKutusuDugmesi.tsx');
  assert.match(app, /<\/?Uygulama[\s\S]*?\/>\s*\{\/\*[^*]*\*\/\}\s*<MesajPenceresiKatmani \/>/);
  assert.match(katman, /React\.lazy\(\(\) =>\s*import\('\.\/MesajPencereleri'\)/);
  assert.match(dugme, /const paneliIndir = \(\) => import\('\.\/MesajPaneli'\);/);
  for (const k of [app, katman, dugme]) assert.doesNotMatch(k, /import \{[^}]*\} from '[^']*\/(MesajPaneli|MesajPencereleri|SohbetEkrani)'/);
  /* Dar ekran ve /mesajlar: pencere çizilmiyor, okundu isteği ikiye çıkmıyor. */
  assert.match(katman, /if \(!benId \|\| !genis \|\| pencereler\.length === 0 \|\| pencereGizliMi\(yol\)\) return null;/);
});

test('küçültülen pencerede sohbet ekranı çizilmiyor; oturum değişince pencereler siliniyor', () => {
  const p = oku('src/components/mesaj/MesajPencereleri.tsx');
  const kucuk = p.slice(p.indexOf('const KucukPencere'), p.indexOf('const AcikPencere'));
  assert.doesNotMatch(kucuk, /SohbetEkrani|okunduIsaretle/);
  assert.match(oku('src/lib/mesaj-pencere-deposu.ts'), /if \(benId !== durum\.benId\) \{[\s\S]*?taslaklar\.clear\(\);\s*yaz\(\{ benId, yol, pencereler: \[\] \}\);/);
});

test('olmayan özellik çizilmiyor: arama, görüntülü görüşme, çevrimiçi', () => {
  for (const d of ['MesajPaneli', 'MesajPencereleri']) {
    assert.doesNotMatch(oku(`src/components/mesaj/${d}.tsx`), /Phone|Video|Gif|Sticker|[Çç]evrimiçi|aktif/);
  }
});
