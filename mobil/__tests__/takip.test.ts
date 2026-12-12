/**
 * Şirket sitesinden başvuru takibi (mobil B4-4a): web'le aynı
 * application_tracking. Sahte istemci; ağ yok, yazma yok.
 */
import { basvurdumIsaretle, isaretliMi, sirketSitesiTakipleri } from '../src/veri/takip';

jest.mock('expo-secure-store', () => ({}));

function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'is', 'order', 'insert']) z[ad] = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

test('işaret: web\'le aynı satır (external, basvurdum, ilan adı ve şirket); applications\'a yazılmaz', async () => {
  const z = zincir({ error: null });
  const from = jest.fn(() => z);
  await basvurdumIsaretle('u1', { id: 'l1', title: 'Yazılım Stajyeri', companyName: 'Örnek' }, { from } as never);
  expect(from).toHaveBeenCalledWith('application_tracking');
  expect(from).not.toHaveBeenCalledWith('applications');
  expect(z.insert).toHaveBeenCalledWith({
    student_id: 'u1', listing_id: 'l1', listing_title: 'Yazılım Stajyeri', company_name: 'Örnek', channel: 'external', personal_status: 'basvurdum',
  });
});

test('mükerrer işaret (23505) hata değil; diğer hata Türkçe', async () => {
  await expect(basvurdumIsaretle('u1', { id: 'l1', title: 'T' }, { from: () => zincir({ error: { code: '23505', message: 'duplicate' } }) } as never)).resolves.toBeUndefined();
  await expect(basvurdumIsaretle('u1', { id: 'l1', title: 'T' }, { from: () => zincir({ error: { code: 'x', message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow('Bağlantı kurulamadı');
});

test('işaret durumu ve liste yalnız gerçek başvuruya bağlı olmayan kayıtlar (application_id null)', async () => {
  const d = zincir({ data: { id: 't1' }, error: null });
  expect(await isaretliMi('l1', { from: () => d } as never)).toBe(true);
  expect(d.is).toHaveBeenCalledWith('application_id', null);

  const l = zincir({ data: [{ id: 't1', listing_id: null, listing_title: null, company_name: null, personal_status: 'bekliyorum', applied_at: 'x' }], error: null });
  const liste = await sirketSitesiTakipleri({ from: () => l } as never);
  expect(l.is).toHaveBeenCalledWith('application_id', null);
  expect(l.order).toHaveBeenCalledWith('applied_at', { ascending: false });
  expect(liste).toEqual([{ id: 't1', ilanId: null, baslik: '(ilan adı yok)', sirket: '', durum: 'bekliyorum', tarih: 'x' }]);
});
