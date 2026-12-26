import test from 'node:test';
import assert from 'node:assert/strict';
import { googleTakvimAdresi, icsMetni, sonBasvuruEtkinligi } from '../src/lib/takvim-etkinligi.mjs';

const SIMDI = new Date('2026-12-23T09:00:00Z');
const ilan = (applicationDeadline, ek = {}) => ({ id: '1db9b3ef-93e6-4ab4-bb6a-e8d691e34adc', title: 'Veri Stajyeri', companyName: 'Örnek A.Ş.', applicationDeadline, ...ek });

test('tarihsiz, bozuk ve geçmiş ilanda etkinlik yok; bugün var', () => {
  for (const t of ['', null, undefined, 'yakında', '2026-12-22']) assert.equal(sonBasvuruEtkinligi(ilan(t), SIMDI), null, String(t));
  assert.ok(sonBasvuruEtkinligi(ilan('2026-12-23'), SIMDI));
  /* UTC'de hâlâ 23 Aralık, İstanbul'da 24. */
  assert.equal(sonBasvuruEtkinligi(ilan('2026-12-23'), new Date('2026-12-23T21:30:00Z')), null);
});

test('tüm gün: bitiş ertesi gün, yıl sonunda da; saatli değer İstanbul günü', () => {
  const e = sonBasvuruEtkinligi(ilan('2026-12-31'), SIMDI);
  assert.deepEqual([e.baslangic, e.bitis], ['20261231', '20270101']);
  assert.equal(sonBasvuruEtkinligi(ilan('2026-12-30T22:00:00Z'), SIMDI).baslangic, '20261231');
});

test('Google bağlantısı', () => {
  const u = new URL(googleTakvimAdresi(sonBasvuruEtkinligi(ilan('2026-12-31'), SIMDI)));
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(u.searchParams.get('text'), 'Son başvuru: Veri Stajyeri - Örnek A.Ş.');
  assert.equal(u.searchParams.get('dates'), '20261231/20270101');
  assert.match(u.searchParams.get('details'), /^https:\/\/stajimvar\.com\/ilan\/veri-stajyeri-/);
});

test('.ics: kaçış, CRLF, 75 baytlık satır', () => {
  const e = sonBasvuruEtkinligi(ilan('2026-12-31', { title: `Satış, Pazarlama; A\\B\nStajyeri ${'ğ'.repeat(60)}` }), SIMDI);
  const metin = icsMetni(e, SIMDI);
  assert.doesNotMatch(metin, /[^\r]\n/);
  for (const s of metin.split('\r\n')) assert.ok(Buffer.byteLength(s) <= 75, s);
  const duz = metin.replace(/\r\n /g, '');
  assert.ok(duz.includes('SUMMARY:Son başvuru: Satış\\, Pazarlama\\; A\\\\B\\nStajyeri ğ'));
  assert.match(duz, /DTSTAMP:20261223T090000Z\r\nDTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n/);
});
