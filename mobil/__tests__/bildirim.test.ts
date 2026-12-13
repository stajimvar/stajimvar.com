/**
 * Bildirimler (mobil B6-1): web'le aynı notifications tablosu ve RPC.
 * Sahte istemci; ağ yok. Hedef çözümü tablosu canlıdaki target_url biçimleri.
 */
import {
  BILDIRIM_LIMITI,
  BILDIRIM_SECIMI,
  bildirimHedefi,
  bildirimiOkunduYap,
  bildirimleriOku,
  bildirimZamani,
  ilanKimliginiCoz,
  okunmamisSayisi,
  tumunuOkunduYap,
} from '../src/veri/bildirim';

jest.mock('expo-secure-store', () => ({}));

/* Zincir: çağrılar kaydedilir, sonuç `sonuc` ile verilir. */
function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'is', 'in', 'order', 'limit', 'gte', 'lte', 'update', 'insert', 'delete']) z[ad] = jest.fn(() => z);
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

test('liste: web seçimi, alıcı süzgeci, yeniden eskiye, 30 sınırı; okundu ve tarih dönüşümü', async () => {
  const z = zincir({
    data: [
      { id: 'a', type: 'basvuru', title: 'Başlık', body: null, target_url: '/cv', read_at: null, created_at: '2026-12-12 09:30:00.123456+00' },
      { id: 'b', type: 'basvuru', title: 'Okundu', body: 'Gövde', target_url: null, read_at: '2026-12-12T10:00:00Z', created_at: '2026-12-11T10:00:00Z' },
    ],
    error: null,
  });
  const from = jest.fn(() => z);
  const liste = await bildirimleriOku('u1', { from } as never);
  expect(from).toHaveBeenCalledWith('notifications');
  expect(z.select).toHaveBeenCalledWith('id, type, title, body, target_url, application_id, read_at, created_at, dedupe_key');
  expect(BILDIRIM_SECIMI).toBe('id, type, title, body, target_url, application_id, read_at, created_at, dedupe_key');
  expect(z.eq).toHaveBeenCalledWith('recipient_id', 'u1');
  expect(z.order).toHaveBeenCalledWith('created_at', { ascending: false });
  expect(BILDIRIM_LIMITI).toBe(30);
  expect(z.limit).toHaveBeenCalledWith(30);
  expect(liste.map((b) => [b.id, b.okunduMu])).toEqual([['a', false], ['b', true]]);
  expect(liste[0]).toMatchObject({ baslik: 'Başlık', govde: null, hedef: '/cv', tarih: '2026-12-12T09:30:00.123+00:00' });
  expect(Number.isNaN(Date.parse(liste[0].tarih))).toBe(false);
  await expect(bildirimleriOku('u1', { from: () => zincir({ data: null, error: { message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow('Bağlantı kurulamadı');
});

test('sayı: head count, read_at boş, alıcı süzgeci; hata → null (bilinmiyor)', async () => {
  const z = zincir({ count: 7, error: null });
  expect(await okunmamisSayisi('u1', { from: () => z } as never)).toBe(7);
  expect(z.select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
  expect(z.is).toHaveBeenCalledWith('read_at', null);
  expect(z.eq).toHaveBeenCalledWith('recipient_id', 'u1');
  expect(await okunmamisSayisi('u1', { from: () => zincir({ count: null, error: null }) } as never)).toBe(0);
  expect(await okunmamisSayisi('u1', { from: () => zincir({ count: null, error: { message: 'x' } }) } as never)).toBeNull();
});

test('tek okundu yalnız read_at yazar, id ile; tümü RPC', async () => {
  const z = zincir({ error: null });
  await bildirimiOkunduYap('n1', { from: () => z } as never);
  expect(z.update).toHaveBeenCalledTimes(1);
  const yuk = z.update.mock.calls[0][0];
  expect(Object.keys(yuk)).toEqual(['read_at']);
  expect(Number.isNaN(Date.parse(yuk.read_at))).toBe(false);
  expect(z.eq.mock.calls).toEqual([['id', 'n1']]);
  await expect(bildirimiOkunduYap('n1', { from: () => zincir({ error: { message: 'x' } }) } as never)).rejects.toThrow();

  const rpc = jest.fn(() => Promise.resolve({ data: 4, error: null }));
  expect(await tumunuOkunduYap({ rpc } as never)).toBe(4);
  expect(rpc).toHaveBeenCalledWith('bildirimleri_okundu_isaretle');
  await expect(tumunuOkunduYap({ rpc: () => Promise.resolve({ data: null, error: { message: 'x' } }) } as never)).rejects.toThrow();
});

test.each([
  ['/ilan/frontend-stajyeri-3f2a1b9c', { tur: 'ilan', onek: '3f2a1b9c' }],
  ['/ilan/frontend-stajyeri-3F2A1B9C', { tur: 'ilan', onek: '3f2a1b9c' }],
  ['/ilan/frontend-stajyeri', { tur: 'yol', yol: '/ilanlar' }],
  ['/ilan/stajyeri-3f2a1b9z', { tur: 'yol', yol: '/ilanlar' }],
  ['/staj-ilanlari', { tur: 'yol', yol: '/ilanlar' }],
  ['/profil?basvuru=x', { tur: 'yol', yol: '/basvurularim' }],
  ['/cv', { tur: 'yol', yol: '/profil' }],
  /* Mesajlar (B6-4): sunucunun üç biçimi Mesajlar sekmesine; kullanıcı adından sohbet tahmin edilmez. */
  ['/mesajlar?kutu=istekler', { tur: 'mesajlar', kutu: 'istekler' }],
  ['/mesajlar', { tur: 'mesajlar', kutu: 'gelen' }],
  ['/mesajlar/', { tur: 'mesajlar', kutu: 'gelen' }],
  ['/mesajlar?kutu=gelen', { tur: 'mesajlar', kutu: 'gelen' }],
  ['/mesajlar?kutu=istekler2', { tur: 'mesajlar', kutu: 'gelen' }],
  ['/mesajlar/ayse.yilmaz', { tur: 'mesajlar', kutu: 'gelen' }],
  ['/mesajlar/ayse/fazla', null],
  /* Topluluk (B6-5): paylaşım ayrıntısı uuid ile; ağ adresleri Topluluk sekmesine. */
  ['/paylasim/AAAAAAAA-0000-4000-8000-000000000001', { tur: 'paylasim', id: 'aaaaaaaa-0000-4000-8000-000000000001' }],
  ['/paylasim/aaaaaaaa-0000-4000-8000-000000000001/', { tur: 'paylasim', id: 'aaaaaaaa-0000-4000-8000-000000000001' }],
  ['/paylasim/x', null],
  ['/paylasim/aaaaaaaa-0000-4000-8000-000000000001/fazla', null],
  ['/agim', { tur: 'topluluk' }],
  ['/agim/baglantilar', { tur: 'topluluk' }],
  ['/agimx', null],
  ['/profil/kullanici', null],
  ['/profil', null],
  ['/sirket/ilanlar', null],
  ['/yonetim/onay', null],
  ['https://ornek.com/ilan/a-3f2a1b9c', null],
  ['//ornek.com/cv', null],
  [null, null],
])('hedef %s → %j', (adres, beklenen) => {
  expect(bildirimHedefi(adres)).toEqual(beklenen);
});

test('önek → kimlik: yayındaki ilanlarda aralık sorgusu, 2 sınırı; yalnız tam 1 satır', async () => {
  const z = zincir({ data: [{ id: '3f2a1b9c-1111-2222-3333-444444444444' }], error: null });
  const from = jest.fn(() => z);
  expect(await ilanKimliginiCoz('3f2a1b9c', { from } as never)).toBe('3f2a1b9c-1111-2222-3333-444444444444');
  expect(from).toHaveBeenCalledWith('listings');
  expect(z.eq).toHaveBeenCalledWith('status', 'published');
  expect(z.gte).toHaveBeenCalledWith('id', '3f2a1b9c-0000-0000-0000-000000000000');
  expect(z.lte).toHaveBeenCalledWith('id', '3f2a1b9c-ffff-ffff-ffff-ffffffffffff');
  expect(z.limit).toHaveBeenCalledWith(2);
  expect(await ilanKimliginiCoz('3f2a1b9c', { from: () => zincir({ data: [], error: null }) } as never)).toBeNull();
  expect(await ilanKimliginiCoz('3f2a1b9c', { from: () => zincir({ data: [{ id: 'a' }, { id: 'b' }], error: null }) } as never)).toBeNull();
  const sorgusuz = jest.fn();
  expect(await ilanKimliginiCoz('xyz', { from: sorgusuz } as never)).toBeNull();
  expect(sorgusuz).not.toHaveBeenCalled();
});

test('satır zamanı: bugün ve dün Türkiye saati, sonra ilan kartının etiketi; toLocale yok', () => {
  const simdi = new Date('2026-12-12T15:00:00Z');
  expect(bildirimZamani('2026-12-12T09:05:00.000+00:00', simdi)).toBe('12:05');
  expect(bildirimZamani('2026-12-11T09:05:00Z', simdi)).toBe('12:05');
  expect(bildirimZamani('2026-12-11T22:30:00Z', simdi)).toBe('01:30');
  expect(bildirimZamani('2026-12-09T09:05:00Z', simdi)).toBe('3 gün önce');
  expect(bildirimZamani('2026-11-28T09:05:00Z', simdi)).toBe('28 Kas');
  expect(bildirimZamani('bozuk', simdi)).toBe('');
});

/* Kaynak denetimi (zil yalnız girişte, insert yok, push yok) bildirim-kaynak.test.js'te: Node tipleri tsconfig'te yok. */
