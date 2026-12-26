/** Okul, bölüm, şehir önerileri (26 Aralık 2026): web'in listeleri ve arama kuralı. */
import { ONERI_SINIRI, onerileriBul } from '../src/bilesenler/OneriliAlan';
import { DUNYA_UNIVERSITELERI, OKUL_BOLUMLERI, okulOnerileri, okulaGoreBolumler, okulBolumUyarisi, TR_CITIES, TR_DEPARTMENTS, TR_UNIVERSITIES } from '../src/ortak/ortak';

test('Türkçe harf katlaması; baştan eşleşen önce; en çok altı', () => {
  expect(onerileriBul('izm', TR_CITIES)).toEqual(['İzmir']);
  expect(onerileriBul('SANLI', TR_CITIES)).toEqual(['Şanlıurfa']);
  expect(onerileriBul('van', ['Divan', 'Van'])).toEqual(['Van', 'Divan']);
  expect(onerileriBul('universite', TR_UNIVERSITIES)).toHaveLength(ONERI_SINIRI);
  expect(onerileriBul('hukuk', TR_DEPARTMENTS)).toContain('Hukuk');
  expect(onerileriBul('zzz', TR_CITIES)).toEqual([]);
});

test('okul önerisi: önce Türkiye, sonra dünya', () => {
  expect(okulOnerileri('', DUNYA_UNIVERSITELERI, ONERI_SINIRI)).toEqual(TR_UNIVERSITIES.slice(0, ONERI_SINIRI));
  expect(okulOnerileri('bristol', DUNYA_UNIVERSITELERI, ONERI_SINIRI)).toContain('University of Bristol');
  expect(okulOnerileri('odtü', DUNYA_UNIVERSITELERI, ONERI_SINIRI)[0]).toBe('Orta Doğu Teknik Üniversitesi');
  expect(okulOnerileri('seks okulu', DUNYA_UNIVERSITELERI, ONERI_SINIRI)).toEqual([]);
});

test('bölümde önce okulun programları; "Hukukk" için web uyarısı', () => {
  const okul = TR_UNIVERSITIES.find((u) => okulBolumUyarisi(OKUL_BOLUMLERI, u, 'Hukukk')) as string;
  expect(okul).toBeTruthy();
  expect(okulBolumUyarisi(OKUL_BOLUMLERI, okul, 'Hukukk')).toContain('“Hukukk”');
  expect(okulaGoreBolumler(OKUL_BOLUMLERI, okul, TR_DEPARTMENTS)[0]).not.toBe(okulaGoreBolumler(OKUL_BOLUMLERI, 'yok', TR_DEPARTMENTS)[0]);
  expect(okulaGoreBolumler(OKUL_BOLUMLERI, 'Yurt Dışı Okulu', TR_DEPARTMENTS)).toEqual(TR_DEPARTMENTS);
});
