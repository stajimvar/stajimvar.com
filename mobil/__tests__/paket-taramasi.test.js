/**
 * Paket taraması (mobil B2b): gerçek anahtar biçimini yakalıyor, denetim
 * kodumuzdaki metinlere yanlış alarm vermiyor. Sahte değerler çalışma
 * anında birleştiriliyor; bu dosya taramanın dışında (__tests__).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

/* .mjs, jest.config.js'teki aynı Babel dönüştürücüsüyle yükleniyor. */
const { tara } = require('../scripts/paket-taramasi.mjs');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (rol) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: rol, iss: 'supabase' })}.${'z'.repeat(30)}`;

test('gerçek biçimdeki servis anahtarı yakalanıyor', () => {
  expect(tara(`x="${['sb', 'secret', 'A1b2C3d4E5f6G7h8I9j0K1'].join('_')}"`)).toContain('sb_secret anahtarı');
  expect(tara(`const k="${jwt('service_role')}"`)).toContain('service_role JWT');
});

test('denetim kodunun kendisi yanlış alarm vermiyor', () => {
  for (const dosya of ['../src/veri/ayar.ts', '../scripts/paket-taramasi.mjs', '../src/veri/maskele.ts']) {
    const icerik = readFileSync(join(__dirname, dosya), 'utf8');
    expect([dosya, tara(icerik)]).toEqual([dosya, []]);
  }
});

test('publishable anahtar temiz; yayın paketinde JWT, yerel adres ve test e-postası yakalanıyor', () => {
  expect(tara(`k="${['sb', 'publishable', 'abcdefghij1234567890'].join('_')}"`, { yayin: true })).toEqual([]);
  expect(tara(`k="${jwt('anon')}"`, { yayin: false })).toEqual([]);
  expect(tara(`k="${jwt('anon')}"`, { yayin: true })).toEqual(['JWT (rol: anon)']);
  expect(tara('u="http://10.0.2.2:54321"', { yayin: true })).toEqual(['yerel değer: 10.0.2.2:54321']);
  expect(tara('e="kisi@test.local"', { yayin: true })).toEqual(['yerel değer: @test.local']);
  expect(tara('u="http://10.0.2.2:54321"', { yayin: false })).toEqual([]);
});

test('boşluklu başlıklı JWT (eyAi…) de çözülüp yakalanıyor', () => {
  const b = (o) => Buffer.from(o).toString('base64url');
  const bosluklu = `${b('{ "alg": "HS256" }')}.${b('{ "role": "service_role" }')}.${'q'.repeat(30)}`;
  expect(bosluklu.startsWith('eyAi')).toBe(true);
  expect(tara(`k="${bosluklu}"`)).toContain('service_role JWT');
});
