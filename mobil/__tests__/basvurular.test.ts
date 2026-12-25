/**
 * Başvurularım (mobil B4-5): web'le aynı applications okuma, dönüştürücü ve
 * geri çekme kuralı. Sahte istemci; ağ yok, yazma yok.
 */
import { DURUM_ADI, ogrenciGeriCekebilir } from '../src/ortak/ortak';
import { basvurulariOku, basvuruyuGeriCek, sekmedekiler, type Basvuru } from '../src/veri/basvurular';

jest.mock('expo-secure-store', () => ({}));

function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'in', 'order', 'update']) z[ad] = jest.fn(() => z);
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}
const satir = (id: string, listing: string, status: string) => ({ id, listing_id: listing, student_id: 'u1', status, applied_at: '2026-12-10T08:00:00Z' });

test('yalnız kendi başvuruları, en yeni önce; yayından kalkmış ilanda bilgi uydurulmaz', async () => {
  const bas = zincir({ data: [satir('b1', 'l1', 'under_review'), satir('b2', 'l2', 'rejected')], error: null });
  const ilan = zincir({ data: [{ id: 'l1', title: 'Yazılım Stajyeri', companies: { name: 'Örnek', logo_url: '/isveren-logolari/x.png' } }], error: null });
  const liste = await basvurulariOku('u1', { from: jest.fn((t: string) => (t === 'applications' ? bas : ilan)) } as never);
  expect(bas.eq).toHaveBeenCalledWith('student_id', 'u1');
  expect(bas.order).toHaveBeenCalledWith('applied_at', { ascending: false });
  expect(ilan.in).toHaveBeenCalledWith('id', ['l1', 'l2']);
  expect(liste).toEqual([
    { id: 'b1', ilanId: 'l1', durum: 'under_review', basvuruAni: '2026-12-10T08:00:00Z', yontem: null, goruntulenme: null, gorusmeYaniti: null, ilan: { baslik: 'Yazılım Stajyeri', sirket: 'Örnek', logo: 'https://stajimvar.com/isveren-logolari/x.png' } },
    { id: 'b2', ilanId: 'l2', durum: 'rejected', basvuruAni: '2026-12-10T08:00:00Z', yontem: null, goruntulenme: null, gorusmeYaniti: null, ilan: null },
  ]);
});

test('başvuru yoksa ilan sorgusu atılmaz; hata Türkçeleşir', async () => {
  const from = jest.fn(() => zincir({ data: [], error: null }));
  expect(await basvurulariOku('u1', { from } as never)).toEqual([]);
  expect(from).toHaveBeenCalledTimes(1);
  await expect(basvurulariOku('u1', { from: () => zincir({ data: null, error: { message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow('Bağlantı kurulamadı');
});

test('geri çekme yalnız status=withdrawn yazar; hangi durumda gösterileceği web kuralı', async () => {
  const z = zincir({ error: null });
  await basvuruyuGeriCek('b1', { from: jest.fn(() => z) } as never);
  expect(z.update).toHaveBeenCalledWith({ status: 'withdrawn' });
  expect(z.eq).toHaveBeenCalledWith('id', 'b1');
  expect(ogrenciGeriCekebilir('submitted')).toBe(true);
  expect(ogrenciGeriCekebilir('offer_extended')).toBe(false);
  expect(ogrenciGeriCekebilir('withdrawn')).toBe(false);
  expect(DURUM_ADI.under_review).toBe('İnceleniyor');
});

test('sekmeler web süzgeciyle aynı: yanıtlanmış teklif de Teklifler sekmesinde, geri çekilen yalnız Tümü altında', () => {
  const b = (durum: string) => ({ id: durum, durum }) as Basvuru;
  const hepsi = ['submitted', 'under_review', 'technical_assessment', 'interview_scheduled', 'offer_extended', 'offer_accepted', 'offer_declined', 'withdrawn'].map(b);
  const idler = (s: Parameters<typeof sekmedekiler>[1]) => sekmedekiler(hepsi, s).map((x) => x.id);
  expect(idler('tumu')).toHaveLength(8);
  expect(idler('inceleme')).toEqual(['submitted', 'under_review']);
  expect(idler('mulakat')).toEqual(['technical_assessment', 'interview_scheduled']);
  expect(idler('teklif')).toEqual(['offer_extended', 'offer_accepted', 'offer_declined']);
});
