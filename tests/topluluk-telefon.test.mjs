/**
 * TOPLULUK TELEFON DÜZENİ VE ÜYELER (28 Aralık 2026, kullanıcı tasarımı):
 * beş yuvalı şerit, tek satır paylaşım kutusu, gerçek cevap sayısı, Alanım ile
 * Keşfet'in birleştiği Üyeler sayfası.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { YUVA_SAYISI, kisaKulupAdi, seritYuvalari } from '../src/lib/topluluk-seridi.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
const S = 'src/components/sosyal/';
const AGIM = oku(`${S}AgimSayfasi.tsx`);
const kulupler = (n) => Array.from({ length: n }, (_, i) => ({ slug: `k${i}` }));
const adlar = (l) => l.map((k) => k.slug);

test('şerit: her sayıda kulüp ve kişiyle beş yuva aşılmıyor, hiçbir kulüp kaybolmuyor', () => {
  for (let k = 0; k <= 9; k += 1) {
    for (let p = 0; p <= 9; p += 1) {
      const y = seritYuvalari({ kulupler: kulupler(k), kisiler: Array(p).fill('kişi'), katilabilir: true });
      const dolu = 1 + y.kulupler.length + (y.gizliler.length ? 1 : 0) + y.kisiler.length + (y.katil ? 1 : 0);
      assert.ok(dolu <= YUVA_SAYISI, `${k} kulüp, ${p} kişi: ${dolu}`);
      assert.equal(y.kulupler.length + y.gizliler.length, k);
    }
  }
});

test('şerit: 0, 1, 3 ve 5 kulüp', () => {
  const kisiler = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(seritYuvalari({ kulupler: [], kisiler, katilabilir: true }), { kulupler: [], gizliler: [], kisiler: ['a', 'b', 'c', 'd'], katil: false });
  assert.equal(seritYuvalari({ kulupler: [], kisiler: ['a'], katilabilir: true }).katil, true);
  /* Şirket hesabı ya da alınamayan kulüp listesi: "Kulübe katıl" yok. */
  assert.equal(seritYuvalari({ kulupler: [], kisiler: ['a'] }).katil, false);
  assert.deepEqual(seritYuvalari({ kulupler: kulupler(1), kisiler, katilabilir: true }).kisiler, ['a', 'b', 'c']);
  assert.deepEqual(seritYuvalari({ kulupler: kulupler(3), kisiler }).kisiler, ['a']);
  const bes = seritYuvalari({ kulupler: kulupler(5), kisiler });
  assert.deepEqual([adlar(bes.kulupler), adlar(bes.gizliler), bes.kisiler], [['k0', 'k1', 'k2'], ['k3', 'k4'], []]);
});

test('şerit: seçili kulüp gizliler arasındaysa görünenlere geçiyor, ilk ikisi yerinde', () => {
  const y = seritYuvalari({ kulupler: kulupler(5), seciliSlug: 'k4', kisiler: [] });
  assert.deepEqual([adlar(y.kulupler), adlar(y.gizliler)], [['k0', 'k1', 'k4'], ['k2', 'k3']]);
  assert.deepEqual(adlar(seritYuvalari({ kulupler: kulupler(5), seciliSlug: 'k1', kisiler: [] }).kulupler), ['k0', 'k1', 'k2']);
});

test('kısa kulüp adı gerçek adın ilk parçası', () => {
  assert.equal(kisaKulupAdi('Tekstil, Moda ve Hazır Giyim'), 'Tekstil');
  assert.equal(kisaKulupAdi('Oyun ve E-Spor'), 'Oyun');
  assert.equal(kisaKulupAdi('İş Sağlığı, Güvenliği ve Kalite'), 'İş Sağlığı');
  assert.equal(kisaKulupAdi('Girişimcilik'), 'Girişimcilik');
});

test('cevap sayısı ayrı okumadan, okunan satırlardan; kulüp paylaşımı, taslak ve arşiv yok', () => {
  const sorgu = oku('src/lib/queries/sosyal.ts');
  const g = sorgu.slice(sorgu.indexOf('export async function soruCevaplariniGetir'), sorgu.indexOf('export async function kulupBilgisiGetir'));
  for (const s of [".neq('kitle', 'kulup')", ".eq('durum', 'hazir')", ".is('archived_at', null)", ".is('yonetici_kaldirdi_at', null)"]) assert.ok(g.includes(s), s);
  assert.match(g, /sorudanAyir\(p\.aciklama\)\?\.soru === soru/);
  assert.doesNotMatch(g, /rpc\(/);
  const c = oku(`${S}SoruCevaplari.tsx`);
  assert.match(c, /if \(cevaplar\.length === 0\) return null;/);
  assert.match(c, /`\$\{cevaplar\.length\}\$\{cevaplar\.length >= SORU_CEVABI_SINIRI \? '\+' : ''\} cevap`/);
  assert.match(c, /`akis-cevaplari:/);
});

test('telefonda tek satır kutu; türler açılınca seçiliyor', () => {
  const k = oku(`${S}YaziPaylasimKutusu.tsx`);
  assert.match(k, /const kapaliTekSatir = !sabit && sade && !acik;/);
  assert.match(k, /\{kapaliTekSatir && fotograf\}/);
  assert.match(k, /\{!alinti && \(\s*<div role="group" aria-label="Paylaşımın türü"/);
  assert.match(k, /aria-pressed=\{secili\}/);
});

test('telefon kartı: "Yorum yaz…" satırı yok, yorumsuz kartta "Yorum yap" imleci kutuya koyuyor', () => {
  const k = oku(`${S}AkisKarti.tsx`);
  assert.match(k, /setYorumaOdaklan\(telefonKarti && yorumSayisi === 0 && !window\.matchMedia\(LG_SORGUSU\)\.matches\)/);
  assert.match(k, /tk\('max-lg:hidden'\)\}`\}\s*>\s*\{benimAvatarim\}/);
});

test('Üyeler tek sayfa: /agim/kesfet de onu açıyor; paylaşım kutusu, akış ve takip listesi yalnız akışta', () => {
  assert.match(AGIM, /const bolum = gelenBolum === 'akis' \? 'akis' : 'alanim';/);
  assert.match(AGIM, /<AlanimUyeleri [\s\S]{0,200}?\{!uyelerOkunuyor && <IliskiliAlanlarKesfi /);
  assert.match(AGIM, /\{bolum === 'akis' && !kulupBekleniyor && \(/);
  assert.match(AGIM, /bolum === 'akis' && takipBlogu/);
  assert.doesNotMatch(AGIM, /Alanının paylaşımları/);
  /* Bağlantı şeridi akışta başta, Üyeler'de kendi alanının üyelerinden sonra. */
  assert.match(AGIM, /\{bolum === 'akis' && <div [^>]*>\{baglantiSeridi\}<\/div>\}/);
  assert.match(AGIM, /<AlanimUyeleri [^>]*\/>\s*<\/div>\s*\{!uyelerOkunuyor && <div [^>]*>\{baglantiSeridi\}<\/div>\}\s*\{!uyelerOkunuyor && <IliskiliAlanlarKesfi /);
  for (const y of ['AgimSayfasi', 'BaglantiSeridi', 'BaglantilarSayfasi', 'MeslekiAlanParcalari', 'ToplulukMenusu']) {
    assert.doesNotMatch(oku(`${S}${y}.tsx`), /agim\/kesfet/, y);
  }
});

test('alan bilgisi tek satır: ad kesilmiyor, iskelet aynı boyda, seçilen alan değiştirilebiliyor', () => {
  const p = oku(`${S}MeslekiAlanParcalari.tsx`);
  const satir = p.slice(p.indexOf('<div data-mesleki-alan-satiri>'), p.indexOf('const ListeIskeleti'));
  assert.match(satir, /Mesleki alanın: <span [^>]*>\{veri\.alan\.ad\}<\/span>/);
  assert.doesNotMatch(satir, /truncate|line-clamp/);
  assert.match(satir, /flex min-h-11 items-center/);
  assert.match(p, /<div aria-busy="true" className="flex h-11 items-center">/);
  assert.match(satir, /aria-label="Alanımı değiştir"/);
});
