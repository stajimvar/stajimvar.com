/**
 * Kaydedilen ilanlar (mobil B4-3): web'le aynı saved_listings. Sahte istemci.
 */
import { ilaniKaydet, kaydiKaldir, kayitliIlanlar, kayitliMi } from '../src/veri/kayitli';

jest.mock('expo-secure-store', () => ({}));

/* Her tablo için zincir; çağrılar kaydedilir, sonuç `sonuc` ile verilir. */
function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'in', 'order', 'insert', 'delete']) z[ad] = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

test('kaydet: user_id + listing_id eklenir; zaten kayıtlıysa (23505) başarı sayılır', async () => {
  const z = zincir({ error: null });
  await ilaniKaydet('u1', 'l1', { from: jest.fn(() => z) } as never);
  expect(z.insert).toHaveBeenCalledWith({ user_id: 'u1', listing_id: 'l1' });
  await expect(ilaniKaydet('u1', 'l1', { from: () => zincir({ error: { code: '23505', message: 'duplicate key' } }) } as never)).resolves.toBeUndefined();
  await expect(ilaniKaydet('u1', 'l1', { from: () => zincir({ error: { code: '42501', message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow('Bağlantı kurulamadı');
});

test('kaldır ve durum: yalnız kendi satırı (user_id ve listing_id ile)', async () => {
  const z = zincir({ error: null });
  await kaydiKaldir('u1', 'l1', { from: jest.fn(() => z) } as never);
  expect(z.delete).toHaveBeenCalled();
  expect(z.eq.mock.calls).toEqual([['user_id', 'u1'], ['listing_id', 'l1']]);
  expect(await kayitliMi('u1', 'l1', { from: () => zincir({ data: { listing_id: 'l1' }, error: null }) } as never)).toBe(true);
  expect(await kayitliMi('u1', 'l2', { from: () => zincir({ data: null, error: null }) } as never)).toBe(false);
});

test('liste: yalnız yayındaki ilanlar, en son kaydedilen önce; kayıt yoksa ilan sorgusu yok', async () => {
  const kayit = zincir({ data: [{ listing_id: 'b' }, { listing_id: 'a' }, { listing_id: 'kapali' }], error: null });
  const ilan = zincir({ data: [{ id: 'a', title: 'A', companies: { name: 'X' } }, { id: 'b', title: 'B', companies: { name: 'Y' } }], error: null });
  const from = jest.fn((t: string) => (t === 'saved_listings' ? kayit : ilan));
  const liste = await kayitliIlanlar('u1', { from } as never);
  expect(liste.map((i) => i.id)).toEqual(['b', 'a']);
  expect(kayit.order).toHaveBeenCalledWith('created_at', { ascending: false });
  expect(ilan.in).toHaveBeenCalledWith('id', ['b', 'a', 'kapali']);
  expect(ilan.eq).toHaveBeenCalledWith('status', 'published');

  const bosFrom = jest.fn(() => zincir({ data: [], error: null }));
  expect(await kayitliIlanlar('u1', { from: bosFrom } as never)).toEqual([]);
  expect(bosFrom).toHaveBeenCalledTimes(1);
});
