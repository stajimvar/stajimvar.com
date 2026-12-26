/**
 * İlk ilan sayfası (mobil B2c). Sahte istemci; ağ yok. Yanıt biçimi web'in
 * katalog sözleşmesine (katalogYanitiniDogrula) uygun.
 */
import { BILINMEYEN_SIRKET, hataTuru, ilanOzeti, ilanYukleyici, ilkIlanSayfasi, type IlanOzeti } from '../src/veri/katalog';
import { HATA_METNI } from '../src/bilesenler/BaglantiHatasi';

jest.mock('expo-secure-store', () => ({}));

const satir = (i: number) => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  title: `Deneme İlanı ${i}`,
  city: i % 2 ? 'İstanbul' : null,
  companies: { name: `Şirket ${i}` },
});
const yanit = (adet: number) => ({
  listings: Array.from({ length: adet }, (_, i) => satir(i + 1)),
  facets: { countries: [] },
  total: adet, companyTotal: adet, cityTotal: 1, verifiedTotal: 0,
  hasMore: false, snapshot: '2026-12-12T00:00:00Z',
});
const istemci = (rpc: jest.Mock) => ({ rpc }) as never;

test('24 ilan: başlık, şirket ve şehir web dönüşümüyle; yalnız okuma (tek RPC)', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: yanit(24), error: null });
  const ilanlar = await ilkIlanSayfasi(istemci(rpc));
  expect(ilanlar).toHaveLength(24);
  expect(ilanlar[0]).toMatchObject({ id: satir(1).id, baslik: 'Deneme İlanı 1', sirket: 'Şirket 1', sehir: 'İstanbul' });
  expect(ilanlar[1].sehir).toBe('');
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[0][0]).toBe('get_published_listings_catalog_v3');
});

test('24’ten az ilan: dönenlerin tamamı, uydurma yok; boş katalog boş liste', async () => {
  expect(await ilkIlanSayfasi(istemci(jest.fn().mockResolvedValue({ data: yanit(7), error: null })))).toHaveLength(7);
  expect(await ilkIlanSayfasi(istemci(jest.fn().mockResolvedValue({ data: yanit(0), error: null })))).toEqual([]);
});

test('geçersiz yanıt ve RPC hatası → sunucu; ağ hatası → bağlantı', async () => {
  const gecersiz = ilkIlanSayfasi(istemci(jest.fn().mockResolvedValue({ data: { listings: [] }, error: null })));
  await expect(gecersiz.catch(hataTuru)).resolves.toBe('sunucu');
  const rpcHata = ilkIlanSayfasi(istemci(jest.fn().mockResolvedValue({ data: null, error: { message: 'permission denied' } })));
  await expect(rpcHata.catch(hataTuru)).resolves.toBe('sunucu');
  const ag = ilkIlanSayfasi(istemci(jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } })));
  await expect(ag.catch(hataTuru)).resolves.toBe('baglanti');
});

test('15 sn yanıt yoksa zaman aşımı', async () => {
  jest.useFakeTimers();
  const rpc = jest.fn().mockReturnValue(new Promise(() => undefined));
  const p = ilkIlanSayfasi(istemci(rpc)).catch(hataTuru);
  jest.advanceTimersByTime(15000);
  await expect(p).resolves.toBe('zaman-asimi');
  jest.useRealTimers();
});

test('tekrar dene: hata sonrası yeni istek başarıyla yükleniyor; eşzamanlı basış tek istek', async () => {
  const ilan = ilanOzeti({ id: '1', title: 'A', companies: { name: 'B' } });
  const getir = jest.fn<Promise<IlanOzeti[]>, []>()
    .mockRejectedValueOnce(new Error('TypeError: Network request failed'))
    .mockResolvedValue([ilan]);
  const y = ilanYukleyici(getir);
  expect(await y.yukle()).toEqual({ durum: 'hata', tur: 'baglanti' });
  const [a, b] = await Promise.all([y.yukle(), y.yukle()]);
  expect(a).toEqual({ durum: 'veri', veri: [ilan] });
  expect(b).toBe(a);
  expect(getir).toHaveBeenCalledTimes(2);
});

test('zaman aşımına uğrayan eski isteğin geç yanıtı yeni denemenin sonucunu ezmiyor', async () => {
  jest.useFakeTimers();
  let eskiyiBitir: (v: unknown) => void = () => undefined;
  const rpc = jest.fn()
    .mockReturnValueOnce(new Promise((coz) => { eskiyiBitir = coz; }))
    .mockResolvedValueOnce({ data: yanit(3), error: null });
  const y = ilanYukleyici(() => ilkIlanSayfasi(istemci(rpc)));
  const ilk = y.yukle();
  jest.advanceTimersByTime(15000);
  expect(await ilk).toEqual({ durum: 'hata', tur: 'zaman-asimi' });
  const ikinci = y.yukle();
  eskiyiBitir({ data: yanit(24), error: null }); /* eski yanıt geç geliyor */
  const sonuc = await ikinci;
  jest.useRealTimers();
  expect(sonuc).toEqual({ durum: 'veri', veri: expect.any(Array) });
  expect(sonuc && sonuc.durum === 'veri' && sonuc.veri).toHaveLength(3);
});

test('hata metinleri Türkçe ve ham ayrıntı içermiyor', () => {
  expect(HATA_METNI).toEqual({
    baglanti: 'İnternet bağlantısı yok.',
    'zaman-asimi': 'Bağlantı çok yavaş, yanıt alınamadı.',
    sunucu: 'İlanlar şu an yüklenemedi.',
  });
});

test('eşleme web kurallarıyla aynı: şirket yoksa "Bilinmeyen Şirket", şehir yoksa boş', () => {
  expect(BILINMEYEN_SIRKET).toBe('Bilinmeyen Şirket');
  expect(ilanOzeti({ id: 'x', title: 'T', city: null, companies: null })).toEqual({
    id: 'x', baslik: 'T', sirket: 'Bilinmeyen Şirket', sehir: '',
    logo: null, konum: '', calisma: null, ucretli: false, sonBasvuru: null, yayin: null, yayinDogrulandi: false, tip: null,
    ham: expect.any(Object),
    aranabilir: expect.any(Object),
  });
  expect(ilanOzeti({ id: 'y', title: 'T', companies: { name: null } }).sirket).toBe('Bilinmeyen Şirket');
});
