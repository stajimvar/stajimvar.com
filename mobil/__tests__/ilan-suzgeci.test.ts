/** İlanlar süzgeç paneli: web `gecer` kuralları ve seçenek sayıları. Ağ yok. */
import { ilanOzeti } from '../src/veri/katalog';
import { acikSuzgecSayisi, BOS_SECIM, bolumeGoreDiz, panelSecenekleri, panelSuz, sektorleriOku } from '../src/veri/ilan-suzgeci';

jest.mock('expo-secure-store', () => ({}));

const satir = (id: string, ek: Record<string, unknown> = {}) =>
  ilanOzeti({ id, title: `İlan ${id}`, country_code: 'TR', city: 'İstanbul', work_type: 'On-site', posted_at: '2020-01-01T00:00:00Z', companies: { name: 'A' }, ...ek } as never);
const ilanlar = [
  satir('1', { ilan_tipi: 'staj', alan_idleri: ['s1'], mandatory_staj_accepted: true, title: 'Hukuk Stajyeri', description: 'Hukuk fakültesi öğrencisi aranıyor.' }),
  satir('2', { city: 'Turkey - Ankara', work_type: 'Remote', is_paid: true, posted_at: new Date().toISOString(), companies: { name: 'B' }, description: 'Makine mühendisliği öğrencisi.' }),
  satir('3', { city: null, alan_idleri: ['s1', 's2'], companies: { name: 'B' } }),
  satir('4', { country_code: 'DE', city: 'Berlin' }),
];
const idler = (p: Partial<typeof BOS_SECIM>, sirketler: string[] = []) => panelSuz(ilanlar, { ...BOS_SECIM, ...p }, sirketler).map((i) => i.id);

test('süzgeçler web kurallarıyla eliyor', () => {
  expect(idler({})).toEqual(['1', '2', '3', '4']);
  expect(idler({ il: 'Ankara' })).toEqual(['2']);
  expect(idler({ ulke: 'DE' })).toEqual(['4']);
  expect(idler({ alanlar: ['s2'] })).toEqual(['3']);
  expect(idler({ calisma: ['Remote'] })).toEqual(['2']);
  /* Türü olmayan ilan "Sınıflandırılmadı"; staj sayılmıyor. */
  expect(idler({ tipler: ['staj'] })).toEqual(['1']);
  expect(idler({ tipler: ['siniflandirilmadi'] })).toEqual(['2', '3', '4']);
  expect(idler({ gun: '7' })).toEqual(['2']);
  expect(idler({ zorunlu: true })).toEqual(['1']);
  expect(idler({ ucretli: true })).toEqual(['2']);
  expect(idler({}, ['B'])).toEqual(['2', '3']);
  expect(acikSuzgecSayisi({ ...BOS_SECIM, il: 'Ankara', tipler: ['staj', 'mt'] }, ['B'])).toBe(4);
});

test('bölüm: başka bölüm yazan düşer, bölümü yazmayan ayrı grupta sonda', () => {
  const kalan = panelSuz(ilanlar, { ...BOS_SECIM, bolum: 'hukuk' });
  expect(kalan.map((i) => i.id)).not.toContain('2');
  const { liste, bolumsuzIlk } = bolumeGoreDiz(kalan, 'hukuk', 'newest');
  expect(liste[0].id).toBe('1');
  expect(bolumsuzIlk).toBe('3');
});

test('seçenek sayıları kendi süzgecini saymaz; ilanı olmayan seçenek yok, seçili olan kalır', () => {
  const o = panelSecenekleri(ilanlar, { ...BOS_SECIM, calisma: ['Remote'], tipler: ['mt'] }, [], [{ id: 's1', slug: 's1', ad: 'Hukuk' }]);
  expect(o.tipler.map((x) => [x.id, x.adet])).toEqual([['mt', 0], ['siniflandirilmadi', 1]]);
  const tumu = panelSecenekleri(ilanlar, BOS_SECIM, [], [{ id: 's1', slug: 's1', ad: 'Hukuk' }, { id: 's9', slug: 's9', ad: 'Boş' }]);
  expect(tumu.alanlar).toEqual([{ id: 's1', etiket: 'Hukuk', adet: 2 }]);
  expect(tumu.iller.map((x) => x.id)).toEqual(expect.arrayContaining(['İstanbul', 'Ankara', 'diger']));
  expect(tumu.ilansizIller).toContain('Van');
  expect(tumu.ilansizIller).not.toContain('Ankara');
  expect(tumu.ulkeler.find((x) => x.id === 'DE')).toMatchObject({ etiket: 'Almanya', adet: 1 });
});

test('alan adları okunamazsa boş; hata fırlatmaz', async () => {
  const zincir = { select: () => zincir, eq: () => zincir, order: () => Promise.resolve({ data: null, error: { message: 'x' } }) };
  expect(await sektorleriOku({ from: () => zincir } as never)).toEqual([]);
});
