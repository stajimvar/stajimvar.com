/** Rehberin ilk ekran görseli ilk HTML'de; kartlar küçük kopyayı kullanıyor (23 Aralık 2026). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { sayfaHtml } from '../src/lib/seo/sayfa-html.mjs';
import { rehberBannerGorseli, rehberKapagi, rehberKapagiKucuk, rehberKapagiVarMi } from '../src/lib/lcp-gorselleri.mjs';
import { gosterilecekBannerlar } from '../src/lib/rehber-bannerlari.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const KABUK =
  '<!doctype html><html><head><title>x</title><meta name="description" content="x" />' +
  '<meta property="og:image" content="https://stajimvar.com/og.png" /></head><body><div id="root"></div></body></html>';
const GOVDE = '<main><h1>Başlık</h1><p>Özet</p><p>Metin</p></main>';

test('rehber yazısı: kapak özetin altında, önden istenen dosyayla aynı, tembel değil', () => {
  const avif = rehberKapagi('a-b', 'avif');
  const html = sayfaHtml(KABUK, '/rehber/a-b', {
    baslik: 'x', aciklama: 'y', govde: GOVDE, gorsel: '/og/rehber-a-b.png', onYukle: [{ href: avif, type: 'image/avif' }],
  });
  assert.match(html, /<p>Özet<\/p><style>[^<]*<\/style><figure[\s\S]*?<\/figure><p>Metin<\/p>/);
  assert.equal(html.split(avif).length - 1, 2);
  assert.match(html, /<img[^>]*width="720" height="405" loading="eager" fetchpriority="high"/);
  assert.match(html, /og:image" content="https:\/\/stajimvar\.com\/og\/rehber-a-b\.png"/);
});

test('kapak dosyası olmayan rehberde ve öteki sayfalarda görsel eklenmiyor', () => {
  for (const yol of ['/rehber/a-b', '/bolumler', '/bolum/x']) {
    assert.doesNotMatch(sayfaHtml(KABUK, yol, { baslik: 'x', aciklama: 'y', govde: GOVDE }), /<figure|as="image"/);
  }
});

test('/rehber: ilk banner gövdede ve önden isteniyor; telefon ile geniş ekran ayrı', () => {
  const g = rehberBannerGorseli(gosterilecekBannerlar()[0].dosya);
  const html = sayfaHtml(KABUK, '/rehber', { baslik: 'x', aciklama: 'y', govde: GOVDE });
  assert.ok(html.includes(`imagesrcset="${g.darAvif}" imagesizes="100vw" media="(max-width: 639.98px)"`));
  assert.ok(html.includes(`imagesrcset="${g.genisAvif}" imagesizes="${g.genisBoyut}" media="(min-width: 640px) and (max-width: 1023.98px)"`));
  /* Bilgisayarda pano yok: ön render edilen görsel de boş kaynağa düşüyor. */
  assert.match(html, /<picture><source media="\(min-width: 1024px\)" srcset="data:image\/gif/);
  assert.ok(html.includes(`<source type="image/avif" srcset="${g.darAvif}"`));
  const pano = oku('src/components/RehberBannerPanosu.tsx');
  assert.match(pano, /srcSet=\{g\.darAvif\} sizes=\{g\.darBoyut\}/);
  assert.match(pano, /\(i === 0 \|\| digerleri\) && \(/);
});

test('her kapağın 640 piksellik kopyası var ve büyüğünden hafif', async () => {
  const kok = new URL('../public/rehber-gorselleri/', import.meta.url);
  for (const ad of readdirSync(kok).filter((a) => a.endsWith('.webp'))) {
    const slug = ad.slice(0, -5);
    const kucuk = new URL(`../public${rehberKapagiKucuk(slug).split('?')[0]}`, import.meta.url);
    assert.ok(existsSync(kucuk), `${slug}: küçük kapak yok`);
    const veri = readFileSync(kucuk);
    assert.equal((await sharp(veri).metadata()).width, 640);
    assert.ok(veri.length < readFileSync(new URL(`${slug}.avif`, kok)).length, `${slug}: küçük kopya büyük`);
  }
});

test('kapak listesi diskle aynı: dosyası olmayan rehber için istek yok', () => {
  const kaynak = [...readdirSync(new URL('../src/data/rehber-yazilari', import.meta.url))]
    .map((d) => oku(`src/data/rehber-yazilari/${d}`))
    .join('\n');
  const sluglar = [...new Set([...kaynak.matchAll(/^\s+slug: '([a-z0-9-]+)'/gm)].map((m) => m[1]))];
  assert.ok(sluglar.length > 50);
  for (const slug of sluglar) {
    for (const yol of [`${slug}.avif`, `${slug}.webp`, `kucuk/${slug}.avif`]) {
      assert.equal(existsSync(new URL(`../public/rehber-gorselleri/${yol}`, import.meta.url)), rehberKapagiVarMi(slug), yol);
    }
  }
});
