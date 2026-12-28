/**
 * Yurtdışı ilanları ülke ülke, aynı anda okunuyor ve ekrana tek seferde
 * yazılıyor (28 Aralık 2026). Önce bütün katalog sırayla okunuyordu: sayı
 * 3'ten 115'e tırmanıyor, arada "açık ilan yok" çıkıyordu.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ulkeyiOku,
  yurtdisiBirlestir,
  yurtdisiKataloguOku,
  yurtdisiToplami,
  yurtdisiUlkeleri,
} from '../src/lib/yurtdisi-katalogu.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const ilan = (id, postedAt) => ({ id, postedAt });
const sayfa = (listings, ek = {}) => ({ listings, total: listings.length, hasMore: false, nextCursor: null, snapshot: 'S', ...ek });

test('ülke listesi ve toplam: TR ve boş ülke dışarıda, kalabalık ülke önce, bilinmeyen dağılım sıfır değil', () => {
  const dagilim = [{ code: 'AT', count: 10 }, { code: 'TR', count: 289 }, { code: 'DE', count: 49 }, { code: 'XX', count: 0 }];
  assert.deepEqual(yurtdisiUlkeleri(dagilim), ['DE', 'AT']);
  assert.equal(yurtdisiToplami(dagilim), 59);
  assert.equal(yurtdisiToplami(undefined), null);
  assert.equal(yurtdisiToplami([]), null);
});

test('birleştirme sunucunun sırasında ve tekil: tarih azalan, mikrosaniye, eşitlikte id azalan', () => {
  const sonuc = yurtdisiBirlestir([
    [ilan('a', '2026-12-28T00:00:00+00:00'), ilan('c', '2026-12-25T10:00:00.123400+00:00')],
    [ilan('b', '2026-12-28T00:00:00+00:00'), ilan('d', '2026-12-25T10:00:00.123456+00:00')],
    [ilan('a', '2026-12-28T00:00:00+00:00')],
  ]);
  assert.deepEqual(sonuc.map((x) => x.id), ['b', 'a', 'd', 'c']);
});

test('en çok 6 istek aynı anda; ülke içi sayfalar sırayla ve hep aynı anlık görüntüyle', async () => {
  const ulkeler = ['DE', ...Array.from({ length: 12 }, (_, i) => `U${i}`)];
  let acik = 0;
  let enCok = 0;
  const cagri = [];
  const sonuc = await yurtdisiKataloguOku({
    ulkeler,
    snapshot: 'S1',
    sayfaGetir: async (ulke, imlec, an) => {
      cagri.push([ulke, imlec, an]);
      enCok = Math.max(enCok, ++acik);
      await new Promise((r) => setTimeout(r, 2));
      acik -= 1;
      if (ulke !== 'DE') return sayfa([ilan(ulke, '2026-12-01T00:00:00Z')]);
      return imlec === null
        ? sayfa([ilan('DE1', '2026-12-03T00:00:00Z')], { total: 2, hasMore: true, nextCursor: 'i1' })
        : sayfa([ilan('DE2', '2026-12-02T00:00:00Z')], { total: 2 });
    },
  });
  assert.equal(enCok, 6);
  assert.equal(sonuc.length, 14);
  assert.deepEqual(sonuc.slice(0, 2).map((x) => x.id), ['DE1', 'DE2']);
  assert.deepEqual(cagri.filter((c) => c[0] === 'DE').map((c) => c[1]), [null, 'i1']);
  assert.ok(cagri.every((c) => c[2] === 'S1'));
  assert.ok(cagri.every((c) => c[0] !== 'all'), 'bütün katalog istenmiyor');
});

test('düşen sayfa bir kez yeniden deneniyor', async () => {
  let n = 0;
  const sonuc = await ulkeyiOku('DE', 'S', async () => {
    if (n++ === 0) throw new Error('ağ');
    return sayfa([ilan('x', '2026-12-01T00:00:00Z')]);
  });
  assert.equal(n, 2);
  assert.equal(sonuc.length, 1);
});

test('ülke okunamazsa eksik liste yok: bütün katalog sırayla; o da düşerse hata', async () => {
  const iste = (tumCalisiyor) => async (ulke) => {
    if (ulke === 'SG' || (ulke === 'all' && !tumCalisiyor)) throw new Error('ağ');
    return sayfa([ilan(ulke, '2026-12-01T00:00:00Z')]);
  };
  const sonuc = await yurtdisiKataloguOku({ ulkeler: ['DE', 'SG'], snapshot: 'S', sayfaGetir: iste(true) });
  assert.deepEqual(sonuc.map((x) => x.id), ['all']);
  await assert.rejects(yurtdisiKataloguOku({ ulkeler: ['DE', 'SG'], snapshot: 'S', sayfaGetir: iste(false) }));
  await assert.rejects(ulkeyiOku('DE', 'S', async () => sayfa([ilan('x', '2026-12-01T00:00:00Z')], { total: 5 })), /tamamı/);
});

test('gelmemiş sayfa varken boş sonuç ekranı çizilmiyor', () => {
  const gorunum = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(gorunum, /const sonucBekleniyor = filteredListings\.length === 0 && \(hasMoreCountriesPage \|\| kayitlilarOkunmadi\);/);
  assert.match(gorunum, /const sonucYok = filteredListings\.length === 0 && !sonucBekleniyor;/);
  assert.match(gorunum, /\) : sonucYok \? \([\s\S]{0,400}<SonucYok\n/);
  assert.equal(gorunum.split('<SonucYok\n').length, 2, 'tek çizim yeri');
  assert.match(gorunum, /sonucBekleniyor \? \(\s*<IlanKartIskeleti/);
  /* Okunamayan sayfa sonsuz iskelet değil, tekrar deneme. */
  assert.match(gorunum, /sonucBekleniyor && \(okumaHatasi \|\|/);
});

test('ülke değiştiği karede eski ülkenin sayfası "bütün katalog" sayılmıyor', () => {
  const kanca = oku('src/components/useGlobalListingPreferences.ts');
  assert.match(kanca, /const guncelSayfa=page!==null&&sayfaUlkesi\.current===country\?page:null;/);
});

test('kaydedilen ilanlar tek işlevle /staj-ilanlari listesinde açılıyor, vitrine gitmiyor', () => {
  const app = oku('src/App.tsx');
  assert.match(app, /onKaydedilenlere=\{kaydedilenleriAc\}/);
  assert.match(app, /onKaydedilenleriAc=\{kaydedilenleriAc\}/);
  const govde = app.slice(app.indexOf("const ilanListesiniAc ="), app.indexOf("const ilanListesiAdresi ="));
  assert.match(govde, /navigate\('\/staj-ilanlari'\)/);
  assert.match(govde, /ilanListesiniAc\('kaydettiklerim'\)/);
  /* Ülke aynı geçmiş kaydına: geri tuşu gelinen sayfaya dönüyor. */
  assert.match(govde, /setCountry\('all', \{ degistir: true \}\)/);
  assert.match(app, /onExploreInternships=\{\(\) => ilanListesiniAc\(\)\}/);
  /* Üst çubukta yazarken sayfa değişmiyor; gidiş "Ara"da. */
  const arama = app.slice(app.indexOf('onSearchChange={(q) => {'), app.indexOf('onNavigate={navigate}', app.indexOf('onSearchChange={(q) => {')));
  assert.doesNotMatch(arama, /navigate\(/);
});

test('kayıt yok, kayıtlar yayından kalkmış ve okunamadı ayrı cümleler', () => {
  const gorunum = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(gorunum, /Henüz kaydettiğin ilan yok\./);
  assert.match(gorunum, /Kaydettiğin ilanlar artık yayında değil\./);
  assert.match(gorunum, /Kaydettiğin ilanlar okunamadı\./);
});
