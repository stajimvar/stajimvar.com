/**
 * TOPLULUK (28 Aralık 2026, kullanıcı tasarımı): günün sorusu, sade kutu,
 * yazılı eylemler, kısaltılmış fotoğraf, kırpılmamış kulüp görselleri;
 * bildirim şeridi açık sohbeti örtmüyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUNUN_SORULARI, RESMI_HESAP_ADI, gunNumarasi, gununSorusu, cevapSiniri, soruylaBirlestir, sorudanAyir } from '../src/lib/gunun-sorusu.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const S = 'src/components/sosyal/';
const KART = oku(`${S}AkisKarti.tsx`);

test('soru Türkiye saatiyle gece yarısı dönüyor, gün boyunca aynı, liste bitince baştan', () => {
  /* Gece yarısı TR = 21:00 UTC. */
  const ilk = new Date('2026-12-27T21:00:00Z');
  const gun = (n, ms = 0) => new Date(ilk.getTime() + n * 86400000 + ms);
  assert.equal(gunNumarasi(ilk), gunNumarasi(gun(0, -1)) + 1);
  GUNUN_SORULARI.forEach((s, n) => {
    assert.equal(gununSorusu(gun(n)), s);
    assert.equal(gununSorusu(gun(n + 1, -1)), s);
  });
  assert.equal(gununSorusu(gun(60)), GUNUN_SORULARI[0]);
  assert.equal(gununSorusu(gun(-1)), GUNUN_SORULARI[59]);
});

test('60 benzersiz soru, noktalamayla bitiyor, cevaba yer kalıyor', () => {
  assert.equal(GUNUN_SORULARI.length, 60);
  assert.equal(new Set(GUNUN_SORULARI).size, 60);
  for (const s of GUNUN_SORULARI) assert.ok(/[?.]$/.test(s) && s === s.trim() && s.length <= 80, s);
});

test('günün sorusu akışın başında, yalnız Tümü’nde; sayı ve beğeni uydurulmuyor, ad resmî profile gidiyor', () => {
  const agim = oku(`${S}AgimSayfasi.tsx`);
  assert.match(agim, /const soruKarti = bolum === 'akis' && !turSuzgeci && \(/);
  assert.match(agim, /\{soruKarti\}\s*\{akisGovdesi\}/);
  assert.equal(agim.split('{soruKarti}').length, 2);
  const kart = oku(`${S}GununSorusu.tsx`).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(kart, /Günün sorusu · Bugün/);
  assert.doesNotMatch(kart, /beğeni|yorum|Beğen|Gönder/i);
  assert.equal(RESMI_HESAP_ADI, 'stajimvar');
  assert.match(oku(`${S}SoruAlintisi.tsx`), /href: profilYolu\(RESMI_HESAP_ADI\)/);
});

test('cevap: birleştirilen metin aynı iki parçaya ayrılıyor, sınır soruyla birlikte 280', () => {
  for (const soru of GUNUN_SORULARI) {
    assert.deepEqual(sorudanAyir(soruylaBirlestir(soru, '\n ilk satır\nikinci ')), { soru, cevap: 'ilk satır\nikinci' });
    const sinir = cevapSiniri(soru, 280);
    assert.ok(sinir >= 199);
    assert.equal(soruylaBirlestir(soru, 'a'.repeat(sinir)).length, 280);
  }
  /* Alıntı yoksa metin de sınır da eskisi gibi. */
  assert.equal(soruylaBirlestir(null, ' düz yazı '), ' düz yazı ');
  assert.equal(cevapSiniri(null, 280), 280);
});

test('eşleşmeyen metin olduğu gibi kalıyor', () => {
  const s = GUNUN_SORULARI[0];
  for (const m of [null, undefined, '', 'düz yazı', s, `${s}\n`, `${s}\n  \n`, ` ${s}\ncevap`, `${s} \ncevap`, `giriş\n${s}\ncevap`, `${s} cevap`, 'Başka soru?\ncevap']) {
    assert.equal(sorudanAyir(m), null, JSON.stringify(m));
  }
});

test('kutu: soru metne yazılmıyor, kart kaldırılabiliyor, gönderirken ekleniyor', () => {
  const k = oku(`${S}YaziPaylasimKutusu.tsx`);
  assert.match(k, /setAlinti\(soruIstegi\.soru\);/);
  assert.doesNotMatch(k, /setMetin\([^)]*soru/);
  assert.match(k, /metin: soruylaBirlestir\(alinti, metin\)/);
  assert.match(k, /const uzunluk = metin\.trim\(\)\.length;/);
  assert.match(k, /const asti = metin\.length > sinir;/);
  assert.match(oku(`${S}SoruAlintisi.tsx`), /aria-label="Soruyu kaldır"\s+className=\{`[^`]*h-11 w-11/);
});

test('paylaşım metninin çizildiği her yerde aynı alıntı kartı', () => {
  for (const y of [`${S}AkisKarti`, `${S}PaylasimAciklamasi`, `${S}PaylasimGovdesi`, `${S}PaylasimIzgarasi`, 'src/sirket/AdayPaylasimlari']) {
    const k = oku(`${y}.tsx`);
    assert.match(k, /sorudanAyir\(/, y);
    assert.match(k, /<SoruAlintisi soru=\{yanit\.soru\}/, y);
  }
});

test('yazılı eylemler yalnız Topluluk akışında; sayı yoksa sayı yazılmıyor', () => {
  assert.match(oku(`${S}AgimSayfasi.tsx`), /^\s+yazili$/m);
  for (const y of ['KulupSayfasi', 'PaylasimSayfasi', 'ProfilPaylasimListesi']) assert.doesNotMatch(oku(`${S}${y}.tsx`), /\byazili\b/);
  assert.match(KART, /> 0 \? `\$\{begeni!\.adet\} beğeni` : 'Beğen'/);
  assert.match(KART, /> 0 \? `\$\{yorumSayisi\} yorum` : 'Yorum yap'/);
  assert.match(KART, /\{yazili && paylasim\.yazar\.sirketId && \(/);
});

test('uzun fotoğraf kısalıyor ve bunu söylüyor; yatay fotoğraf kesilmiyor', () => {
  const g = oku(`${S}KisalanGorsel.tsx`);
  assert.match(g, /Tamamını gör/);
  assert.match(g, /aria-expanded=\{acik\}/);
  assert.match(g, /if \(!kisalir\) \{[\s\S]*?object-contain/);
});

test('kulüp görseli 32:17 ve kırpılmıyor; üye sayısı ve katılma isteği yok; hata "kulübün yok" demiyor', () => {
  const k = oku(`${S}ToplulukKulupleri.tsx`).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(k, /aspect-\[32\/17\]/);
  assert.doesNotMatch(k, /object-cover|uyeSayisi|sosyalToplulugaKatil/);
  assert.match(k, /if \(veri\.durum === 'hata'\) return null;/);
});

test('bildirim şeridi açık sohbet penceresinin soluna kayıyor', () => {
  assert.match(oku('src/App.tsx'), /right-\[calc\(1\.5rem\+var\(--mesaj-pencereleri-genisligi,0px\)\)\]/);
  const p = oku('src/components/mesaj/MesajPencereleri.tsx');
  assert.match(p, /setProperty\('--mesaj-pencereleri-genisligi'/);
  assert.match(p, /removeProperty\('--mesaj-pencereleri-genisligi'\)/);
});
