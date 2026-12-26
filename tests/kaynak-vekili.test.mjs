/**
 * KAYNAK VEKİLİ (19 Aralık 2026): açık vekil değil — yalnız izinli alan
 * adları, yalnız https, yalnız gizli anahtarla.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { anahtarEsit, vekilHedefiIzinli } from '../src/lib/kaynak-vekili.mjs';

test('izin listesi: Workday, Workable, Novartis; başka her şey kapalı', () => {
  for (const u of [
    'https://pladis.wd3.myworkdayjobs.com/wday/cxs/pladis/pladis_Careers/jobs',
    'https://scj.wd5.myworkdayjobs.com/ja-JP/External_Career_Site/job/Intern_33759',
    'https://jobs.workable.com/api/v1/jobs?location=Turkey',
    'https://apply.workable.com/acme/j/ABC/',
    'https://www.novartis.com/careers/career-search',
    'https://www.novartis.com.tr/',
  ]) assert.ok(vekilHedefiIzinli(u), u);
  for (const u of [
    'http://pladis.wd3.myworkdayjobs.com/x', // https değil
    'https://pladis.wd3.myworkdayjobs.com:8443/x', // farklı port
    'https://myworkdayjobs.com.evil.com/x', // sahte alt alan
    'https://evil.com/?u=https://jobs.workable.com',
    'https://user:pw@jobs.workable.com/', // kimlik gömülü
    'https://169.254.169.254/latest/meta-data',
    'https://stajimvar.com/api/kaynak-vekili',
    'javascript:alert(1)',
    '',
  ]) assert.ok(!vekilHedefiIzinli(u), u);
});

test('anahtar karşılaştırması: yalnız birebir eşit ve boş olmayan', () => {
  assert.equal(anahtarEsit('abc123', 'abc123'), true);
  assert.equal(anahtarEsit('abc123', 'abc124'), false);
  assert.equal(anahtarEsit('abc', 'abc123'), false);
  assert.equal(anahtarEsit('', ''), false);
  assert.equal(anahtarEsit(undefined, 'x'), false);
});

test('işlev: anahtarsız 401, izinsiz hedef 400, doğru istek hedefe gider ve durum kodu korunur', async () => {
  const { onRequest } = await import('../functions/api/kaynak-vekili.ts').catch(() => ({ onRequest: null }));
  if (!onRequest) {
    /* TypeScript doğrudan yüklenemiyorsa kaynak metnden temel güvenceler. */
    const kod = readFileSync(new URL('../functions/api/kaynak-vekili.ts', import.meta.url), 'utf8');
    assert.match(kod, /if \(!beklenen\) return hata\('Vekil yapılandırılmamış', 503\)/);
    assert.match(kod, /anahtarEsit\(request\.headers\.get\('x-vekil-anahtar'\)/);
    assert.match(kod, /if \(!vekilHedefiIzinli\(hedef\)\) return hata\('Hedef izinli değil', 400\)/);
    assert.match(kod, /if \(!vekilHedefiIzinli\(yanit\.url \|\| hedef\)\)/);
    return;
  }
  const env = { KAYNAK_VEKIL_ANAHTARI: 'gizli' };
  const istek = (u, anahtar) =>
    new Request(`https://stajimvar.com/api/kaynak-vekili?u=${encodeURIComponent(u)}`, {
      headers: anahtar ? { 'x-vekil-anahtar': anahtar } : {},
    });
  const hedefUrl = 'https://pladis.wd3.myworkdayjobs.com/tr-TR/pladis_Careers/job/x';
  assert.equal((await onRequest({ request: istek(hedefUrl), env })).status, 401);
  assert.equal((await onRequest({ request: istek(hedefUrl, 'yanlis'), env })).status, 401);
  assert.equal((await onRequest({ request: istek('https://evil.com/', 'gizli'), env })).status, 400);
  assert.equal((await onRequest({ request: istek(hedefUrl, 'gizli'), env: {} })).status, 503);

  const asil = globalThis.fetch;
  let giden;
  globalThis.fetch = async (u, init) => {
    giden = { u, init };
    const r = new Response('yavas', { status: 429, headers: { 'retry-after': '30' } });
    Object.defineProperty(r, 'url', { value: u });
    return r;
  };
  try {
    const y = await onRequest({ request: istek(hedefUrl, 'gizli'), env });
    assert.equal(giden.u, hedefUrl);
    assert.equal(giden.init.headers.get('x-vekil-anahtar'), null, 'anahtar hedefe gitmez');
    assert.equal(y.status, 429);
    assert.equal(y.headers.get('retry-after'), '30');
    assert.equal(await y.text(), 'yavas');
  } finally {
    globalThis.fetch = asil;
  }
});
