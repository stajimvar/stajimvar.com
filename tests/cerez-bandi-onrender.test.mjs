import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { rizaOku, rizaYaz, bandGerekli } from '../src/lib/cerez-rizasi.mjs';
import { sayfaHtml } from '../src/lib/seo/sayfa-html.mjs';
import { ANASAYFA_FOTOGRAFI, PANO_BOYUTLARI, panoGorseli, rehberKapagi } from '../src/lib/lcp-gorselleri.mjs';
import { ANASAYFA_PANOSU } from '../src/lib/anasayfa-panosu.mjs';

/*
  MOBİL LCP / CLS DÜZELTMESİ (20 Aralık 2026)

  PageSpeed (telefon) ölçümü:
    - /staj-ilanlari: LCP öğesi geç beliren çerez bandı paragrafı (3,7 sn).
    - ana sayfa ve rehber: LCP görseli ancak React çizince isteniyordu.
  Band artık ilk HTML'de (index.html, #root dışında); LCP görselleri
  `preload` ile isteniyor. Bu dosya bandın JavaScript'siz kopyasını ve
  önden istenen görsel bağlantısını sınıyor.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => fs.readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const INDEX = oku('index.html');

/** index.html'deki bant betiği (#cerez-bandi-onrender'dan hemen sonraki ilk <script>). */
function bantBetigi() {
  const bas = INDEX.indexOf('id="cerez-bandi-onrender"');
  assert.ok(bas > 0, 'index.html bandı taşımıyor');
  const m = INDEX.slice(bas).match(/<script\b[^>]*>([\s\S]*?)<\/script[^>]*>/i);
  assert.ok(m, 'bandın betiği bulunamadı');
  return m[1];
}

function sahteDepo(ilk = {}) {
  const v = new Map(Object.entries(ilk));
  return {
    getItem: (k) => (v.has(k) ? v.get(k) : null),
    setItem: (k, d) => v.set(k, String(d)),
    removeItem: (k) => v.delete(k),
  };
}

function bantKur(depo) {
  let dinleyici = null;
  let kaldirildi = false;
  const band = {
    hidden: true,
    parentNode: { removeChild: () => { kaldirildi = true; } },
    addEventListener: (ad, f) => { if (ad === 'click') dinleyici = f; },
  };
  const pencere = { localStorage: depo };
  vm.runInNewContext(bantBetigi(), {
    window: pencere,
    document: { getElementById: (id) => (id === 'cerez-bandi-onrender' ? band : null) },
    JSON,
    Date,
  });
  const tikla = (secim) => {
    const dugme = { getAttribute: () => secim, setAttribute: () => {} };
    dinleyici({ target: { closest: () => dugme } });
  };
  return { band, pencere, tikla, kaldirildi: () => kaldirildi };
}

test('band #root\'tan önce: ön render kabuğu üretirken #root boşaltması bandı silmiyor', () => {
  const band = INDEX.indexOf('id="cerez-bandi-onrender"');
  const kok = INDEX.indexOf('<div id="root">');
  assert.ok(band > 0 && kok > band);
});

test('kayıt yoksa band ilk boyamada görünüyor', () => {
  const b = bantKur(sahteDepo());
  assert.equal(b.band.hidden, false);
});

test('geçerli rıza varsa band hiç görünmüyor (rizaOku ile aynı karar)', () => {
  const depo = sahteDepo();
  rizaYaz(depo, { reklam: false, olcum: false });
  assert.equal(bandGerekli(rizaOku(depo)), false);
  const b = bantKur(depo);
  assert.equal(b.kaldirildi(), true);
});

test('eski sürümlü ya da bozuk kayıtta band görünüyor (rizaOku ile aynı karar)', () => {
  for (const ham of ['{bozuk', JSON.stringify({ durum: 'verildi', reklam: true, olcum: true, surum: 0, zaman: 'x' })]) {
    const depo = sahteDepo({ 'stajimvar:cerez-rizasi': ham });
    assert.equal(bandGerekli(rizaOku(depo)), true);
    assert.equal(bantKur(depo).band.hidden, false);
  }
});

test('JavaScript inmeden "Reddet" ve "Kabul et": rizaYaz ile aynı biçimde kayıt, band kapanıyor', () => {
  for (const [secim, beklenen] of [
    ['reddet', { durum: 'reddedildi', reklam: false, olcum: false }],
    ['kabul', { durum: 'verildi', reklam: true, olcum: true }],
  ]) {
    const depo = sahteDepo();
    const b = bantKur(depo);
    b.tikla(secim);
    const r = rizaOku(depo);
    assert.equal(r.durum, beklenen.durum);
    assert.equal(r.reklam, beklenen.reklam);
    assert.equal(r.olcum, beklenen.olcum);
    assert.ok(r.zaman);
    assert.equal(bandGerekli(r), false, 'React bandı yeniden sormamalı');
    assert.equal(b.band.hidden, true);
  }
});

test('"Tercihler" rıza yazmıyor, React paneli açık getirsin diye iz bırakıyor', () => {
  const depo = sahteDepo();
  const b = bantKur(depo);
  b.tikla('tercihler');
  assert.equal(bandGerekli(rizaOku(depo)), true);
  assert.equal(b.pencere.svCerezTercihleri, true);
  assert.equal(b.band.hidden, false);
});

test('band metni React bandıyla aynı', () => {
  const tsx = oku('src/components/CerezBandi.tsx');
  const sade = (s) => s.replace(/\{' '\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const reactParagraf = sade(tsx.match(/leading-relaxed text-gray-600">([\s\S]*?)<\/p>/)[1]);
  const htmlParagraf = sade(INDEX.match(/id="cerez-bandi-onrender"[\s\S]*?leading-relaxed text-gray-600">([\s\S]*?)<\/p>/)[1]);
  assert.equal(htmlParagraf, reactParagraf);
});

/* ------------------------------------------------ LCP görseli: preload */

const KABUK =
  '<!doctype html><html><head><title>x</title><meta name="description" content="x" />' +
  '<link rel="stylesheet" crossorigin href="/assets/a.css">\n    <script type="module" src="/assets/a.js"></script></head>' +
  '<body><div id="root"></div></body></html>';

test('onYukle: görsel stil dosyasından önce, yüksek öncelikle isteniyor', () => {
  const html = sayfaHtml(KABUK, '/', {
    baslik: 'x',
    aciklama: 'y',
    onYukle: [{ srcset: panoGorseli(ANASAYFA_PANOSU[0].id).avifSrcset, sizes: PANO_BOYUTLARI, type: 'image/avif' }],
  });
  const onYukle = html.indexOf('rel="preload" as="image"');
  assert.ok(onYukle > 0 && onYukle < html.indexOf('rel="stylesheet"'));
  assert.match(html, /imagesrcset="\/anasayfa-gorselleri\/pano-staj-ilanlari-1000\.avif 1000w, \/anasayfa-gorselleri\/pano-staj-ilanlari-2000\.avif 2000w"/);
  /* Telefonda yalnız telefon fotoğrafı, geniş ekranda yalnız pano. */
  assert.match(html, /href="\/anasayfa-gorselleri\/pano-tel-staj-ilanlari-516\.avif" media="\(max-width: 639\.98px\)"/);
  assert.match(html, /70vw" media="\(min-width: 640px\)"/);
  assert.match(html, /imagesizes="\(min-width: 1440px\) 1000px, 70vw"/);
  assert.match(html, /type="image\/avif"/);
  assert.match(html, /fetchpriority="high"/);
});

test('onYukle yoksa bağlantı yazılmıyor', () => {
  assert.doesNotMatch(sayfaHtml(KABUK, '/x', { baslik: 'x', aciklama: 'y' }), /rel="preload" as="image"/);
});

test('React ana sayfa panosu, fotoğrafı ve rehber kapağı ortak adresleri kullanıyor', () => {
  const pano = oku('src/components/anasayfa/AnaSayfaPanosu.tsx');
  assert.match(pano, /srcSet=\{g\.avifSrcset\} sizes=\{PANO_BOYUTLARI\}/);
  assert.match(oku('scripts/onrender.mjs'), /panoGorseli\(ANASAYFA_PANOSU\[0\]\.id\)\.avifSrcset/);
  const ana = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(ana, /srcSet=\{ANASAYFA_FOTOGRAFI\.avifSrcset\}/);
  assert.match(ana, /sizes=\{ANASAYFA_FOTOGRAFI\.sizes\}/);
  const kapak = oku('src/components/RehberKartlari.tsx');
  assert.match(kapak, /rehberKapagi\(slug, 'avif'\)/);
  assert.equal(rehberKapagi('a', 'avif'), '/rehber-gorselleri/a.avif?v=rehber-fotograf-20260907-tam');
});
