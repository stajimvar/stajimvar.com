/** Fırsatlar süzgeci (25 Aralık 2026): web OpportunitiesPage'in eleme, sayım ve eski adres kuralları. */
import { firsata, type Firsat } from '../src/veri/firsat';
import { adresSuzgeci, BOS_SUZGEC, firsatlariSuz, kategoriAdetleri, konumMetni, panelSayisi, type FirsatSuzgeci } from '../src/veri/firsat-suzgeci';

jest.mock('expo-secure-store', () => ({}));

const SIMDI = new Date('2026-12-13T09:00:00Z');
const f = (id: string, ek: Record<string, unknown>): Firsat => firsata({ id, slug: id, title: id, organization_name: 'Kurum', source_url: '', status: 'published', ...ek });
const HEPSI = [
  f('kyk', { opportunity_type: 'kyk', countries: ['Türkiye'] }),
  f('burs', { opportunity_type: 'scholarship', cities: ['İzmir'], application_deadline: '2026-12-18' }),
  f('erasmus', { opportunity_type: 'international', countries: ['Almanya'], application_deadline: '2027-01-10', event_mode: 'online' }),
  f('yarisma', { opportunity_type: 'teknofest', event_mode: 'hybrid', short_description: 'Roket' }),
];
const suz = (d: Partial<FirsatSuzgeci>, kayitli: string[] = []) =>
  firsatlariSuz(HEPSI, { ...BOS_SUZGEC, ...d }, (id) => kayitli.includes(id), SIMDI).liste.map((x) => x.id).sort();

test('eleme: kategori, kaynak, gün, yer, bölge, katılım, kaydedilen, arama', () => {
  expect(suz({})).toHaveLength(4);
  expect(suz({ kategori: 'burslar' })).toEqual(['burs', 'kyk']);
  expect(suz({ kategori: 'burslar', kaynak: 'diger' })).toEqual(['burs']);
  expect(suz({ sonGun: '7' })).toEqual(['burs']);
  expect(suz({ sonGun: '30' })).toEqual(['burs', 'erasmus']);
  expect(suz({ sehir: ' izmir ' })).toEqual(['burs']);
  expect(suz({ bolge: 'yurtdisi' })).toEqual(['erasmus']);
  expect(suz({ bolge: 'turkiye' })).toEqual(['burs', 'kyk', 'yarisma']);
  expect(suz({ mod: 'cevrim-ici' })).toEqual(['erasmus', 'yarisma']);
  expect(suz({ mod: 'yuz-yuze' })).toEqual(['yarisma']);
  expect(suz({ kaydedilen: true }, ['kyk'])).toEqual(['kyk']);
  expect(suz({ query: 'roket' })).toEqual(['yarisma']);
});

test('sayılar gerçek: kaydı olmayan kategori yok; panel rozeti ekranda duran süzgeçleri saymıyor', () => {
  expect(kategoriAdetleri(HEPSI)).toEqual([{ id: 'burslar', adet: 2 }, { id: 'programlar', adet: 1 }, { id: 'yarismalar', adet: 1 }]);
  expect(panelSayisi({ ...BOS_SUZGEC, query: 'x', kategori: 'burslar', siralama: 'yeni', arsiv: true })).toBe(0);
  expect(panelSayisi({ ...BOS_SUZGEC, bolge: 'turkiye', sonGun: '7' })).toBe(2);
});

test('adres: web kategorileri aynen, eski kategori adresleri karşılığına, tanınmayan süzgeçsiz', () => {
  expect(adresSuzgeci('yarismalar')).toEqual({ kategori: 'yarismalar' });
  expect(adresSuzgeci('kyk')).toEqual({ kategori: 'burslar', kaynak: 'kyk' });
  expect(adresSuzgeci('yurt-disi')).toEqual({ bolge: 'yurtdisi' });
  expect(adresSuzgeci('uydurma')).toEqual({});
});

test('konum yalnız veriden: şehir, yoksa ülke, çoksa +N, hiçbiri yoksa satır yok', () => {
  expect(HEPSI.map(konumMetni)).toEqual(['Türkiye', 'İzmir', 'Almanya', null]);
  expect(konumMetni(f('x', { cities: ['A', 'B', 'C', 'D'] }))).toBe('A, B +2');
});
