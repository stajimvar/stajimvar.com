import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ayniKokenAdresi, tazeAdres } from '../src/lib/ayni-koken.mjs';
import { basariliYukleme, beklemeyeAl, HAZIR_ANAHTARI, parcaAdi, parcalariBekle } from '../src/lib/parca-bekle.mjs';

/* YAYIN SONRASI GELMEYEN PARÇA (29 Aralık 2026). Tarayıcı ölçümü ayrıca yapıldı; burada karar kuralları. */
const A = 'https://stajimvar.com/assets/A-aaaaaaaa.js';
const ALT = 'https://stajimvar.com/assets/ProfilSayfaDuzeni-bbbbbbbb.js';
const HATA = new TypeError(`Failed to fetch dynamically imported module: ${A}`);

function ortam({ durum = () => 200, html = '<script src="/assets/index-eski.js">', yazi = false, kurtar = false, depoKapali = false } = {}) {
  const depo = new Map();
  const k = { depo, beklenen: 0, yenileme: 0, kurtarma: 0, istek: [] };
  k.o = {
    belge: { querySelectorAll: () => [{ href: ALT }], querySelector: () => ({ getAttribute: () => '/assets/index-eski.js' }) },
    konum: { href: 'https://stajimvar.com/cv' },
    depo: () => ({
      getItem: (a) => depo.get(a) ?? null,
      setItem: (a, d) => { if (depoKapali) throw new Error('kapalı'); depo.set(a, d); },
      removeItem: (a) => depo.delete(a),
    }),
    getir: async (adres, secenek) => {
      if (adres.includes('?sv=')) return new Response(html);
      k.istek.push([adres, secenek.cache]);
      const d = durum(adres, k.beklenen);
      return new Response('x', { status: d === 'html' ? 200 : d, headers: { 'content-type': d === 200 ? 'text/javascript' : 'text/html' } });
    },
    uyu: async (ms) => { k.beklenen += ms; },
    yaziVar: () => yazi,
    yenile: () => { k.yenileme++; },
    kurtar: () => { k.kurtarma++; return kurtar; },
  };
  return k;
}

test('önce 404 sonra 200: bekleyip bir kez yeniliyor; ikinci kez yenilemiyor', async () => {
  const k = ortam({ durum: (_, t) => (t >= 4000 ? 200 : 404) });
  assert.equal(await parcalariBekle('A', HATA, k.o), 'yenileniyor');
  assert.equal(k.beklenen, 4000);
  assert.equal(k.yenileme, 1);
  assert.equal(await parcalariBekle('A', HATA, k.o), 'yok');
  assert.equal(k.yenileme, 1);
});

test('yalnız alt parça 404 da bekleniyor; 200 + text/html hazır sayılmıyor', async () => {
  const alt = ortam({ durum: (a, t) => (a === ALT && t < 1000 ? 404 : 200) });
  assert.equal(await parcalariBekle('A', HATA, alt.o), 'yenileniyor');
  assert.equal(alt.beklenen, 1000);
  /* Gelen parça sonraki turda yeniden istenmiyor; bozuk kayıt `reload` ile tazeleniyor. */
  assert.equal(alt.istek.filter(([a]) => a === A).length, 1);
  assert.deepEqual(alt.istek.filter(([a]) => a === ALT).map(([, c]) => c), ['default', 'reload', 'reload']);
  const html = ortam({ durum: () => 'html' });
  assert.equal(await parcalariBekle('A', HATA, html.o), 'yok');
});

test('hep 404: yaklaşık 10 saniyede vazgeçiyor, yenileme yok; ön render metni ayrıca söyleniyor', async () => {
  const k = ortam({ durum: () => 404 });
  assert.equal(await parcalariBekle('A', HATA, k.o), 'yok');
  assert.equal(k.beklenen, 10000);
  assert.equal(k.yenileme + k.kurtarma, 0);
  const stilde = ortam({ durum: () => 404, html: '/assets/index-eski.js [data-onrender-govde] {}<div id="root"></div>' });
  assert.equal(await parcalariBekle('A', HATA, stilde.o), 'yok');
  const kopya = ortam({ durum: () => 404, html: '/assets/index-eski.js<div id="root"><div data-onrender-govde>' });
  assert.equal(await parcalariBekle('A', HATA, kopya.o), 'yok-kopyali');
});

test('sekmedeki sürüm eskiyse beklemeden index.html kurtarması', async () => {
  const k = ortam({ durum: () => 404, html: '<script src="/assets/index-yeni.js">', kurtar: true });
  assert.equal(await parcalariBekle('A', HATA, k.o), 'yenileniyor');
  assert.equal(k.beklenen, 0);
  assert.equal(k.kurtarma, 1);
  assert.equal(k.yenileme, 0);
});

test('yazılmış metin varken ya da işaret yazılamıyorken kendiliğinden yenileme yok', async () => {
  const yazi = ortam({ yazi: true });
  assert.equal(await parcalariBekle('A', HATA, yazi.o), 'form');
  const eski = ortam({ yazi: true, durum: () => 404, html: '/assets/index-yeni.js', kurtar: true });
  assert.equal(await parcalariBekle('A', HATA, eski.o), 'form');
  const kapali = ortam({ depoKapali: true });
  assert.equal(await parcalariBekle('A', HATA, kapali.o), 'yok');
  assert.equal(yazi.yenileme + eski.kurtarma + kapali.yenileme, 0);
});

test('işaret yalnız yenilemeye yol açan parça gelince siliniyor', () => {
  const k = ortam();
  k.depo.set(HAZIR_ANAHTARI, JSON.stringify({ ad: 'StudentProfileView', zaman: Date.now() }));
  basariliYukleme('GuidePages', k.o.depo);
  assert.equal(k.depo.size, 1, 'başka parçanın başarısı döngü açardı');
  basariliYukleme('StudentProfileView', k.o.depo);
  assert.equal(k.depo.size, 0);
  assert.equal(parcaAdi('()=>b(()=>import("./StudentProfileView-B-GBvFtb.js"),d([1])).then(e=>e)'), 'StudentProfileView');
  assert.equal(parcaAdi(() => 1), '');
  assert.equal(beklemeyeAl(HATA).svBekleniyor, true);
});

test('bütün gecikmeli ekranlar bekleyen yükleyiciden; menü bekleme sınırının dışında', () => {
  const oku = (y) => fs.readFileSync(new URL(`../src/${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const app = oku('App.tsx');
  assert.equal(app.match(/React\.lazy\(/g).length, 1, 'yalnız ListingPage (önden inen kopya)');
  assert.match(app, /: parcayiGetir\(\(\) => import\('\.\/components\/ListingPage'\)/);
  assert.match(app, /\{ustCubuk\}\s*<SayfaBekleme yol=\{temizYol\}>\{icerik\}<\/SayfaBekleme>\s*\{altBilgi\}/);
  assert.match(oku('lib/parca-hatasi.tsx'), /if \(onRenderKopyasiKullanilabilir\(\)\) return <>\{children\}<\/>;/);
});

test('"//kotu.com/" yolu bu sitede kalıyor; sorgu ve hash duruyor, sv tek', () => {
  const a = tazeAdres('https://stajimvar.com//kotu.com/?a=1&sv=5#x', 7);
  assert.equal(a, 'https://stajimvar.com//kotu.com/?a=1&sv=7#x');
  assert.equal(new URL(a, 'https://stajimvar.com/').host, 'stajimvar.com');
  assert.equal(new URL(ayniKokenAdresi('//kotu.com/?q=a', 'https://stajimvar.com')).host, 'stajimvar.com');
  for (const y of ['lib/gecikmeli.ts', 'lib/parca-bekle.mjs']) {
    assert.doesNotMatch(fs.readFileSync(new URL(`../src/${y}`, import.meta.url), 'utf8'), /\.pathname/, y);
  }
});
