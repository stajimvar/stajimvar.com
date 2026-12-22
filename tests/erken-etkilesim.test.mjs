/**
 * Sayfa erken bağlanıyor (23 Aralık 2026): ana paket küçüldü, rota parçası
 * HTML'den isteniyor, supabase kütüphanesi ilk çizimi tutmuyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ertelenenIstemci, oturumIziVar } from '../src/lib/ertelenen-istemci.mjs';
import { ilkIkonlar } from '../src/lib/paket-bolme.mjs';
import { ROTA_PARCALARI } from '../src/lib/rota-parcalari.mjs';
import { rotaBetigi, rotaDosyalari } from '../src/lib/seo/rota-onyukleme.mjs';

/** Supabase'e benzeyen sahte istemci: çağrı sırası `gunluk`te. */
function sahte() {
  const gunluk = [];
  const zincir = (iz) => ({
    select: (s) => zincir([...iz, `select:${s}`]),
    eq: (a, b) => zincir([...iz, `eq:${a}=${b}`]),
    then: (t) => {
      gunluk.push(`istek ${iz.join(' ')}`);
      return Promise.resolve({ data: iz, error: null }).then(t);
    },
  });
  const istemci = {
    ozel: 7,
    from(ad) {
      assert.equal(this, istemci, 'this kayboldu');
      return zincir([ad]);
    },
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (cb) => {
        gunluk.push('dinle');
        cb('INITIAL_SESSION');
        return { data: { subscription: { unsubscribe: () => gunluk.push('birak') } } };
      },
      signOut: async () => (gunluk.push('cikis'), { error: null }),
    },
    storage: { from: (k) => ({ upload: async (y) => ({ data: { path: `${k}/${y}` } }) }) },
    channel: (ad) => ({ ad, on() { return this; }, subscribe() { gunluk.push(`abone ${ad}`); return this; } }),
    removeChannel: async (k) => void gunluk.push(`kapat ${k.ad}`),
  };
  return { istemci, gunluk };
}
const bekle = () => new Promise((c) => setTimeout(c, 5));

test('kütüphane inmeden yapılan çağrılar kaybolmuyor, sonra doğrudan gidiyor', async () => {
  const { istemci: gercek, gunluk } = sahte();
  const e = ertelenenIstemci({ url: 'https://x' });
  const sorgu = e.istemci.from('listings').select('*').eq('id', 1);
  const beklenmeyen = e.istemci.from('gizli').select('*');
  const oturum = e.istemci.auth.getSession();
  const { data } = e.istemci.auth.onAuthStateChange(() => gunluk.push('olay'));
  void e.istemci.auth.signOut();
  await e.yukle(async () => gercek);
  await bekle();
  assert.deepEqual(gunluk, ['dinle', 'olay', 'cikis'], 'beklenmeyen sorgu istek attı ya da beklenmeyen çağrı kayboldu');
  assert.ok(beklenmeyen);
  assert.deepEqual((await sorgu).data, ['listings', 'select:*', 'eq:id=1']);
  assert.deepEqual(await oturum, { data: { session: null } });
  data.subscription.unsubscribe();
  await bekle();
  assert.equal(gunluk.at(-1), 'birak');
  assert.equal(e.istemci.ozel, 7);
  assert.deepEqual((await e.istemci.from('b').select('c')).data, ['b', 'select:c']);
});

test('erken açılan kanal sonradan kapatılabiliyor; dosya adresi eşzamanlı', async () => {
  const { istemci: gercek, gunluk } = sahte();
  const e = ertelenenIstemci({ url: 'https://x' });
  const kanal = e.istemci.channel('a').on('x', {}, () => {}).subscribe();
  const yukleme = e.istemci.storage.from('logos').upload('1.png');
  assert.equal(e.istemci.storage.from('logos').getPublicUrl('a b.png').data.publicUrl, 'https://x/storage/v1/object/public/logos/a%20b.png');
  await e.yukle(async () => gercek);
  assert.deepEqual(await yukleme, { data: { path: 'logos/1.png' } });
  await e.istemci.removeChannel(kanal);
  assert.deepEqual(gunluk, ['abone a', 'kapat a']);
});

test('kütüphane inemezse bekleyen çağrı düşüyor, sonraki deneme yüklüyor', async () => {
  const { istemci: gercek } = sahte();
  const e = ertelenenIstemci({ url: 'https://x' });
  const sorgu = e.istemci.from('a').select('b').then((x) => x, (h) => h.message);
  await assert.rejects(e.yukle(async () => { throw new Error('ağ'); }), /ağ/);
  assert.equal(await sorgu, 'ağ');
  await e.yukle(async () => gercek);
  assert.deepEqual((await e.istemci.from('a').select('b')).data, ['a', 'select:b']);
});

test('yükleme düştükten sonraki ilk çağrı yeniden yüklüyor; abonelik saklanıyor', async () => {
  const { istemci: gercek, gunluk } = sahte();
  const e = ertelenenIstemci({ url: 'https://x' });
  let deneme = 0;
  const { data } = e.istemci.auth.onAuthStateChange(() => gunluk.push('olay'));
  const kanal = e.istemci.channel('a').on('x', {}, () => {}).subscribe();
  const siradaki = [e.istemci.auth.getSession(), e.istemci.auth.signOut()].map((s) => s.then(() => 'oldu', (h) => h.message));
  const kur = async () => {
    deneme += 1;
    await bekle();
    if (deneme < 3) throw new Error(`ağ ${deneme}`);
    return gercek;
  };
  await assert.rejects(e.yukle(kur), /ağ 1/);
  assert.deepEqual(await Promise.all(siradaki), ['ağ 1', 'ağ 1']);
  await bekle();
  assert.equal(deneme, 1, 'düşen çağrılar kendiliğinden yeni deneme başlattı');

  const ikinci = await Promise.all([e.istemci.auth.signOut(), e.istemci.from('a').select('b')].map((s) => s.then(() => 'oldu', (h) => h.message)));
  assert.deepEqual(ikinci, ['ağ 2', 'ağ 2'], 'çağrı asılı kaldı ya da reddedilmedi');
  assert.equal(deneme, 2, 'aynı anda birden çok deneme');
  assert.deepEqual(gunluk, []);

  assert.deepEqual(await e.istemci.auth.signOut(), { error: null });
  assert.equal(deneme, 3);
  await bekle();
  assert.deepEqual([...gunluk].sort(), ['abone a', 'cikis', 'dinle', 'olay'], 'abonelik kayboldu ya da iki kez kuruldu');
  data.subscription.unsubscribe();
  await e.istemci.removeChannel(kanal);
  await bekle();
  assert.deepEqual(gunluk.slice(-2).sort(), ['birak', 'kapat a']);
});

test('düşen yüklemeden sonra bırakılan abonelik sonradan canlanmıyor', async () => {
  const { istemci: gercek, gunluk } = sahte();
  const e = ertelenenIstemci({ url: 'https://x' });
  let ilk = true;
  const { data } = e.istemci.auth.onAuthStateChange(() => {});
  await assert.rejects(e.yukle(async () => { if (ilk) { ilk = false; throw new Error('ağ'); } return gercek; }));
  data.subscription.unsubscribe();
  await e.istemci.auth.getSession();
  await bekle();
  assert.deepEqual(gunluk, ['dinle', 'birak']);
});

test('oturum izi: kayıtlı oturum ve giriş dönüşü çizimden önce istemciyi bekletiyor', () => {
  const yok = () => ['stajimvar:cerez-rizasi'];
  assert.equal(oturumIziVar({ search: '?q=kod&sektor=code', hash: '' }, yok), false);
  assert.equal(oturumIziVar({ search: '', hash: '' }, () => ['sb-abc-auth-token.0']), true);
  for (const [search, hash] of [['?code=1', ''], ['', '#access_token=1'], ['?type=x&token_hash=1', ''], ['', '#error=x']]) {
    assert.equal(oturumIziVar({ search, hash }, yok), true, search + hash);
  }
  assert.equal(oturumIziVar({ search: '', hash: '' }, () => { throw new Error('kapalı'); }), true);
  const main = fs.readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.match(main, /if \(oturumIziVar\([^;]*bekle\.push\(istemci\)/);
  assert.match(main, /Promise\.allSettled\(bekle\)\.then\(ciz\)/, 'parça inemezse sayfa hiç çizilmez');
});

test('rota dosyaları: parçanın bağımlılıkları var, ana pakettekiler yok; eksik parça derlemeyi durduruyor', () => {
  const icerik = { 'index-aaaaaaaa.js': 'import{a}from"./ortak-aaaaaaaa.js";', 'ortak-aaaaaaaa.js': '', 'yan-aaaaaaaa.js': '' };
  for (const m of new Set(ROTA_PARCALARI.flatMap((r) => r.moduller))) {
    icerik[`${m}-aaaaaaaa.js`] = 'import{b as c}from"./yan-aaaaaaaa.js";import"./ortak-aaaaaaaa.js";const x=()=>import("./gec-aaaaaaaa.js")';
  }
  const r = rotaDosyalari(Object.keys(icerik), (ad) => icerik[ad], ['index-aaaaaaaa.js']);
  assert.deepEqual(r[0], { desen: '^/$', dosyalar: ['AnaSayfaVitrini-aaaaaaaa.js', 'yan-aaaaaaaa.js'] });
  assert.throws(() => rotaDosyalari(['index-aaaaaaaa.js'], () => '', []), /rota parçası bulunamadı/);
});

function calistir(betik, yol, anahtarlar = {}) {
  const eklenen = [];
  const kod = betik.slice(betik.indexOf('>') + 1, betik.lastIndexOf('<'));
  vm.runInNewContext(kod, {
    location: { pathname: yol },
    localStorage: anahtarlar,
    document: { createElement: () => ({}), head: { appendChild: (e) => eklenen.push(e.href) } },
  });
  return eklenen;
}

test('önyükleme betiği yalnız bulunulan adresin parçasını istiyor; oturum varsa istemciyi de', () => {
  const b = rotaBetigi([{ desen: '^/$', dosyalar: ['a.js'] }, { desen: '^/ilan/', dosyalar: ['b.js'] }], ['s.js']);
  assert.deepEqual(calistir(b, '/'), ['/assets/a.js']);
  assert.deepEqual(calistir(b, '/ilan/x'), ['/assets/b.js']);
  assert.deepEqual(calistir(b, '/cv', { 'sb-x-auth-token': '1' }), ['/assets/s.js']);
});

test('ilk ekran ikonları: yalnız adıyla içe aktarılanlar', () => {
  const K = '/k/node_modules/lucide-react/dist/esm/';
  const g = {
    '/k/a.tsx': { code: 'import { Bell, X as Kapat } from "lucide-react";', importedIds: [`${K}lucide-react.js`] },
    [`${K}lucide-react.js`]: {
      code: "export { default as Bell, default as BellIcon } from './icons/bell.js';\nexport { default as X } from './icons/x.js';\nexport { default as Zap } from './icons/zap.js';",
      importedIds: ['bell', 'x', 'zap'].map((i) => `${K}icons/${i}.js`),
    },
  };
  assert.deepEqual([...ilkIkonlar(['/k/a.tsx'], (i) => g[i] ?? null)], [`${K}icons/bell.js`, `${K}icons/x.js`]);
  assert.equal(ilkIkonlar([], () => null), null);
});

const DIST = path.join(import.meta.dirname, '..', 'dist');
test('dist: ana paket supabase, ilan listesi ve öteki ikonları taşımıyor; betik stilden önce', { skip: !fs.existsSync(path.join(DIST, '_onrender', 'kabuk.html')) }, () => {
  for (const ad of ['index.html', '_onrender/kabuk.html']) {
    const h = fs.readFileSync(path.join(DIST, ad), 'utf8');
    const ilk = [...h.matchAll(/<(?:script type="module"|link rel="modulepreload")[^>]*"\/assets\/([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ilk.length >= 3, `${ad}: ana paket bulunamadı`);
    for (const d of ilk) assert.doesNotMatch(d, /^(supabase|Matched|ikonlar-diger)/, `${ad}: ${d}`);
    const bas = h.indexOf('<script>(function(){var l=[];');
    assert.ok(bas > 0, `${ad}: rota önyüklemesi yok`);
    const betik = h.slice(bas, h.indexOf('</script>', bas) + 9);
    assert.ok(h.indexOf(betik) < h.indexOf('<link rel="stylesheet"'), `${ad}: betik stil dosyasını bekliyor`);
    for (const [yol, modul] of [['/', 'AnaSayfaVitrini'], ['/staj-ilanlari', 'MatchedInternshipsView'], ['/ilan/x', 'ListingPage']]) {
      const l = calistir(betik, yol);
      assert.ok(l.some((d) => d.includes(`/${modul}-`)), `${yol}: ${modul} istenmiyor`);
      for (const d of l) assert.ok(fs.existsSync(path.join(DIST, d)), d);
      assert.equal(new Set(l).size, l.length);
    }
  }
  for (const ad of ['index.html', 'staj-ilanlari.html', 'firsatlar.html']) {
    const h = fs.readFileSync(path.join(DIST, ad), 'utf8');
    const kok = h.slice(h.indexOf('id="root"'));
    /* Bağlanmadan önceki dokunuş kaybolmuyor: ön render gövdesinde her şey gerçek bağlantı. */
    assert.doesNotMatch(kok, /<button|<a (?![^>]*href=)/, ad);
  }
});
