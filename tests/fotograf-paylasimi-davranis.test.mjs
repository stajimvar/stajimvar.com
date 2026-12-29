/**
 * FOTOĞRAFLI PAYLAŞIM, YAZI KUTUSUNUN İÇİNDEN (28 Aralık 2026)
 *
 * Hata: fotoğraf ekranının formu yazı kutusunun formu içindeydi. Tarayıcı iç
 * formun `submit`ini dışarı vermiyor, React görmüyor, sayfa yenileniyordu.
 * Kaynak metni okuyan bir test bunu göremez; bu yüzden gerçek bileşen gerçek
 * tarayıcıda, yalnız sunucu taklit. Tarayıcı yoksa atlanıyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';

const KOK = path.resolve(import.meta.dirname, '..');
const SORU = 'Stajda öğrendiğin en işe yarar şey neydi?';
/* 1x1 PNG. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

const GIRIS = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { YaziPaylasimKutusu } from './src/components/sosyal/YaziPaylasimKutusu';
window.tamam = 0;
const Sayfa = () => {
  const [istek, setIstek] = React.useState(null);
  return <>
    <YaziPaylasimKutusu sade hazirMi paylasabilirMi soruIstegi={istek} kulupId={window.kulupId}
      onOnKosulEksik={() => {}} onTamamlandi={() => { window.tamam += 1; }} />
    <button onClick={() => setIstek({ soru: ${JSON.stringify(SORU)}, no: 1 })}>Cevapla</button>
  </>;
};
createRoot(document.getElementById('kok')).render(<Sayfa />);
`;

const TAKLIT = `
window.istekler = [];
const sorgu = (kayit) => {
  const s = new Proxy(() => {}, { get: (_, ad) => ad === 'then'
    ? (coz) => coz({ data: kayit ? [{ id: 'p1' }] : null, error: null })
    : (...a) => { if (ad === 'update') { window.istekler.push(['tur', a[0].tur]); kayit = true; } return s; } });
  return s;
};
export const supabase = {
  auth: { getUser: async () => ({ data: { user: null } }), getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
  from: () => sorgu(false),
  rpc: async (ad, g) => { window.istekler.push([ad, g]); return { data: [{ id: 'p1', author_id: 'y1' }], error: null }; },
  storage: { from: () => ({ upload: async () => { window.istekler.push(['dosya']); return { error: null }; } }) },
};
`;

let tarayici;
let kod;

test.before(async () => {
  for (const secenek of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try {
      tarayici = await chromium.launch(secenek);
      break;
    } catch {
      /* Sıradaki tarayıcı. */
    }
  }
  if (!tarayici) return;
  const esbuild = await import('esbuild');
  const sonuc = await (esbuild.build || esbuild.default.build)({
    stdin: { contents: GIRIS, resolveDir: KOK, loader: 'tsx' },
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    logLevel: 'silent',
    define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'taklit',
      setup(b) {
        b.onResolve({ filter: /\/supabase$/ }, () => ({ path: 'supabase', namespace: 'taklit' }));
        b.onResolve({ filter: /gorsel-suzgeci$/ }, () => ({ path: 'suzgec', namespace: 'taklit' }));
        b.onLoad({ filter: /.*/, namespace: 'taklit' }, ({ path: p }) => ({
          contents: p === 'supabase' ? TAKLIT : `export const gorselUygunsuzMu = async () => false; export const UYGUNSUZ_GORSEL_MESAJI = '';`,
        }));
      },
    }],
  });
  kod = sonuc.outputFiles[0].text;
});

test.after(() => tarayici?.close());

async function ac(t, kulupId) {
  if (!tarayici) {
    t.skip('tarayıcı kurulu değil');
    return null;
  }
  const p = await tarayici.newPage();
  t.after(() => p.close());
  p.setDefaultTimeout(8000);
  p.yukleme = 0;
  await p.route('**/*', (r) => {
    if (!r.request().isNavigationRequest()) return r.fulfill({ status: 404, body: '' });
    p.yukleme += 1;
    return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><div id="kok"></div>' });
  });
  await p.goto('http://localhost/');
  await p.evaluate((k) => { window.kulupId = k; }, kulupId);
  await p.addScriptTag({ content: kod });
  p.kutu = p.getByLabel('Yazı paylaş', { exact: true });
  p.aciklama = p.locator('#paylasim-aciklama');
  p.fotografSec = async () => {
    const [secici] = await Promise.all([
      p.waitForEvent('filechooser'),
      p.getByRole('button', { name: 'Fotoğraflı paylaşım: fotoğraf seç' }).click(),
    ]);
    await secici.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
    await p.getByText('1. fotoğraf').waitFor();
  };
  p.ekraniPaylas = () => p.locator('[data-fotograf-ekrani]').getByRole('button', { name: 'Paylaş', exact: true }).click();
  p.bitti = () => p.waitForFunction(() => window.tamam > 0);
  p.istekler = () => p.evaluate(() => window.istekler.filter(([ad]) => /^(tur|dosya|sosyal_)/.test(ad)));
  return p;
}

for (const kulupId of [undefined, 'k1']) {
  test(`yarım yazı fotoğrafa taşınıyor, TEK paylaşım gidiyor (${kulupId ? 'kulüp' : 'akış'})`, async (t) => {
    const p = await ac(t, kulupId);
    if (!p) return;
    await p.kutu.fill('Yarım yazı');
    await p.fotografSec();
    assert.equal(await p.aciklama.inputValue(), 'Yarım yazı');
    await p.ekraniPaylas();
    await p.bitti();
    const istekler = await p.istekler();
    assert.deepEqual(istekler.map(([ad]) => ad), [
      kulupId ? 'sosyal_kulup_paylasimi_baslat' : 'sosyal_paylasim_baslat', 'dosya', 'sosyal_paylasim_tamamla',
    ]);
    assert.equal(istekler[0][1].p_aciklama, 'Yarım yazı');
    if (kulupId) assert.equal(istekler[0][1].p_kulup, kulupId);
    assert.equal(await p.kutu.inputValue(), '');
    assert.equal(p.yukleme, 1, 'sayfa yenilenmemeli');
  });
}

test('vazgeçince yazı kutuda kalıyor, istek gitmiyor', async (t) => {
  const p = await ac(t);
  if (!p) return;
  await p.kutu.fill('Yarım yazı');
  await p.fotografSec();
  await p.getByRole('button', { name: 'Paylaşımdan vazgeç' }).click();
  assert.equal(await p.kutu.inputValue(), 'Yarım yazı');
  assert.deepEqual(await p.istekler(), []);
});

test('günün sorusu: ekranda alıntı kartı, metin soru + cevap; cevapsız gitmiyor', async (t) => {
  const p = await ac(t);
  if (!p) return;
  await p.getByRole('button', { name: 'Cevapla' }).click();
  await p.fotografSec();
  await p.locator('[data-fotograf-ekrani]').getByText(SORU).waitFor();
  await p.ekraniPaylas();
  await p.getByText('Soruya cevabını yaz, sonra paylaş.').waitFor();
  assert.deepEqual(await p.istekler(), []);
  await p.aciklama.fill('Sabır');
  await p.ekraniPaylas();
  await p.bitti();
  assert.equal((await p.istekler())[0][1].p_aciklama, `${SORU}\nSabır`);
  assert.equal(await p.getByText(SORU).count(), 0);
});

test('"Soru sor" + fotoğraf: ekrana tıklamak kutuyu kapatmıyor, tür gidiyor', async (t) => {
  const p = await ac(t);
  if (!p) return;
  await p.getByRole('button', { name: 'Soru sor' }).click();
  await p.fotografSec();
  await p.getByRole('heading', { name: 'Fotoğraf paylaş' }).click();
  await p.ekraniPaylas();
  await p.bitti();
  assert.deepEqual((await p.istekler())[1], ['tur', 'soru']);
  assert.equal(await p.kutu.getAttribute('placeholder'), 'Ne düşünüyorsun?');
});

/* 29 Aralık 2026, kullanıcı isteği: bilgisayarda yazı alanına tıklamak hiçbir şeyi oynatmıyor. */
test('geniş ekranda kutu sabit: tıklama, tür ve ilk harf kutuyu, düğmeleri ve altını oynatmıyor', async (t) => {
  const p = await ac(t);
  if (!p) return;
  const yerler = () => p.evaluate(() => [...document.querySelectorAll('form, form button, form textarea, form + button')]
    .map((e) => { const k = e.getBoundingClientRect(); return [k.x, k.y, k.width, k.height].join(' '); }));
  const paylas = p.getByRole('button', { name: 'Paylaş', exact: true });
  const ilk = await yerler();
  assert.equal(ilk.length, 7);
  await p.getByText('Alanındakiler ve bağlantıların görür.').waitFor();
  assert.equal(await paylas.isDisabled(), true);
  await p.kutu.click();
  assert.deepEqual(await yerler(), ilk);
  const soru = p.getByRole('button', { name: 'Soru sor' });
  await soru.click();
  assert.equal(await soru.getAttribute('aria-pressed'), 'true');
  assert.equal(await p.kutu.evaluate((e) => e === document.activeElement), true);
  assert.equal(await p.kutu.getAttribute('placeholder'), 'Sorunu yaz…');
  assert.deepEqual(await yerler(), ilk);
  await p.keyboard.type('a');
  assert.equal(await p.kutu.inputValue(), 'a');
  assert.equal(await paylas.isDisabled(), false);
});

test('telefonda kutu eskisi gibi: kapalıyken Paylaş yok, dokununca geliyor', async (t) => {
  const p = await ac(t);
  if (!p) return;
  await p.setViewportSize({ width: 390, height: 800 });
  const paylas = p.getByRole('button', { name: 'Paylaş', exact: true });
  await paylas.waitFor({ state: 'detached' });
  await p.kutu.click();
  await paylas.waitFor();
});
