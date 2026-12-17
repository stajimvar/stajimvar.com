/**
 * Etkinlikler (ana sayfa v2): public.discover_events'ten yalnız yayındaki
 * ve bitmemiş kayıtlar, başlangıca göre artan; kategori adları web
 * kesfet.ts ile aynı; ücret/yer/tarih metinleri veriden; dış adres yalnız
 * http/https. Sahte istemci; çağrılar kaydedilir.
 */
import {
  bitmemisSuzgeci,
  ETKINLIK_KATEGORILERI,
  ETKINLIK_SECIMI,
  etkinlige,
  etkinlikAyrintisi,
  etkinlikEylemi,
  etkinlikTarihi,
  etkinlikYeri,
  hedefKitleMetni,
  sonKayitMetni,
  ucretMetni,
  yayindakiEtkinlikler,
} from '../src/veri/etkinlik';

jest.mock('expo-secure-store', () => ({}));

function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'or', 'order', 'limit', 'insert', 'update', 'upsert', 'delete']) z[ad] = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

const ID = '11111111-2222-4333-8444-555555555555';
const satir = (ek: Record<string, unknown> = {}) => ({
  id: ID,
  slug: 'e',
  title: 'Etkinlik',
  description: 'Açıklama',
  category: 'workshop',
  city: 'İstanbul',
  venue_name: 'Salon',
  starts_at: '2026-12-24T17:00:00+00:00',
  ends_at: '2026-12-24T19:00:00+00:00',
  is_free: false,
  source_url: 'https://kurum.org.tr/etkinlik',
  event_mode: 'physical',
  target_audiences: [],
  registration_required: false,
  ...ek,
});

test('liste: discover_events, yalnız yayında, bitmemiş, starts_at artan; yazma yok', async () => {
  const z = zincir({ data: [satir()], error: null });
  const from = jest.fn(() => z);
  const simdi = new Date('2026-12-14T09:00:00.000Z');
  const liste = await yayindakiEtkinlikler({ from } as never, simdi);
  expect(from).toHaveBeenCalledWith('discover_events');
  expect(z.select).toHaveBeenCalledWith(ETKINLIK_SECIMI);
  expect(z.eq).toHaveBeenCalledWith('status', 'published');
  expect(z.or).toHaveBeenCalledWith('ends_at.gte."2026-12-14T09:00:00.000Z",and(ends_at.is.null,starts_at.gte."2026-12-14T09:00:00.000Z")');
  expect(z.order).toHaveBeenCalledWith('starts_at', { ascending: true });
  for (const yazma of ['insert', 'update', 'upsert', 'delete']) expect(z[yazma]).not.toHaveBeenCalled();
  expect(liste.map((e) => e.baslik)).toEqual(['Etkinlik']);
});

test('süzgeç: coalesce(ends_at, starts_at) >= şimdi anlamı', () => {
  expect(bitmemisSuzgeci(new Date('2027-01-01T00:00:00Z'))).toBe('ends_at.gte."2027-01-01T00:00:00.000Z",and(ends_at.is.null,starts_at.gte."2027-01-01T00:00:00.000Z")');
});

test('seçim: yalnız istenen sütunlar', () => {
  expect(ETKINLIK_SECIMI.split(',').sort()).toEqual(
    [
      'id', 'slug', 'title', 'short_description', 'description', 'category', 'card_image_url', 'detail_image_url', 'image_url',
      'city', 'venue_name', 'address', 'starts_at', 'ends_at', 'is_free', 'student_price', 'regular_price', 'organizer',
      'ticket_url', 'source_url', 'event_mode', 'online_url', 'target_audiences', 'registration_required', 'application_deadline',
    ].sort(),
  );
});

test('boş yayın: boş liste (uydurma etkinlik yok); hata fırlatılır', async () => {
  expect(await yayindakiEtkinlikler({ from: () => zincir({ data: [], error: null }) } as never)).toEqual([]);
  expect(await yayindakiEtkinlikler({ from: () => zincir({ data: null, error: null }) } as never)).toEqual([]);
  await expect(yayindakiEtkinlikler({ from: () => zincir({ data: null, error: { message: 'boom' } }) } as never)).rejects.toThrow('boom');
});

test('ayrıntı: uuid değilse sunucuya gitmez; yalnız yayındaki kayıt', async () => {
  const from = jest.fn();
  expect(await etkinlikAyrintisi('kotu-kimlik', { from } as never)).toBeNull();
  expect(from).not.toHaveBeenCalled();
  const z = zincir({ data: satir(), error: null });
  const e = await etkinlikAyrintisi(ID, { from: () => z } as never);
  expect(z.eq).toHaveBeenCalledWith('id', ID);
  expect(z.eq).toHaveBeenCalledWith('status', 'published');
  expect(e?.id).toBe(ID);
  expect(await etkinlikAyrintisi(ID, { from: () => zincir({ data: null, error: null }) } as never)).toBeNull();
});

/* Düz okuma: tip denetimine Node tipleri eklemeden (ana-sayfa.test.ts ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };

test('kategori adları web src/lib/kesfet.ts DISCOVER_CATEGORIES ile birebir; bilinmeyen kategori rozetsiz', () => {
  const web = readFileSync(join(__dirname, '../../src/lib/kesfet.ts'), 'utf8');
  const blok = web.slice(web.indexOf('export const DISCOVER_CATEGORIES'), web.indexOf('} as const', web.indexOf('export const DISCOVER_CATEGORIES')));
  const webAdlari = Object.fromEntries([...blok.matchAll(/(\w+):\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
  expect(Object.keys(webAdlari)).toHaveLength(10);
  expect(ETKINLIK_KATEGORILERI).toEqual(webAdlari);
  expect(etkinlige(satir({ category: 'concert' })).kategori).toBe('Konser');
  expect(etkinlige(satir({ category: 'webinar' })).kategori).toBeNull();
  expect(etkinlige(satir({ category: 'constructor' })).kategori).toBeNull();
});

test('ücret: ücretsiz; fiyatlar dolu ve sıfırdan büyükse; bilgi yoksa satır yok', () => {
  expect(ucretMetni(etkinlige(satir({ is_free: true, student_price: 100 })))).toBe('Ücretsiz');
  expect(ucretMetni(etkinlige(satir({ student_price: '150.00', regular_price: 1250.5 })))).toBe('Öğrenci: 150 TL · Normal: 1.250,50 TL');
  expect(ucretMetni(etkinlige(satir({ regular_price: 0 })))).toBeNull();
  expect(ucretMetni(etkinlige(satir()))).toBeNull();
});

test('yer: fiziksel mekân+şehir, çevrim içi, karma; bilinmiyorsa null', () => {
  expect(etkinlikYeri(etkinlige(satir()))).toBe('Salon, İstanbul');
  expect(etkinlikYeri(etkinlige(satir({ event_mode: 'online' })))).toBe('Çevrim içi');
  expect(etkinlikYeri(etkinlige(satir({ event_mode: 'hybrid' })))).toBe('Salon, İstanbul · Çevrim içi');
  expect(etkinlikYeri(etkinlige(satir({ venue_name: '', city: '' })))).toBeNull();
});

test('tarih: Türkiye saatiyle; aynı gün saat aralığı, çok gün aralık, gece yarısı saatsiz', () => {
  const simdi = new Date('2026-12-14T09:00:00Z');
  expect(etkinlikTarihi(etkinlige(satir()), simdi)).toBe('24 Ara · 20:00–22:00');
  expect(etkinlikTarihi(etkinlige(satir({ ends_at: null })), simdi)).toBe('24 Ara · 20:00');
  expect(etkinlikTarihi(etkinlige(satir({ starts_at: '2027-03-18T07:00:00Z', ends_at: '2027-03-19T15:00:00Z' })), simdi)).toBe('18 Mar 2027 – 19 Mar 2027');
  /* İstanbul 00:00 — kaynakta saat yok sayılır, uydurma "00:00" yazılmaz. */
  expect(etkinlikTarihi(etkinlige(satir({ starts_at: '2026-12-20T21:00:00Z', ends_at: null })), simdi)).toBe('21 Ara');
  /* Postgres biçimi (mikro saniye, +03) Hermes'te de okunuyor. */
  expect(etkinlikTarihi(etkinlige(satir({ starts_at: '2026-12-24 20:00:00.123456+03', ends_at: null })), simdi)).toBe('24 Ara · 20:00');
  expect(etkinlikTarihi(etkinlige(satir({ starts_at: '' })), simdi)).toBeNull();
});

test('hedef kitle: bilinen değerler Türkçe, bilinmeyen İngilizce kod basılmaz', () => {
  expect(hedefKitleMetni(etkinlige(satir({ target_audiences: ['student', 'university', 'student'] })))).toBe('Öğrenciler, Üniversite öğrencileri');
  expect(hedefKitleMetni(etkinlige(satir({ target_audiences: ['family'] })))).toBeNull();
  expect(hedefKitleMetni(etkinlige(satir({ target_audiences: null })))).toBeNull();
});

test('son kayıt: gelecekteyse gün, geçmişse yok', () => {
  const simdi = new Date('2026-12-14T09:00:00Z');
  expect(sonKayitMetni(etkinlige(satir({ application_deadline: '2026-12-20T20:59:00Z' })), simdi)).toBe('Son kayıt 20 Ara');
  expect(sonKayitMetni(etkinlige(satir({ application_deadline: '2026-12-01T00:00:00Z' })), simdi)).toBeNull();
});

test('güvenli dış adres: görsel, bilet ve kaynak yalnız http/https; düğme etiketi adrese göre', () => {
  const kotu = etkinlige(
    satir({ card_image_url: 'javascript:x', image_url: 'data:image/png;base64,AA', detail_image_url: ' ', ticket_url: 'javascript:alert(1)', source_url: 'ftp://x' }),
  );
  expect(kotu.kartGorseli).toBeNull();
  expect(kotu.ayrintiGorseli).toBeNull();
  expect(etkinlikEylemi(kotu)).toBeNull();
  const gorselli = etkinlige(satir({ card_image_url: 'https://cdn.example/kart.jpg', image_url: 'https://cdn.example/genel.jpg' }));
  expect(gorselli.kartGorseli).toBe('https://cdn.example/kart.jpg');
  expect(gorselli.ayrintiGorseli).toBe('https://cdn.example/genel.jpg');
  expect(etkinlikEylemi(etkinlige(satir()))).toEqual({ etiket: 'Ayrıntılar', adres: 'https://kurum.org.tr/etkinlik' });
  expect(etkinlikEylemi(etkinlige(satir({ ticket_url: 'https://bilet.example/e', is_free: true })))).toEqual({ etiket: 'Kayıt Ol', adres: 'https://bilet.example/e' });
  expect(etkinlikEylemi(etkinlige(satir({ ticket_url: 'https://bilet.example/e', registration_required: true })))).toMatchObject({ etiket: 'Kayıt Ol' });
  expect(etkinlikEylemi(etkinlige(satir({ ticket_url: 'https://bilet.example/e' })))).toMatchObject({ etiket: 'Bilet Al' });
});

test('ekranlar: süzgeç satırı yok, boş durum dürüst, tasarımdaki "neler var" listesi uydurulmuyor', () => {
  const temiz = (yol: string) => readFileSync(join(__dirname, yol), 'utf8').replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}/g, '');
  const liste = temiz('../app/etkinlikler.tsx');
  const ayrinti = temiz('../app/etkinlik/[id].tsx');
  expect(liste).toContain('Şu an yayında etkinlik yok.');
  expect(liste).toMatch(/BASLIK\('Etkinlikler'\)/);
  for (const k of [liste, ayrinti]) {
    expect(k).not.toMatch(/horizontal/);
    expect(k).not.toMatch(/\bChip|\bcip/i);
    expect(k).not.toMatch(/neler var/i);
    expect(k).not.toMatch(/\.(insert|update|upsert|delete)\(/);
  }
  expect(ayrinti).toMatch(/Linking\.openURL\(eylem\.adres\)/);
});
