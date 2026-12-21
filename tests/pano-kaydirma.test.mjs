/**
 * PANO KAYDIRMA (21 Aralık 2026): telefonda Ana sayfa ve Rehber panoları
 * parmakla kaydırılıyor; eşik ve yön kuralı tek yerde.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kaydirmaYonu, KAYDIRMA_ESIGI } from '../src/lib/pano-kaydirma.mjs';

test('eşik 40 px; sola kaydırma sonraki, sağa önceki', () => {
  assert.equal(KAYDIRMA_ESIGI, 40);
  assert.equal(kaydirmaYonu(-41, 0), 1);
  assert.equal(kaydirmaYonu(41, 0), -1);
  assert.equal(kaydirmaYonu(-40, 0), 0);
  assert.equal(kaydirmaYonu(30, 2), 0);
});

test('dikey baskın hareket slayt değiştirmiyor', () => {
  assert.equal(kaydirmaYonu(-60, 80), 0);
  assert.equal(kaydirmaYonu(60, -60), 0);
  assert.equal(kaydirmaYonu(-80, 60), 1);
  assert.equal(kaydirmaYonu(NaN, 0), 0);
});

test('iki pano da ortak hook ile, dikey kaydırma tarayıcıda (touch-pan-y)', () => {
  const hook = readFileSync(new URL('../src/components/usePanoKaydirma.ts', import.meta.url), 'utf8');
  assert.match(hook, /pointerType !== 'touch'/);
  assert.match(hook, /onClickCapture/);
  for (const yol of ['../src/components/anasayfa/AnaSayfaPanosu.tsx', '../src/components/RehberBannerPanosu.tsx']) {
    const kod = readFileSync(new URL(yol, import.meta.url), 'utf8');
    assert.match(kod, /usePanoKaydirma\(/, yol);
    assert.match(kod, /\{\.\.\.kaydirma\}\s+className="relative [^"]*touch-pan-y/, yol);
  }
});
