import test from 'node:test';
import assert from 'node:assert/strict';
import { EN_FAZLA_BOLUM_CIPI, ilanBilgileri } from '../src/lib/ilan-bilgi-cipleri.mjs';

const YOK = [{ etiket: 'Çalışma şekli', deger: 'kaynakta yok', yok: true }];
const metinler = (s) => s.cipler.map((c) => c.metin);

test('hiçbir şey bilinmiyorsa çip yok, hepsi tek satırda', () => {
  const s = ilanBilgileri({}, { serit: YOK });
  assert.deepEqual(s.cipler, []);
  assert.deepEqual(s.yazmayanlar, ['şehir', 'son başvuru tarihi', 'ücret', 'çalışma şekli', 'süre', 'zorunlu staj']);
  assert.deepEqual(ilanBilgileri(null), { cipler: [], yazmayanlar: [] });
});

test('bir alan ya çip ya "yazmayanlar": ikisi birden değil', () => {
  const s = ilanBilgileri(
    { city: 'İstanbul' },
    {
      serit: [{ etiket: 'Çalışma şekli', deger: 'Hibrit', yok: false }],
      sonBasvuru: '3 Ocak 2027',
      ucret: 'Ücretsiz',
      sure: '3 ay',
      stajTuru: [{ etiket: 'Zorunlu staj', deger: 'Kabul edilmiyor' }],
      sigorta: 'Sigorta yok',
    },
  );
  assert.deepEqual(metinler(s), ['Hibrit', 'Süre: 3 ay', 'Ücretsiz', 'Zorunlu staj: Kabul edilmiyor', 'Sigorta yok']);
  assert.deepEqual(s.yazmayanlar, []);
});

test('editörün metinde okuduğu bilgi de "yazıyor" sayılıyor; ilanın kendi alanı önde', () => {
  const editor = { ucret: 'ucretli', zorunluStaj: 'uygun', sonBasvuru: '2027-01-03', bolumler: [{ yol: '/bolum/a', ad: 'A' }] };
  const s = ilanBilgileri({ city: 'Ankara' }, { serit: YOK, editor, bolumler: [{ yol: '/bolum/a', ad: 'A' }] });
  assert.deepEqual(metinler(s), ['Ücretli', 'Zorunlu staj: Uygun', 'A']);
  assert.deepEqual(s.yazmayanlar, ['çalışma şekli', 'süre']);
  assert.equal(metinler(ilanBilgileri({}, { editor, ucret: '15.000 TL' }))[0], '15.000 TL');
});

test('alan boş ama metinde yazıyorsa "yazmıyor" denmiyor', () => {
  const s = (description) => ilanBilgileri({ city: 'İzmir', description }, { serit: YOK }).yazmayanlar;
  assert.deepEqual(s('9 ay sürecek staj. Aylık ücret ödeniyor, ofisten çalışılıyor.'), ['son başvuru tarihi', 'zorunlu staj']);
  assert.deepEqual(s('Zorunlu stajını yapacak öğrenciler; başvurular 5 Ocak’a kadar.'), ['ücret', 'çalışma şekli', 'süre']);
});

test('bölüm çipi sınırlı', () => {
  const bolumler = Array.from({ length: 9 }, (_, i) => ({ yol: `/bolum/${i}`, ad: `B${i}` }));
  assert.equal(ilanBilgileri({}, { bolumler }).cipler.length, EN_FAZLA_BOLUM_CIPI);
});
