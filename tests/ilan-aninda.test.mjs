import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { ilanBellegiKur, ilanNiyetiniDinle, ondenYuklemeSerbest, TAZE_MS, DOKUNMA_BEKLEME_MS, FARE_BEKLEME_MS } from '../src/lib/ilan-bellek.ts';
import { ilanYolu } from '../src/lib/seo/metin.mjs';
import { onbellekAnahtariAdresi, kopyaKarari, saklamaBasligi, ILAN_BAYAT_SN, BELGE_ONBELLEGI } from '../src/lib/onbellek-politikasi.mjs';

/* İLAN SAYFASI ANINDA AÇILSIN (23 Aralık 2026). Ağ ve canlı veri yok. */
const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const A = { id: 'aaaaaaaa-1111-4222-8333-944444444444', title: 'A' };

/* Ara katman uzantısız içe aktarıyor; Node uzantı istiyor. */
registerHooks({
  resolve(belirtec, baglam, sonraki) {
    try {
      return sonraki(belirtec, baglam);
    } catch (hata) {
      if (hata?.code === 'ERR_MODULE_NOT_FOUND' && /^\.\.?\//.test(belirtec) && !/\.[cm]?[jt]sx?$/.test(belirtec)) {
        return sonraki(`${belirtec}.ts`, baglam);
      }
      throw hata;
    }
  },
});

/* ---------------------------------------------------------------- bellek */

test('bellek: katalog satırı ön bilgi, ayrıntı tam; aynı ilana dönüşte ikinci istek yok', async () => {
  let saat = 0;
  let istek = 0;
  const b = ilanBellegiKur({ simdi: () => saat, getir: async () => ({ ...A, title: `tam ${++istek}` }) });
  assert.equal(b.oku('aaaaaaaa'), null);
  b.onBilgiYaz([A]);
  assert.deepEqual(b.oku('aaaaaaaa'), { ilan: A, tam: false });
  await Promise.all([b.ayrinti('aaaaaaaa'), b.ayrinti('aaaaaaaa')]);
  assert.equal(istek, 1);
  assert.equal(b.oku('aaaaaaaa').tam, true);
  saat = TAZE_MS + 1;
  assert.equal(b.oku('aaaaaaaa').ilan.title, 'tam 1', 'eski ayrıntı beklemeden gösterilmeli');
  assert.equal((await b.ayrinti('aaaaaaaa')).title, 'tam 2', 'süresi geçen ayrıntı yeniden okunmalı');
});

test('bellek: yayından kalkan ilan ön bilgiyi siliyor; hata saklanmıyor; önek çakışması ön bilgi vermiyor', async () => {
  const kapali = ilanBellegiKur({ getir: async () => null });
  kapali.onBilgiYaz([A]);
  assert.equal(await kapali.ayrinti('aaaaaaaa'), null);
  assert.equal(kapali.oku('aaaaaaaa'), null);

  let n = 0;
  const hatali = ilanBellegiKur({ getir: async () => { if (n++ === 0) throw new Error('ağ'); return A; } });
  await assert.rejects(hatali.ayrinti('aaaaaaaa'));
  assert.equal((await hatali.ayrinti('aaaaaaaa')).id, A.id);

  const cift = ilanBellegiKur({ getir: async () => null });
  cift.onBilgiYaz([A, { ...A, id: 'aaaaaaaa-9999-4222-8333-944444444444' }]);
  assert.equal(cift.oku('aaaaaaaa'), null);
});

/* ----------------------------------------------------------------- niyet */

function sahne(serbest = () => true) {
  const d = {};
  const istekler = [];
  const birak = ilanNiyetiniDinle({
    kok: { addEventListener: (a, f) => { d[a] = f; }, removeEventListener: (a) => { delete d[a]; } },
    onekBul: (y) => y.split('-').pop(),
    getir: async (o) => { istekler.push(o); },
    serbest,
  });
  const olay = (ad, onek, ek = {}) => d[ad]({
    pointerType: 'touch', clientX: 0, clientY: 0, button: 0,
    target: { closest: () => (onek ? { getAttribute: () => `/ilan/x-${onek}` } : null) }, ...ek,
  });
  return { olay, istekler, birak, d };
}

test('niyet: duran dokunuş ister; kaydırma ve iptal istemez', async () => {
  const s = sahne();
  s.olay('pointerdown', 'bir');
  s.olay('pointermove', 'bir', { clientY: 30 });
  await bekle(DOKUNMA_BEKLEME_MS + 30);
  s.olay('pointerdown', 'iki');
  s.olay('pointercancel', 'iki');
  await bekle(DOKUNMA_BEKLEME_MS + 30);
  assert.deepEqual(s.istekler, []);
  s.olay('pointerdown', 'uc');
  await bekle(DOKUNMA_BEKLEME_MS + 30);
  assert.deepEqual(s.istekler, ['uc']);
  s.birak();
  assert.deepEqual(Object.keys(s.d), []);
});

test('niyet: fare listenin üstünden geçince tek istek; basınca beklemeden; veri tasarrufunda hiç', async () => {
  const fare = { pointerType: 'mouse' };
  const s = sahne();
  for (const o of ['a', 'b', 'c']) s.olay('pointerover', o, fare);
  await bekle(FARE_BEKLEME_MS + 40);
  assert.deepEqual(s.istekler, ['c']);
  s.olay('pointerdown', 'd', fare);
  assert.deepEqual(s.istekler, ['c', 'd']);
  s.olay('pointerdown', 'e', { ...fare, button: 1 });
  assert.equal(s.istekler.length, 2);

  const tasarruf = sahne(() => ondenYuklemeSerbest({ saveData: true }));
  tasarruf.olay('pointerdown', 'a', fare);
  assert.deepEqual(tasarruf.istekler, []);
  assert.equal(ondenYuklemeSerbest({ effectiveType: '4g' }), true);
  assert.equal(ondenYuklemeSerbest({ effectiveType: 'slow-2g' }), false);
});

/* ----------------------------------------------------------------- sayfa */

test('ilan sayfası: eksik satırla özet, metin, reklam çizilmiyor ve başvuru açılmıyor', () => {
  const s = oku('src/components/ListingPage.tsx');
  assert.match(s, /\{tam && \(editor \|\| ozet\.length > 0/);
  assert.match(s, /const reklamUygun = tam && /);
  assert.match(s, /const guncel = tam \? ilan : await ilanBellegi\.ayrinti\(idPrefix\)/);
  /* Düğmeler prop'u değil, tam satırı bekleyen sarmalayıcıyı çağırıyor. */
  assert.match(s, /onApply: basvuruyuAc,/);
  assert.match(s, /if \(guncel\) basvuruyuAc\(guncel\);/);
});

test('ilan ve özet aynı anda isteniyor', () => {
  assert.match(oku('src/lib/queries/index.ts'), /const \[\{ data, error \}, ozet\] = await Promise\.all\(\[/);
});

/* ----------------------------------------------------------------- kenar */

test('uzun pencere yalnız ilan sayfasında; anahtarda derleme kimliği', () => {
  assert.equal(kopyaKarari(3660, ILAN_BAYAT_SN), 'bayat');
  assert.equal(kopyaKarari(3661, ILAN_BAYAT_SN), 'yok');
  assert.equal(kopyaKarari(361), 'yok');
  assert.match(saklamaBasligi(ILAN_BAYAT_SN), /s-maxage=3660$/);
  const a = onbellekAnahtariAdresi('https://x.com/ilan/a?utm=1', 'd1');
  assert.notEqual(a, onbellekAnahtariAdresi('https://x.com/ilan/a?utm=1', 'd2'));
  assert.doesNotMatch(a, /utm/);
});

const ILAN = {
  id: '5805e24e-1111-4222-8333-944444444444', title: 'Yazılım Stajyeri',
  description: 'Ekibe destek olacak stajyer arıyoruz.', responsibilities: [], required_skills: [],
  posted_at: '2026-12-07T20:50:00Z', created_at: '2026-12-07T20:50:00Z', updated_at: '2026-12-08T10:00:00Z',
  city: 'İstanbul', country_code: 'TR', work_type: 'On-site', application_method: 'external',
  apply_url: 'https://ornek.com/1', companies: { name: 'Örnek A.Ş.', slug: 'ornek' },
};
const KABUK = '<!doctype html><html lang="tr"><head><title>S</title><meta name="description" content="" /><link rel="canonical" href="https://stajimvar.com/" /></head><body><div id="root"></div></body></html>';
const j = (v) => new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } });

/** Kendi önbelleği ve saati olan ara katman; her çağrı ayrı modül (ayrı yayın gibi). */
async function kenar(ad, { damga }) {
  const onbellek = kenar.onbellek;
  const { onRequest } = await import(`../functions/_middleware.ts?${ad}`);
  const durum = { ilanlar: [ILAN], kapanan: [], acik: 0, enCok: 0, istek: 0, varlik: [], statik: null };
  const git = async (adres = `https://stajimvar.com${ilanYolu(ILAN)}`, cerez = '') => {
    const eskiFetch = globalThis.fetch;
    const eskiCaches = globalThis.caches;
    globalThis.caches = {
      default: {
        match: async (r) => onbellek.get(r.url)?.clone(),
        put: async (r, c) => void onbellek.set(r.url, c),
        delete: async (r) => onbellek.delete(r.url),
      },
    };
    globalThis.fetch = async (u) => {
      durum.istek++;
      durum.enCok = Math.max(durum.enCok, ++durum.acik);
      await bekle(5);
      durum.acik--;
      if (/kapanan_ilan_hedefi/.test(u)) return j(durum.kapanan);
      if (/ilan_ozetleri|order=/.test(u)) return j([]);
      return j(durum.ilanlar);
    };
    const isler = [];
    try {
      const c = await onRequest({
        /* Request yapıcısı `cookie`yi atabildiği için gerekli alanlar düz nesneyle veriliyor. */
        request: cerez ? { url: adres, method: 'GET', headers: new Headers({ cookie: cerez }) } : new Request(adres),
        env: {
          SUPABASE_URL: 'https://ornek.supabase.co', SUPABASE_ANON_KEY: 'x',
          ASSETS: {
            fetch: async (r) => {
              const y = new URL(r.url).pathname;
              durum.varlik.push(y);
              if (y === '/_onrender/kabuk') return new Response(KABUK);
              if (y === '/_onrender/sehir-derleme.json' && damga) return j({ zaman: damga });
              if (y === '/404.html') return new Response('yok');
              return new Response('', { status: 404 });
            },
          },
        },
        next: async () => durum.statik?.() ?? new Response('', { status: 404 }),
        waitUntil: (i) => isler.push(i),
      });
      await c.text();
      await Promise.all(isler);
      return c;
    } finally {
      globalThis.fetch = eskiFetch;
      globalThis.caches = eskiCaches;
    }
  };
  return { git, durum };
}
const yaslandir = (sn) => {
  for (const c of kenar.onbellek.values()) c.headers.set('x-onbellek-yazilma', String(Date.now() - sn * 1000));
};

test('ara katman: üç okuma aynı anda; 30 dakikalık kopya anında; yeni yayın eski kopyayı görmüyor', async () => {
  kenar.onbellek = new Map();
  const k = await kenar('d1', { damga: 'd1' });
  const ilk = await k.git();
  assert.equal(ilk.status, 200);
  assert.equal(ilk.headers.get('x-onbellek'), 'MISS');
  assert.equal(k.durum.enCok, 3);
  assert.match([...kenar.onbellek.values()][0].headers.get('cache-control'), /s-maxage=3660/);
  yaslandir(1800);
  const bayat = await k.git();
  assert.equal(bayat.headers.get('x-onbellek'), 'HIT-BAYAT');
  assert.equal(bayat.headers.get('cache-control'), BELGE_ONBELLEGI);
  assert.equal((await k.git()).headers.get('x-onbellek'), 'HIT', 'arkada tazelenmiş olmalı');
  const yeni = await kenar('d2', { damga: 'd2' });
  assert.equal((await yeni.git()).headers.get('x-onbellek'), 'MISS');
});

test('ara katman: kapanan ilanın bayat kopyası ilk tazelemede siliniyor (301 ve 410)', async () => {
  for (const kapanan of [[{ il: 'İstanbul', city: 'İstanbul', country_code: 'TR' }], []]) {
    kenar.onbellek = new Map();
    const k = await kenar('d1', { damga: 'd1' });
    await k.git();
    yaslandir(600);
    k.durum.ilanlar = [];
    k.durum.kapanan = kapanan;
    assert.equal((await k.git()).headers.get('x-onbellek'), 'HIT-BAYAT');
    assert.equal(kenar.onbellek.size, 0);
    assert.equal((await k.git()).status, kapanan.length ? 301 : 410);
    assert.equal(kenar.onbellek.size, 0);
  }
});

test('ara katman: derleme kimliği okunamazsa pencere uzamıyor', async () => {
  kenar.onbellek = new Map();
  const k = await kenar('damgasiz', { damga: null });
  await k.git();
  assert.equal([...kenar.onbellek.values()][0].headers.get('cache-control'), BELGE_ONBELLEGI);
  yaslandir(600);
  assert.equal((await k.git()).headers.get('x-onbellek'), 'MISS');
});

/* --------------------------- öteki belge sayfaları: pencere 300 sn, 1 saat değil */

const sayfa = (durum = 200) => () => new Response('<html>sayfa</html>', { status: durum, headers: { 'content-type': 'text/html' } });
const SITE = 'https://stajimvar.com';

test('ana sayfa, rehber, bölüm: kopya 360 sn saklanıyor, bayatı anında gidiyor, yeni yayın görmüyor', async () => {
  for (const yol of ['/', '/rehber/staj-sigortasi', '/bolum/makine-muhendisligi']) {
    kenar.onbellek = new Map();
    const k = await kenar('b1', { damga: 'b1' });
    k.durum.statik = sayfa();
    assert.equal((await k.git(SITE + yol)).headers.get('x-onbellek'), 'MISS', yol);
    assert.match([...kenar.onbellek.values()][0].headers.get('cache-control'), /s-maxage=360$/);
    yaslandir(200);
    const bayat = await k.git(SITE + yol);
    assert.equal(bayat.headers.get('x-onbellek'), 'HIT-BAYAT', yol);
    assert.equal(bayat.headers.get('cache-control'), BELGE_ONBELLEGI);
    assert.equal((await k.git(SITE + yol)).headers.get('x-onbellek'), 'HIT');
    yaslandir(400);
    assert.equal((await k.git(SITE + yol)).headers.get('x-onbellek'), 'MISS', 'pencere 300 sn üstüne uzamış');
    const yeni = await kenar('b2', { damga: 'b2' });
    yeni.durum.statik = sayfa();
    assert.equal((await yeni.git(SITE + yol)).headers.get('x-onbellek'), 'MISS');
  }
});

test('şehir sayfası: aynı düzenek, 300 sn', async () => {
  kenar.onbellek = new Map();
  const k = await kenar('s1', { damga: 's1' });
  const adres = `${SITE}/staj-ilanlari/istanbul`;
  assert.equal((await k.git(adres)).status, 200);
  const [[anahtar, kopya]] = [...kenar.onbellek];
  assert.match(anahtar, /derleme=s1/);
  assert.match(kopya.headers.get('cache-control'), /s-maxage=360$/);
  yaslandir(200);
  assert.equal((await k.git(adres)).headers.get('x-onbellek'), 'HIT-BAYAT');
});

test('damga yoksa belge sayfası eski süresinde; 404 ve 500 saklanmıyor', async () => {
  kenar.onbellek = new Map();
  const k = await kenar('b-damgasiz', { damga: null });
  k.durum.statik = sayfa();
  await k.git(`${SITE}/`);
  assert.deepEqual([...kenar.onbellek.keys()], [`${SITE}/`]);
  assert.equal([...kenar.onbellek.values()][0].headers.get('cache-control'), BELGE_ONBELLEGI);
  for (const d of [404, 500]) {
    kenar.onbellek = new Map();
    const h = await kenar('b1', { damga: 'b1' });
    h.durum.statik = sayfa(d);
    await h.git(`${SITE}/rehber/yok`);
    assert.equal(kenar.onbellek.size, 0, String(d));
  }
});

test('uygulama bölümü ve sb- çerezli istek: ne saklanıyor ne damga okunuyor', async () => {
  for (const [yol, cerez] of [['/yonetim', ''], ['/cv', ''], ['/', 'sb-x-auth-token=1'], ['/rehber/a', 'a=1; sb-x=1']]) {
    kenar.onbellek = new Map();
    const k = await kenar(`u${yol}${cerez.length}`, { damga: 'u1' });
    k.durum.statik = sayfa();
    const c = await k.git(SITE + yol, cerez);
    assert.equal(c.headers.get('x-onbellek'), 'ATLANDI', yol);
    assert.equal(c.headers.get('cache-control'), 'private, no-store', yol);
    assert.equal(kenar.onbellek.size, 0, yol);
    assert.ok(!k.durum.varlik.includes('/_onrender/sehir-derleme.json'), yol);
  }
});
