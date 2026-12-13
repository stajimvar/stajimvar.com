/**
 * HERMES UYUMU — ORTAK ARAMA, DÖNÜŞTÜRÜCÜ VE BAŞVURU MODÜLLERİ (mobil B3a, 12 Aralık 2026)
 *
 * Hermes'te Intl.DisplayNames yok (Pixel_8 yoklaması). global-preferences.mjs
 * onu modül yüklenirken kurduğu için aşağıdaki modüller mobilde açılışta
 * çöküyordu. Bu test aynı ortamı benzetiyor: DisplayNames silinir, modüller
 * yüklenir ve ülke/dil doğrulaması sabit ISO listesiyle çalışmalıdır.
 */
jest.mock('expo-secure-store', () => ({}));

const asil = Intl.DisplayNames;

beforeAll(() => {
  delete Intl.DisplayNames;
});
afterAll(() => {
  Intl.DisplayNames = asil;
});

test('DisplayNames yokken kayitli-arama, queries/mappers ve basvuru-gonder yükleniyor', () => {
  expect(typeof Intl.DisplayNames).toBe('undefined');
  jest.isolateModules(() => {
    const arama = require('../../src/lib/kayitli-arama.mjs');
    const donusturucu = require('../../src/lib/queries/mappers.ts');
    const basvuru = require('../../src/lib/basvuru-gonder.ts');
    expect(typeof arama.aramaEslesiyorMu).toBe('function');
    expect(typeof arama.ilaniNormalize).toBe('function');
    expect(typeof donusturucu.toInternshipListing).toBe('function');
    expect(typeof basvuru.basvuruGonder).toBe('function');
  });
});

test('DisplayNames yokken ülke ve dil doğrulaması sabit ISO listesiyle aynı kuralı uyguluyor', () => {
  jest.isolateModules(() => {
    const { normalizeCountryCode, normalizeLanguageCode } = require('../../src/lib/global-preferences.mjs');
    expect(normalizeCountryCode('tr')).toBe('TR');
    expect(normalizeCountryCode('DE')).toBe('DE');
    expect(normalizeCountryCode('XX')).toBeNull();
    expect(normalizeCountryCode('ZZ')).toBeNull();
    expect(normalizeCountryCode('EU')).toBeNull();
    expect(normalizeCountryCode('remote', { allowSpecial: true })).toBe('remote');
    expect(normalizeLanguageCode('tr-TR')).toBe('tr');
    expect(normalizeLanguageCode('qq')).toBeNull();
  });
});

test('DisplayNames yokken web dönüştürücüsü katalog satırını çeviriyor (ülke kodu dahil)', () => {
  jest.isolateModules(() => {
    const { toInternshipListing } = require('../../src/lib/queries/mappers.ts');
    const ilan = toInternshipListing({
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Deneme',
      city: 'Berlin',
      country_code: 'DE',
      companies: { name: 'Örnek' },
    });
    expect(ilan.title).toBe('Deneme');
    expect(ilan.companyName).toBe('Örnek');
  });
});

/* Mesajlar (mobil B6-4): mesaj-ekrani.mjs ve dayandığı tarih.mjs DisplayNames'siz yükleniyor ve biçimliyor. */
test('DisplayNames yokken mesaj ekranı kuralları yükleniyor ve tr-TR biçimliyor', () => {
  jest.isolateModules(() => {
    const m = require('../../src/lib/mesaj-ekrani.mjs');
    const simdi = new Date(2026, 11, 12, 15, 0);
    expect(m.gunAyraci(new Date(2026, 8, 6, 12, 0).toISOString(), simdi)).toBe('6 Eylül 2026');
    expect(m.gunAyraci(new Date(2026, 11, 12, 9, 0).toISOString(), simdi)).toBe('Bugün');
    expect(m.saatMetni(new Date(2026, 11, 12, 14, 5).toISOString())).toBe('14:05');
    expect(m.istekHakki(3, 3)).toBe(0);
  });
});
