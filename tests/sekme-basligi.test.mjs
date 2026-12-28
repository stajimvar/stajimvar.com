import test from 'node:test';
import assert from 'node:assert/strict';
import { sekmeBasligi } from '../src/lib/sekme-basligi.mjs';

test('sekme başlığı: /agim, /mesajlar ve /cv kendi adıyla; öteki sayfalara karışmıyor', () => {
  assert.equal(sekmeBasligi('/agim/alanim'), 'Topluluk | StajımVar');
  assert.equal(sekmeBasligi('/mesajlar/biri'), 'Mesajlar | StajımVar');
  assert.equal(sekmeBasligi('/cv/'), 'Profilim | StajımVar');
  for (const yol of ['/', '/cv/yazdir', '/staj-ilanlari', '/agimda']) assert.equal(sekmeBasligi(yol), null, yol);
});
