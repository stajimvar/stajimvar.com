import test from 'node:test';
import assert from 'node:assert/strict';
import {
  oneCikanFirsatlar,
  ONE_CIKAN_FIRSAT_EN_FAZLA,
} from '../src/lib/one-cikan-firsatlar.mjs';

const simdi = new Date('2026-12-17T12:00:00Z');
const kayit = (id, ek = {}) => ({
  id,
  title: id,
  organizationLogoUrl: '/logo.png',
  verifiedAt: '2026-12-01',
  ...ek,
});

test('logosuz ya da doğrulanmamış kayıt şeride girmiyor', () => {
  const sonuc = oneCikanFirsatlar(
    [kayit('a'), kayit('b'), kayit('c'), kayit('logosuz', { organizationLogoUrl: undefined }), kayit('kaynaksiz', { verifiedAt: undefined })],
    simdi,
  );
  assert.deepEqual(sonuc.map((k) => k.id), ['a', 'b', 'c']);
});

test('üçten az aday varsa şerit çizilmiyor', () => {
  assert.deepEqual(oneCikanFirsatlar([kayit('a'), kayit('b')], simdi), []);
});

test('yaklaşan son tarih öne geçiyor, eşitlikte liste sırası korunuyor', () => {
  const sonuc = oneCikanFirsatlar(
    [kayit('ilk'), kayit('ikinci'), kayit('yakin', { applicationDeadline: '2026-12-31' }), kayit('dorduncu')],
    simdi,
  );
  assert.deepEqual(sonuc.map((k) => k.id), ['yakin', 'ilk', 'ikinci', 'dorduncu']);
});

test('en fazla sekiz kart', () => {
  const liste = Array.from({ length: 12 }, (_, i) => kayit(`k${i}`));
  assert.equal(oneCikanFirsatlar(liste, simdi).length, ONE_CIKAN_FIRSAT_EN_FAZLA);
});
