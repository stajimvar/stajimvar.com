import test from 'node:test';
import assert from 'node:assert/strict';
import { firsatGruplari } from '../src/lib/firsat-gruplari.mjs';

const simdi = new Date('2026-12-28T09:00:00+03:00');
const k = (id, applicationDeadline) => ({ id, applicationDeadline });
const ozet = (liste) => firsatGruplari(liste, simdi).map((g) => [g.baslik, g.items.map((x) => x.id)]);

test('son 7 gün, sonra ay ay, tarihsiz en sonda', () => {
  assert.deepEqual(
    ozet([k('tarihsiz', null), k('subat', '2027-02-01'), k('ocak-son', '2027-01-05'), k('yedi', '2027-01-04'), k('bugun', '2026-12-28')]),
    [
      ['Son günler', ['bugun', 'yedi']],
      ['Ocak ayında bitenler', ['ocak-son']],
      ['Şubat ayında bitenler', ['subat']],
      ['Tarihi açıklanmayanlar', ['tarihsiz']],
    ],
  );
});

test('aynı gündekilerin sırası korunuyor, boş grup yok', () => {
  assert.deepEqual(ozet([k('b', '2027-03-01'), k('a', '2027-03-01')]), [['Mart ayında bitenler', ['b', 'a']]]);
  assert.deepEqual(ozet([]), []);
});

test('bir yıl ve ötesindeki ay yılıyla yazılıyor', () => {
  assert.deepEqual(ozet([k('x', '2027-11-30'), k('y', '2027-12-21')]).map(([b]) => b), [
    'Kasım ayında bitenler',
    'Aralık 2027 içinde bitenler',
  ]);
});
