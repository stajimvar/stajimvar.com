import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { denetle, htmlYap, idempotencyAnahtari, metniCoz, YANIT_ADRESI } from '../scripts/tek-eposta.mjs';

/*
  TEK SEFERLİK E-POSTA: tek alıcı, girdiler komut satırına gömülmüyor,
  HTML kaçışlı, aynı e-posta için aynı idempotency anahtarı.
*/

test('denetim: tek geçerli alıcı, tek satır konu, makul metin', () => {
  const ok = { alici: 'eyup@example.com', konu: 'Hizmoo ilanı', metin: 'Merhaba, ilanınız hakkında yazıyoruz.' };
  assert.deepEqual(denetle(ok), []);
  assert.ok(denetle({ ...ok, alici: 'a@x.com, b@y.com' }).length, 'çoklu alıcı reddedilir');
  assert.ok(denetle({ ...ok, alici: 'a@x.com;b@y.com' }).length);
  assert.ok(denetle({ ...ok, alici: 'gecersiz' }).length);
  assert.ok(denetle({ ...ok, konu: 'a\nBcc: x@y.com' }).length, 'başlık enjeksiyonu reddedilir');
  assert.ok(denetle({ ...ok, metin: 'kısa' }).length);
});

test('metin ve HTML: \\n satır sonuna dönüyor, HTML kaçışlı', () => {
  assert.equal(metniCoz('a\\nb\\n\\nc'), 'a\nb\n\nc');
  const h = htmlYap('Merhaba <b>Eyüp</b>\nikinci satır\n\nYeni paragraf');
  assert.match(h, /&lt;b&gt;Eyüp&lt;\/b&gt;<br>ikinci satır<\/p>/);
  assert.equal((h.match(/<p /g) ?? []).length, 2);
});

test('idempotency: aynı e-posta aynı anahtar, farklı metin farklı anahtar', () => {
  const a = { alici: 'X@Example.com', konu: 'Konu', metin: 'Metin metin metin' };
  assert.equal(idempotencyAnahtari(a), idempotencyAnahtari({ ...a, alici: 'x@example.com' }));
  assert.notEqual(idempotencyAnahtari(a), idempotencyAnahtari({ ...a, metin: 'Başka metin metin' }));
});

test('workflow: yalnız elle, production ortamı, girdiler ortam değişkeniyle', () => {
  const w = readFileSync(new URL('../.github/workflows/tek-eposta.yml', import.meta.url), 'utf8');
  assert.match(w, /workflow_dispatch/);
  assert.doesNotMatch(w, /schedule:/);
  assert.match(w, /environment: production/);
  const run = w.slice(w.indexOf('run: |'));
  assert.doesNotMatch(run, /\$\{\{\s*inputs\./, 'girdiler run satırına gömülmemeli');
  assert.equal(YANIT_ADRESI, 'iletisim@stajimvar.com');
});
