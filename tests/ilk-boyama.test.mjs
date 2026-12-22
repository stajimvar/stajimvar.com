/**
 * İlk boyama JavaScript'i ve tam stili beklemiyor (23 Aralık 2026).
 * Yavaş telefonda HTML 433 ms'de hazırken ilk boyama 1948 ms'deydi.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cssAyristir, ilkBoyamaSirasi, kritikCss, yorumsuz } from '../src/lib/seo/kritik-css.mjs';
import { sayfaHtml } from '../src/lib/seo/sayfa-html.mjs';
import { PANO_BOYUTLARI, panoGorseli, panoIlkGorselHtml } from '../src/lib/lcp-gorselleri.mjs';
import { ANASAYFA_PANOSU } from '../src/lib/anasayfa-panosu.mjs';

const CSS =
  '@layer theme,base,utilities;' +
  '@layer theme{:root{--spacing:.25rem;--renk-a:#111;--renk-b:var(--spacing);--kullanilmayan:9px}}' +
  '@layer base{a{color:inherit;content:"}{;"}}' +
  '@layer utilities{.p-4{padding:calc(var(--spacing)*4)}.p-9{padding:9px}.sm\\:p-5{color:var(--renk-a)}' +
  '@media(min-width:40rem){.sm\\:p-5{padding:5px}.sm\\:p-7{padding:7px}}@media(min-width:80rem){.xl\\:p-1{padding:1px}}}' +
  '@keyframes don{to{rotate:1turn}}';

const HAM =
  '<!doctype html><html><head><!-- not --><title>a</title><style>/* neden */ .x{color:red}</style>' +
  '<script>var y = 1;</script>\n' +
  '    <script type="module" crossorigin src="/assets/a.js"></script>\n' +
  '    <link rel="modulepreload" crossorigin href="/assets/b.js">\n' +
  '    <link rel="stylesheet" crossorigin href="/assets/a.css">\n' +
  '  </head><body><div class="p-4 sm:p-5"></div><div id="root"></div></body></html>';

test('kritik stil: yalnız HTML\'deki sınıflar, temel katman ve kullanılan değişkenler', () => {
  const k = kritikCss(CSS, '<div class="p-4 sm:p-5">');
  assert.match(k, /^@layer theme,base,utilities;/, 'katman sırası başta değil: tam stil gelince öncelik değişir');
  assert.match(k, /@layer base\{a\{color:inherit;content:"\}\{;";\}\}/);
  assert.match(k, /\.p-4\{/);
  assert.match(k, /@media\(min-width:40rem\)\{\.sm\\:p-5\{/);
  assert.match(k, /--spacing:\.25rem/);
  assert.doesNotMatch(k, /p-9|p-7|xl|kullanilmayan|--renk-b|keyframes/);
  assert.equal(cssAyristir(k).length, 4);
});

test('kritik stil: kaçışlı sınıf, seçici listesi, :not ve canlandırma', () => {
  const css =
    '@layer utilities{.\\[\\&_a\\]\\:alt a{color:red}.a:not(.yok){top:0}.yok,.b{left:0}.yok .b{right:0}.don{animation:don 1s}}' +
    '@media(max-width:640px){input:not([type=radio]){font-size:16px}.km{top:1px}}@keyframes don{to{rotate:1turn}}@keyframes baska{to{top:0}}';
  const k = kritikCss(css, '<p class="[&amp;_a]:alt a"><i class="b don">');
  for (const p of ['alt a{', '.a:not(.yok){', '.yok,.b{', 'animation:don', 'font-size:16px', '@keyframes don']) assert.ok(k.includes(p), p);
  assert.doesNotMatch(k, /right:0|\.km|baska/);
});

test('kabuk: stil satır içi, tam stil + betikler gövdenin sonunda ve bu sırayla', () => {
  const h = ilkBoyamaSirasi(HAM, (a) => (assert.equal(a, '/assets/a.css'), CSS));
  const bas = h.slice(0, h.indexOf('</head>'));
  assert.match(bas, /<style data-kritik>/);
  assert.doesNotMatch(bas, /rel="stylesheet"|type="module"|modulepreload|<!--|neden/);
  const yer = ['id="root"', 'rel="stylesheet"', 'type="module"', 'rel="modulepreload"', '</body>'].map((p) => h.indexOf(p));
  assert.deepEqual(yer, [...yer].sort((a, b) => a - b));
  assert.ok(yer.every((y) => y > 0));
  assert.equal(ilkBoyamaSirasi('<head></head><body></body>', () => ''), null, 'eksik derleme sessizce geçti');
});

test('yorum temizliği: silinince oluşan yorum da gidiyor, kapanmayan yorum derlemeyi durduruyor', () => {
  assert.equal(yorumsuz('a<!-- x -->\n  b<!---->c'), 'abc');
  assert.equal(yorumsuz('a<!<!-- x -->-- y -->b'), 'ab');
  assert.throws(() => yorumsuz('a<!-- b'), /kapanmamış/);
});

test('LCP görseli önyüklemesi başlıkta kalıyor (tam stil gövdeye indi)', () => {
  const kabuk = ilkBoyamaSirasi(HAM, () => CSS);
  const h = sayfaHtml(kabuk, '/x', { baslik: 'a', aciklama: 'b', govde: '<h1>a</h1>', onYukle: [{ href: '/g.avif' }] }, {});
  const y = h.indexOf('rel="preload"');
  assert.ok(y > 0 && y < h.indexOf('<style data-kritik>') && y < h.indexOf('</head>'));
});

test('pano: ön render görseli React\'teki kaynakla aynı', () => {
  const g = panoGorseli(ANASAYFA_PANOSU[0].id);
  const h = panoIlkGorselHtml(ANASAYFA_PANOSU[0]);
  for (const p of [g.avifSrcset, g.webpSrcset, g.webpSrc, PANO_BOYUTLARI, ANASAYFA_PANOSU[0].alt]) assert.ok(h.includes(p), p);
  const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(app, /<Suspense fallback=\{<AnaSayfaYedegi \/>\}>\s*<AnaSayfaVitrini/, 'vitrin inerken pano kayboluyor');
});

const DIST = path.join(import.meta.dirname, '..', 'dist');
test('dist: gövdesi Tailwind sınıflı sayfalar kendi kurallarını satır içi taşıyor', { skip: !fs.existsSync(path.join(DIST, 'rehber.html')) }, () => {
  for (const ad of ['rehber.html', 'staj-ilanlari.html', 'hakkimizda.html', 'bolum/bilgisayar-muhendisligi.html', 'rehber/ats-uyumlu-cv.html']) {
    assert.ok(fs.existsSync(path.join(DIST, ad)), `${ad} ön render edilmemiş`);
    const h = fs.readFileSync(path.join(DIST, ad), 'utf8');
    /* Dosya adı sayfadan: aynı stil yerelde index-*, CI'da cekirdek-* adıyla çıkıyor. */
    const adres = h.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)?.[1];
    assert.ok(adres, `${ad}: tam stil bağlantısı yok`);
    const css = fs.readFileSync(path.join(DIST, adres), 'utf8');
    const kritik = h.match(/<style data-kritik>([\s\S]*?)<\/style>/)[1];
    assert.equal(kritik, kritikCss(css, h.slice(h.indexOf('<body'))), ad);
  }
});

test('dist: ana sayfa pano ile açılıyor, başka adreste içeriği gizli, engelleyen stil yok', { skip: !fs.existsSync(path.join(DIST, '_onrender', 'kabuk.html')) }, () => {
  const ana = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const kabuk = fs.readFileSync(path.join(DIST, '_onrender', 'kabuk.html'), 'utf8');
  assert.ok(ana.includes(panoIlkGorselHtml(ANASAYFA_PANOSU[0])));
  assert.match(ana, /location\.pathname!=='\/'/);
  assert.doesNotMatch(kabuk, /sv-pano"/);
  for (const h of [ana, kabuk]) {
    const bas = h.slice(0, h.indexOf('</head>'));
    assert.doesNotMatch(bas, /rel="stylesheet"|type="module"/);
    /* Çerez bandı ilk boyamada ekranda: bütün düzen sınıfları satır içi stilde. */
    const kritik = bas.match(/<style data-kritik>([\s\S]*?)<\/style>/)[1];
    for (const s of ['.fixed{', '.z-\\[60\\]{', '.sm\\:p-5{', '.sm\\:flex-row{']) assert.ok(kritik.includes(s), s);
  }
});
