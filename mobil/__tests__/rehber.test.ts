/**
 * Rehber verisi (mobil B6-3): web'in /mobil/rehber-veri.json dosyası.
 * Sahte fetch; ağ yok. Kayıtlar el yapımı, yalnız gereken alanlar.
 */
import { hataTuru } from '../src/veri/katalog';
import { govdeyiAyir, type Blok } from '../src/veri/rehber-html';
import {
  aramaYeterliMi,
  okumaDakika,
  bellektekiRehberler,
  konuBul,
  konuRehberleri,
  konuSayilari,
  REHBER_KONULARI,
  REHBER_VERI_ADRESI,
  rehberAra,
  rehberBelleginiBosalt,
  rehberBul,
  rehberleriOku,
  rehberVerisi,
} from '../src/veri/rehber';

jest.mock('expo-secure-store', () => ({}));

const kayit = (slug: string, konu: string, ek: Record<string, unknown> = {}) => ({
  slug,
  baslik: `Başlık ${slug}`,
  ozet: '',
  aciklama: '',
  kategori: konu === 'isveren' ? 'isveren' : 'ogrenci',
  konu,
  guncelleme: null,
  hizliCevap: null,
  sss: [],
  kaynaklar: [],
  dayanak: null,
  sonrakiAdim: null,
  html: '<p>Gövde</p>',
  ...ek,
});

const GOVDE = {
  surum: 'v1',
  rehberler: [
    kayit('zorunlu-staj', 'staj', { baslik: 'Zorunlu staj rehberi', ozet: 'Belge ve sigorta' }),
    kayit('ats-cv', 'cv', { baslik: 'ATS uyumlu CV', hizliCevap: 'Tek sütun kullan, [şablona](/cv) bak.' }),
    kayit('kyk', 'burs', { baslik: 'KYK burs ve kredi', aciklama: 'Öğrenim kredisi ve geri ödeme' }),
    kayit('gonullu-staj', 'staj', { baslik: 'Gönüllü staj' }),
    kayit('stajyer-nasil-alinir', 'isveren', { baslik: 'Stajyer nasıl alınır' }),
    kayit('isveren-sigorta', 'isveren', { baslik: 'İşveren için staj sigortası' }),
    { slug: '', baslik: 'bozuk' },
  ],
};

type Yanit = { ok: boolean; status: number; json: () => Promise<unknown> };
const yanit = (govde: unknown, status = 200): Yanit => ({ ok: status >= 200 && status < 300, status, json: async () => govde });

beforeEach(() => rehberBelleginiBosalt());

test('işveren rehberleri ve zorunlu alanı eksik kayıt süzülüyor; JSON sırası korunuyor', () => {
  const { surum, rehberler } = rehberVerisi(GOVDE);
  expect(surum).toBe('v1');
  expect(rehberler.map((r) => r.slug)).toEqual(['zorunlu-staj', 'ats-cv', 'kyk', 'gonullu-staj']);
  expect(rehberler.every((r) => r.kategori !== 'isveren')).toBe(true);
});

test('geçersiz yanıt gövdesi hata; tür "sunucu"', () => {
  expect(() => rehberVerisi(null)).toThrow();
  expect(() => rehberVerisi({ surum: 'x' })).toThrow();
  let hata: unknown;
  try {
    rehberVerisi({ rehberler: 'yok' });
  } catch (e) {
    hata = e;
  }
  expect(hataTuru(hata)).toBe('sunucu');
});

test('konu sayıları: yalnız dolu konular, web menü sırasıyla; işveren konusu yok', () => {
  const { rehberler } = rehberVerisi(GOVDE);
  expect(konuSayilari(rehberler).map((k) => [k.id, k.adet])).toEqual([
    ['staj', 2],
    ['cv', 1],
    ['burs', 1],
  ]);
  expect(REHBER_KONULARI.map((k) => k.id)).toEqual(['staj', 'cv', 'burs', 'yurtdisi', 'universite', 'yurt', 'kariyer']);
  expect(konuBul('isveren')).toBeNull();
  expect(konuBul('staj')?.etiket).toBe('Staj');
});

test('konuya göre liste JSON sırasını koruyor; slug ile bulma', () => {
  const { rehberler } = rehberVerisi(GOVDE);
  expect(konuRehberleri(rehberler, 'staj').map((r) => r.slug)).toEqual(['zorunlu-staj', 'gonullu-staj']);
  expect(konuRehberleri(rehberler, 'yurt')).toEqual([]);
  expect(rehberBul(rehberler, 'kyk')?.baslik).toBe('KYK burs ve kredi');
  expect(rehberBul(rehberler, 'stajyer-nasil-alinir')).toBeNull();
  expect(rehberBul(rehberler, undefined)).toBeNull();
});

test('arama: Türkçe katlama, en az 2 harf, başlık/özet/açıklama/kısa cevap', () => {
  const { rehberler } = rehberVerisi(GOVDE);
  const ara = (q: string) => rehberAra(rehberler, q).map((r) => r.slug);
  expect(ara('s')).toEqual([]);
  expect(aramaYeterliMi('s')).toBe(false);
  expect(aramaYeterliMi(' st ')).toBe(true);
  expect(ara('GONULLU')).toEqual(['gonullu-staj']);
  expect(ara('gönüllü')).toEqual(['gonullu-staj']);
  expect(ara('ŞABLONA')).toEqual(['ats-cv']); /* büyük Ş katlaması (tr-TR) */
  expect(ara('sigorta')).toEqual(['zorunlu-staj']); /* özet; işveren rehberi sonuçta yok */
  expect(ara('geri ödeme')).toEqual(['kyk']); /* açıklama */
  expect(ara('şablona')).toEqual(['ats-cv']); /* kısa cevabın görünen metni */
  expect(ara('/cv')).toEqual([]); /* bağlantı adresi aranmıyor */
});

test('fetch: doğru adres, bellek, aynı anda tek istek, zorla yenileme', async () => {
  const getir = jest.fn(async () => yanit(GOVDE));
  const [a, b] = await Promise.all([rehberleriOku({ getir }), rehberleriOku({ getir })]);
  expect(getir).toHaveBeenCalledTimes(1);
  expect((getir.mock.calls[0] as unknown[])[0]).toBe(REHBER_VERI_ADRESI);
  expect(REHBER_VERI_ADRESI).toBe('https://stajimvar.com/mobil/rehber-veri.json');
  expect(a).toBe(b);
  expect(a).toHaveLength(4);

  await rehberleriOku({ getir });
  expect(getir).toHaveBeenCalledTimes(1);
  expect(bellektekiRehberler()).toBe(a);

  /* Aynı sürüm: yeniden çekildi ama dizi aynı. */
  expect(await rehberleriOku({ getir, zorla: true })).toBe(a);
  expect(getir).toHaveBeenCalledTimes(2);

  /* Yeni sürüm: bellek değişiyor. */
  const yeni = { surum: 'v2', rehberler: [kayit('yeni', 'yurt')] };
  getir.mockImplementationOnce(async () => yanit(yeni));
  const c = await rehberleriOku({ getir, zorla: true });
  expect(c.map((r) => r.slug)).toEqual(['yeni']);
  expect(bellektekiRehberler()).toBe(c);
});

test('zorla yenileme düşerse eski bellek korunuyor', async () => {
  const getir = jest.fn(async () => yanit(GOVDE));
  const a = await rehberleriOku({ getir });
  getir.mockImplementationOnce(async () => {
    throw new TypeError('Network request failed');
  });
  await expect(rehberleriOku({ getir, zorla: true })).rejects.toThrow('Network request failed');
  expect(bellektekiRehberler()).toBe(a);
});

test('hata türleri: bağlantı, sunucu (HTTP ve bozuk gövde), zaman aşımı', async () => {
  const yakala = (p: Promise<unknown>) => p.then(() => null, (e) => hataTuru(e));

  expect(await yakala(rehberleriOku({ getir: async () => { throw new TypeError('Network request failed'); } }))).toBe('baglanti');
  expect(bellektekiRehberler()).toBeNull();
  expect(await yakala(rehberleriOku({ getir: async () => yanit({}, 500) }))).toBe('sunucu');
  expect(await yakala(rehberleriOku({ getir: async () => yanit({ yanlis: true }) }))).toBe('sunucu');

  let sinyal: AbortSignal | null = null;
  const asili = (_: string, s: { signal: AbortSignal }) => {
    sinyal = s.signal;
    return new Promise<Yanit>(() => undefined);
  };
  expect(await yakala(rehberleriOku({ getir: asili, sure: 10 }))).toBe('zaman-asimi');
  expect(sinyal!.aborted).toBe(true);
  expect(bellektekiRehberler()).toBeNull();
});

test('okuma süresi: 200 kelime/dk, en az 1; bölüm fotoğrafı kartı gövdeden ayrılır ve sayılmaz', () => {
  const p = (n: number) => `<p>${'kelime '.repeat(n)}</p>`;
  const foto =
    '<figure><img src="/rehber-gorselleri/ogrenci/1.webp" alt="A" width="16" height="9"/><figcaption>Temsili görsel</figcaption></figure>';
  const sure = (html: string) => okumaDakika(rehberVerisi({ surum: 'x', rehberler: [kayit('a', 'staj', { html })] }).rehberler[0]);
  expect([sure(p(5)), sure(p(299)), sure(p(301)), sure(p(620))]).toEqual([1, 1, 2, 3]);
  expect(sure(foto)).toBe(1);
  const bloklar: Blok[] = [
    { tur: 'baslik', parcalar: [{ metin: 'B' }] },
    { tur: 'gorsel', adres: 'https://stajimvar.com/rehber-gorselleri/ogrenci/1.webp', oran: 16 / 9, alt: 'A' },
    { tur: 'not', parcalar: [{ metin: 'Temsili görsel' }] },
    { tur: 'not', parcalar: [{ metin: 'Kart', kalin: true }, { metin: '\nÖzet.' }] },
    { tur: 'gorsel', adres: 'https://stajimvar.com/rehber-gorseller/x.webp', oran: null, alt: '' },
  ];
  const { fotograflar, govde } = govdeyiAyir(bloklar);
  expect(fotograflar).toEqual([{ adres: 'https://stajimvar.com/rehber-gorselleri/ogrenci/1.webp', alt: 'A', oran: 16 / 9, baslik: 'Kart', ozet: 'Özet.' }]);
  expect(govde.map((b) => b.tur)).toEqual(['baslik', 'gorsel']);
});
