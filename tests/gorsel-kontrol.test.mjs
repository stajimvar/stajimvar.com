/*
  /gorsel-kontrol (26 Aralık 2026): mobil uygulamanın görünmez WebView'inin
  açtığı sayfa. Üretime giriyor; aramaya, site haritasına ve uygulama
  paketine girmiyor; fotoğrafı ağa gönderemiyor.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ortakGirisParcasi, paketBolucu } from '../src/lib/paket-bolme.mjs';

const KOK = path.resolve(import.meta.dirname, '..');
const DIST = path.join(KOK, 'dist');
const oku = (yol) => fs.readFileSync(path.join(KOK, yol), 'utf8');

test('üretim girdisi yalnız site ve gorsel-kontrol; test sayfaları dışarıda', async () => {
  process.env.VITE_SUPABASE_URL ??= 'https://ornek.supabase.co';
  process.env.VITE_SUPABASE_ANON_KEY ??= 'ornek';
  const { loadConfigFromFile } = await import('vite');
  const al = async (command) => (await loadConfigFromFile({ command, mode: 'production' }, path.join(KOK, 'vite.config.ts'))).config.build.rollupOptions.input;
  const girdi = await al('build');
  assert.deepEqual(Object.keys(girdi), ['index', 'gorsel-kontrol']);
  assert.deepEqual(Object.values(girdi).map((y) => path.basename(y)), ['index.html', 'gorsel-kontrol.html']);
  /* Geliştirmede girdi yazılırsa *-test.html'lerin bağımlılık taraması kapanır. */
  assert.equal(await al('serve'), undefined);
});

test('sayfa: noindex, içerik yok, tek betik, ağa kapalı', () => {
  const h = oku('gorsel-kontrol.html');
  assert.match(h, /<meta name="robots" content="noindex, nofollow" \/>/);
  assert.match(h, /connect-src 'none'/);
  assert.match(h, /default-src 'none'; script-src 'self'/);
  assert.deepEqual([...h.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]), ['/src/gorsel-kontrol/giris.ts']);
  assert.doesNotMatch(h, /adsbygoogle|pagead|googletagmanager/);
});

test('giriş süzgeci yeniden kullanıyor; ağ, depolama, uygulama kodu yok', () => {
  const g = oku('src/gorsel-kontrol/giris.ts');
  assert.deepEqual([...g.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['../lib/gorsel-suzgeci']);
  assert.doesNotMatch(g, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|cookie/);
  const s = oku('src/lib/gorsel-suzgeci.ts');
  for (const durum of ['uygunsuz', 'uygun', 'model-calismadi']) assert.ok(s.includes(`'${durum}'`));
  /* Web davranışı aynı: arıza "uygunsuz" sayılmıyor. */
  assert.match(s, /return \(await gorselDurumu\(gorsel\)\) === 'uygunsuz';/);
});

test('ön render, site haritası, yönlendirme ve ara katman sayfaya dokunmuyor', () => {
  assert.doesNotMatch(oku('scripts/onrender.mjs'), /gorsel-kontrol/);
  assert.doesNotMatch(oku('functions/_middleware.ts'), /gorsel-kontrol/);
  const kurallar = oku('public/_redirects').split(/\r?\n/).filter((s) => s.trim() && !s.startsWith('#')).map((s) => s.trim().split(/\s+/)[0]);
  assert.deepEqual(kurallar.filter((k) => k === '/*' || k.startsWith('/gorsel')), []);
});

test('paylaşılan yardımcılar çekirdekte kalmıyor: sayfa uygulamayı indirmesin', () => {
  const grafik = {
    '/k/index.html': ['\0vite/modulepreload-polyfill.js', '/k/src/a.ts', '/k/src/lib/gorsel-karari.mjs', '/k/node_modules/react/index.js'],
    '/k/src/a.ts': ['\0vite/preload-helper.js'],
    '/k/node_modules/react/index.js': ['\0commonjsHelpers.js'],
  };
  const bol = paketBolucu('/k/index.html');
  const parca = (id) => bol(id, { getModuleInfo: (x) => ({ code: '', importedIds: grafik[x] ?? [], dynamicallyImportedIds: [] }) });
  assert.equal(parca('/k/src/a.ts'), 'cekirdek');
  assert.equal(parca('/k/node_modules/react/index.js'), 'react');
  for (const y of ['\0vite/preload-helper.js', '\0vite/modulepreload-polyfill.js', '\0commonjsHelpers.js']) assert.equal(parca(y), 'yardimcilar');
  assert.equal(parca('/k/src/lib/gorsel-karari.mjs'), 'gorsel-suzgeci');
  assert.equal(ortakGirisParcasi('C:\\k\\src\\lib\\gorsel-suzgeci.ts'), 'gorsel-suzgeci');
  assert.equal(ortakGirisParcasi('/k/src/lib/tarih.mjs'), null);
});

test('derleme çıktısı: sayfa var, haritada yok, react/supabase/çekirdek indirmiyor', (t) => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) return t.skip('dist yok');
  const h = fs.readFileSync(path.join(DIST, 'gorsel-kontrol.html'), 'utf8');
  assert.match(h, /noindex/);
  for (const d of fs.readdirSync(DIST).filter((x) => /^sitemap.*\.xml$/.test(x))) {
    assert.doesNotMatch(fs.readFileSync(path.join(DIST, d), 'utf8'), /gorsel-kontrol/);
  }
  assert.deepEqual(fs.readdirSync(DIST).filter((x) => x.endsWith('-test.html')), []);
  /* Statik ve dinamik bütün ağaç: tarayıcının indirebileceği her parça. */
  const gorulen = new Set();
  const kuyruk = [...h.matchAll(/\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
  while (kuyruk.length) {
    const ad = kuyruk.pop();
    if (gorulen.has(ad)) continue;
    gorulen.add(ad);
    const js = fs.readFileSync(path.join(DIST, 'assets', ad), 'utf8');
    for (const m of js.matchAll(/(?:from|import)\s*\(?\s*["']\.\/([^"']+\.js)["']/g)) kuyruk.push(m[1]);
  }
  assert.ok(gorulen.size >= 5, 'parça ağacı okunamadı');
  assert.deepEqual([...gorulen].filter((x) => /^(react|supabase|cekirdek|ikonlar)/.test(x)), []);
});
