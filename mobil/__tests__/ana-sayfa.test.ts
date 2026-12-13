/**
 * Ana Sayfa (mobil B5b): tek katalog isteği, sayılar sunucudan, ilk 5 ilan;
 * ekranda arama alanı ve hızlı erişim var, Keşfet/Uzaktan/zil yok.
 * Sahte istemci; ağ yok. Ekran denetimi kaynak metinden (render yok).
 */
import { anaSayfaOzeti, anaSayfaVerisi, YENI_ILAN_ADEDI } from '../src/veri/ana-sayfa';
import { ilanOzeti, type KatalogSayfasi } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const satir = (i: number) => ({ id: `id-${i}`, title: `Deneme İlanı ${i}`, companies: { name: `Şirket ${i}` } });
const yanit = (adet: number) => ({
  listings: Array.from({ length: adet }, (_, i) => satir(i + 1)),
  facets: { countries: [{ code: 'TR', count: 278 }] },
  total: 432, companyTotal: 129, cityTotal: 9, verifiedTotal: 0,
  hasMore: true, nextCursor: { value: '2026-12-01T00:00:00Z', id: `id-${adet}` },
  snapshot: '2026-12-12T00:00:00Z',
});
const sayfa = (adet: number, ek: Partial<KatalogSayfasi> = {}): KatalogSayfasi => ({
  ilanlar: Array.from({ length: adet }, (_, i) => ilanOzeti(satir(i + 1))),
  toplam: 30, sirketToplam: 10, sehirToplam: 3, ulkeler: [{ code: 'TR', count: 20 }],
  dahaVar: false, imlec: null, anlik: 'snap',
  ...ek,
});

test('özet: toplam/şirket/şehir sunucudan aynen, yeniler 5 ile sınırlı, Türkiye/Uzaktan alanı yok', () => {
  const v = anaSayfaOzeti(sayfa(24));
  expect(v).toEqual({ toplam: 30, sirketToplam: 10, sehirToplam: 3, yeniler: sayfa(24).ilanlar.slice(0, 5) });
  expect(YENI_ILAN_ADEDI).toBe(5);
  expect(Object.keys(v).sort()).toEqual(['sehirToplam', 'sirketToplam', 'toplam', 'yeniler']);
  expect(anaSayfaOzeti(sayfa(2)).yeniler).toHaveLength(2);
  expect(anaSayfaOzeti(sayfa(0, { toplam: 0, sirketToplam: 0, sehirToplam: 0 }))).toEqual({ toplam: 0, sirketToplam: 0, sehirToplam: 0, yeniler: [] });
});

test('veri: yalnız bir RPC isteği, kapsam all; ikinci (remote) istek yok', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: yanit(24), error: null });
  const v = await anaSayfaVerisi({ rpc } as never);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[0][1]).toMatchObject({ p_country: 'all', p_cursor_id: null, p_snapshot: null });
  expect(v).toMatchObject({ toplam: 432, sirketToplam: 129, sehirToplam: 9 });
  expect(v.yeniler.map((i) => i.id)).toEqual(['id-1', 'id-2', 'id-3', 'id-4', 'id-5']);
});

test('veri: katalog düşerse hata yükselir (ekran hata durumuna geçer)', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
  await expect(anaSayfaVerisi({ rpc } as never)).rejects.toThrow(/Network request failed/);
});

/* Düz okuma: tip denetimine Node tipleri eklemeden (kaynak-denetimi.test.js ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };
const kaynak = (yol: string) => readFileSync(join(__dirname, yol), 'utf8');

test('ekran: arama alanı, hızlı erişim ve hedefleri var; Keşfet, Uzaktan ve zil yok', () => {
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  for (const parca of ['Staj, şirket veya şehir ara', 'Başvurularım', 'Kaydedilenler', "'CV'", "'/basvurularim'", "'/kaydedilenler'", "'/profil'", "'arama'", 'useOturum()']) {
    expect([parca, ana.includes(parca)]).toEqual([parca, true]);
  }
  expect(ana).toContain("odak: 'arama'");
  expect(ana).toContain("ilanlaraGit('arama')");
  /*
    Zil Ionicons'ta "notifications*" adıyla; bildirim bölümü de yok.
    Fırsat girişi B6-2'de ekranı açılınca geldi (firsat-kaynak.test.js yerini denetliyor);
    Rehber kutusu B6-3'te (rehber-kaynak.test.js).
  */
  for (const yasak of [/Keşfet/, /Uzaktan/, /'remote'/, /notifications/, /Bildirim/]) {
    expect([String(yasak), yasak.test(ana)]).toEqual([String(yasak), false]);
  }
});

test('İlanlar: odak=arama parametresi okunuyor ve arama kutusuna ref bağlı', () => {
  const ilanlar = kaynak('../app/(sekmeler)/ilanlar.tsx');
  expect(ilanlar).toMatch(/useLocalSearchParams<\{[^}]*odak\?: string/);
  expect(ilanlar).toMatch(/parametre\.odak === 'arama'/);
  expect(ilanlar).toMatch(/ref=\{aramaRef\}/);
});
