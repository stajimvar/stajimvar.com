import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kulupSekmeBasligi, sekmeBasligi } from '../src/lib/sekme-basligi.mjs';

test('sekme başlığı: /agim, /mesajlar ve /cv kendi adıyla; öteki sayfalara karışmıyor', () => {
  assert.equal(sekmeBasligi('/agim/alanim'), 'Topluluk | StajımVar');
  assert.equal(sekmeBasligi('/mesajlar/biri'), 'Mesajlar | StajımVar');
  assert.equal(sekmeBasligi('/cv/'), 'Profilim | StajımVar');
  for (const yol of ['/', '/cv/yazdir', '/staj-ilanlari', '/agimda', '/topluluklarim']) assert.equal(sekmeBasligi(yol), null, yol);
});

test('kulüpler: listede genel başlık, kulüp sayfasında adı bilinince kulübün adı', () => {
  for (const yol of ['/topluluklar', '/topluluklar/', '/topluluklar/kulup-sinema']) assert.equal(sekmeBasligi(yol), 'Kulüpler | StajımVar', yol);
  assert.equal(kulupSekmeBasligi('Sinema'), 'Sinema kulübü | StajımVar');
  /* Ad okunmadan ya da kulüpten çıkınca listeyle aynı başlık. */
  assert.equal(kulupSekmeBasligi(undefined), sekmeBasligi('/topluluklar'));
  const sayfa = readFileSync(new URL('../src/components/sosyal/TopluluklarSayfasi.tsx', import.meta.url), 'utf8');
  assert.match(sayfa, /document\.title = kulupSekmeBasligi\(kulupAdi\);\s*return \(\) => \{\s*document\.title = kulupSekmeBasligi\(null\);/);
});
