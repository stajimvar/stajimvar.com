/** İlanlar kartının hapları, şirket şeridi ve istemci süzmesi (25 Aralık 2026). Sahte satır; ağ yok. */
import type { StudentProfile } from '../src/ortak/ortak';
import { ilanlariSuz, kartHaplari, seritSirketleri, uygunlukOlculebilir, type Suzgec } from '../src/veri/ilan-karti';
import { ilanOzeti, type KatalogSatiri } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const SIMDI = new Date('2026-12-25T09:00:00Z');
const ilan = (id: string, ek: Record<string, unknown> = {}) =>
  ilanOzeti({ id, title: 'Yazılım Stajyeri', city: 'İstanbul', il: 'İstanbul', country_code: 'TR', companies: { name: 'A' }, posted_at: '2026-12-01T00:00:00Z', ...ek } as KatalogSatiri);
const varsayilan: Suzgec = { bolge: 'tumu', sirketler: [], siralama: 'newest', ogrenci: null };
const idler = (l: Array<{ id: string }>) => l.map((i) => i.id);

test('haplar yalnız dolu alandan; sıra konum, çalışma, tür, son başvuru; yıl yalnız başka yılsa', () => {
  expect(kartHaplari(ilan('1'), SIMDI)).toEqual([{ simge: 'map-pin', metin: 'İstanbul' }]);
  const dolu = ilan('2', { work_type: 'Hybrid', ilan_tipi: 'staj', application_deadline: '2027-01-15' });
  expect(kartHaplari(dolu, SIMDI).map((h) => h.metin)).toEqual(['İstanbul', 'Hibrit', 'Staj', 'Son başvuru: 15 Oca 2027']);
  expect(kartHaplari(ilan('3', { application_deadline: '2026-12-30' }), SIMDI)[1].metin).toBe('Son başvuru: 30 Ara');
  /* Şehir boşsa metin ortak modülden (src/lib/sehir.ts); web kartı da aynısını yazıyor. */
  expect(kartHaplari(ilan('4', { city: null, il: null }), SIMDI)[0].metin).toBe('Konum belirtilmemiş');
  expect(kartHaplari(ilan('5', { city: 'Geneva', il: null, country_code: 'CH' }), SIMDI)[0].metin).toMatch(/, İsviçre$/);
});

test('mikro saniyeli Postgres damgası web kurallarının okuduğu ISO biçimine çevriliyor', () => {
  expect(ilan('1', { posted_at: '2026-12-11 22:30:00.123456+00' }).ham.postedAt).toBe('2026-12-11T22:30:00.123Z');
});

test('şirket şeridi: son 24 saatte ilanı olan önce, sonra çok ilanlı, sonra ad', () => {
  const l = [
    ilan('1', { companies: { name: 'Çok' } }), ilan('2', { companies: { name: 'Çok' } }),
    ilan('3', { companies: { name: 'Beta' } }), ilan('4', { companies: { name: 'Alfa' } }),
    ilan('5', { companies: { name: 'Yeni' }, posted_at: '2026-12-25T00:00:00Z' }),
  ];
  expect(seritSirketleri(l, SIMDI.getTime()).map((s) => [s.ad, s.adet])).toEqual([['Yeni', 1], ['Çok', 2], ['Alfa', 1], ['Beta', 1]]);
});

test('süzme: Yurtdışı konumu belirsiz ilanı saymıyor; şirket ve sıralama birlikte', () => {
  const l = [
    ilan('tr'), ilan('ch', { city: 'Geneva', il: null, country_code: 'CH', application_deadline: '2027-02-01' }),
    ilan('belirsiz', { city: null, il: null, country_code: null }),
    ilan('de', { city: 'Berlin', il: null, country_code: 'DE', companies: { name: 'B' }, application_deadline: '2027-01-01' }),
  ];
  expect(ilanlariSuz(l, varsayilan)).toBe(l);
  expect(idler(ilanlariSuz(l, { ...varsayilan, bolge: 'yurtdisi' }))).toEqual(['ch', 'de']);
  expect(idler(ilanlariSuz(l, { ...varsayilan, bolge: 'yurtdisi', siralama: 'deadline_asc' }))).toEqual(['de', 'ch']);
  expect(idler(ilanlariSuz(l, { ...varsayilan, sirketler: ['B'] }))).toEqual(['de']);
});

test('Senin İçin: uymayan ilan düşer; bölümü ve şehri olmayan profille ölçülemez', () => {
  const ogrenci = { id: 'o1', department: '', city: 'Ankara' } as StudentProfile;
  const l = [ilan('ist'), ilan('ank', { city: 'Ankara', il: 'Ankara' })];
  expect(idler(ilanlariSuz(l, { ...varsayilan, ogrenci }))).toEqual(['ank']);
  expect(uygunlukOlculebilir(ogrenci)).toBe(true);
  expect(uygunlukOlculebilir({ id: 'o1', department: '', city: '' } as StudentProfile)).toBe(false);
});
