import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { undiciIcHatasiMi, undiciKorumasiKur } from '../scripts/undici-koruma.mjs';

/* 47526694866 koşusundaki gerçek yığın (kısaltılmış). */
function undiciHatasi() {
  const h = new assert.AssertionError({ message: 'The expression evaluated to a falsy value', actual: false, expected: true, operator: '==' });
  h.stack = 'AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:\n' +
    '    at Parser.finish (node:internal/deps/undici/undici:6229:9)\n' +
    '    at TLSSocket.<anonymous> (node:internal/deps/undici/undici:6563:36)';
  return h;
}

test('yalnız undici iç doğrulama hatası tanınıyor', () => {
  assert.equal(undiciIcHatasiMi(undiciHatasi()), true);
  const baska = new assert.AssertionError({ message: 'x', actual: 1, expected: 2, operator: '==' });
  assert.equal(undiciIcHatasiMi(baska), false, 'undici dışı assert yutulmamalı');
  assert.equal(undiciIcHatasiMi(new TypeError('fetch failed')), false);
  assert.equal(undiciIcHatasiMi(null), false);
});

test('işleyici undici hatasını sayıp sürdürüyor, başka hatada 1 ile bitiriyor', () => {
  const yazilan = [];
  const kodlar = [];
  const k = undiciKorumasiKur({ yaz: (m) => yazilan.push(m), bitir: (c) => kodlar.push(c) });
  try {
    k.isleyici(undiciHatasi());
    assert.equal(k.yakalanan, 1);
    assert.deepEqual(kodlar, []);
    k.isleyici(new Error('gerçek hata'));
    assert.deepEqual(kodlar, [1]);
  } finally {
    k.kaldir();
  }
});

test('bağlantı kontrolü betikleri korumayı kuruyor ve özetine yazıyor', () => {
  const ilan = readFileSync(new URL('../scripts/ilan-baglanti-kontrol.mjs', import.meta.url), 'utf8');
  assert.match(ilan, /const undiciKorumasi = undiciKorumasiKur\(\);/);
  assert.match(ilan, /undici_ic_hatasi=\$\{undiciKorumasi\.yakalanan\}/);
  for (const f of ['isveren-kariyer-kontrol.mjs', 'isveren-baglanti-kontrol.mjs']) {
    assert.match(readFileSync(new URL(`../scripts/${f}`, import.meta.url), 'utf8'), /undiciKorumasiKur\(\);/, f);
  }
});
