/**
 * Mesajlar (mobil B6-4): web'le aynı RPC'ler, aynı mesaj sorgusu, aynı
 * hata cümleleri. Sahte istemci; ağ yok.
 */
import {
  anDamgasi,
  CUMLELER,
  gelenKutusunuDinle,
  gorusmeDavetineYanit,
  ISTEK_MESAJ_SINIRI,
  istegiKabulEt,
  istegiSil,
  karsiAdi,
  MESAJ_EN_UZUN,
  MESAJ_SECIMI,
  MesajHatasi,
  mesajGonder,
  mesajlariGetir,
  mesajSayaclariniGetir,
  okunduIsaretle,
  rozetMetni,
  sohbetiDinle,
  sohbetlerimiGetir,
  sohbetOzetiGetir,
  tekilAd,
} from '../src/veri/mesaj';
import { gorulduMu, gunAyraci, istekHakki, kalanKarakter, saatMetni, sonMesajOnizlemesi } from '../src/ortak/ortak';

jest.mock('expo-secure-store', () => ({}));

/* Zincir: çağrılar kaydedilir, sonuç `sonuc` ile verilir. */
function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'order', 'limit', 'lt', 'insert', 'update', 'delete', 'upsert']) z[ad] = jest.fn(() => z);
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

const rpcIstemci = (sonuc: unknown) => {
  const rpc = jest.fn(() => Promise.resolve(sonuc));
  return { rpc, istemci: { rpc } as never };
};

const SOHBET_SATIRI = {
  sohbet_id: 's1',
  karsi_id: 'k1',
  karsi_kullanici_adi: 'ayse',
  karsi_gorunen_ad: null,
  karsi_avatar_path: 'k1/a.jpg',
  karsi_logo_url: null,
  karsi_resmi_mi: true,
  durum: 'istek',
  ben_baslattim: false,
  son_mesaj: 'Merhaba',
  son_mesaj_benim: false,
  son_mesaj_at: '2026-12-12T09:30:00.123456+00:00',
  okunmamis: '2',
  karsi_okundu_at: null,
};

const MESAJ_SATIRI = (id: string, an: string, ek: Record<string, unknown> = {}) => ({
  id,
  sohbet_id: 's1',
  gonderen: 'k1',
  metin: 'Selam',
  created_at: an,
  davet_ilan_id: null,
  davet_durumu: null,
  davet_yanit_at: null,
  ...ek,
});

test('sabitler web ile aynı', () => {
  expect(MESAJ_EN_UZUN).toBe(2000);
  expect(ISTEK_MESAJ_SINIRI).toBe(3);
});

test('sohbetlerim: kutu parametresi ve web dönüştürücüsünün alan adları', async () => {
  const { rpc, istemci } = rpcIstemci({ data: [SOHBET_SATIRI], error: null });
  const liste = await sohbetlerimiGetir('istekler', istemci);
  expect(rpc).toHaveBeenCalledWith('sohbetlerim', { p_kutu: 'istekler' });
  expect(liste).toEqual([
    {
      sohbetId: 's1',
      karsiId: 'k1',
      karsiKullaniciAdi: 'ayse',
      karsiGorunenAd: null,
      karsiAvatarYolu: 'k1/a.jpg',
      karsiLogoAdresi: null,
      karsiResmiMi: true,
      durum: 'istek',
      benBaslattim: false,
      sonMesaj: 'Merhaba',
      sonMesajBenim: false,
      sonMesajAni: '2026-12-12T09:30:00.123456+00:00',
      okunmamis: 2,
      karsiOkunduAni: null,
    },
  ]);
  await sohbetlerimiGetir(undefined, istemci);
  expect(rpc).toHaveBeenLastCalledWith('sohbetlerim', { p_kutu: 'gelen' });
  expect(karsiAdi(liste[0])).toBe('@ayse');
  expect(karsiAdi({ karsiGorunenAd: 'Ayşe', karsiKullaniciAdi: 'ayse' })).toBe('Ayşe');
  expect(karsiAdi({ karsiGorunenAd: null, karsiKullaniciAdi: null })).toBeNull();
});

test('özet iki kutuda aranır; yoksa null', async () => {
  const rpc = jest.fn((_ad: string, arg: { p_kutu: string }) =>
    Promise.resolve({ data: arg.p_kutu === 'istekler' ? [SOHBET_SATIRI] : [], error: null }),
  );
  expect((await sohbetOzetiGetir('s1', { rpc } as never))?.sohbetId).toBe('s1');
  expect(rpc.mock.calls.map((c) => c[1])).toEqual([{ p_kutu: 'gelen' }, { p_kutu: 'istekler' }]);
  expect(await sohbetOzetiGetir('yok', { rpc } as never)).toBeNull();
});

test('mesaj_sayaclari: boş argüman; hata ya da boş yanıt → null (0 uydurulmaz)', async () => {
  const { rpc, istemci } = rpcIstemci({ data: [{ okunmamis_sohbet: 2, bekleyen_istek: '1' }], error: null });
  expect(await mesajSayaclariniGetir(istemci)).toEqual({ okunmamisSohbet: 2, bekleyenIstek: 1 });
  expect(rpc).toHaveBeenCalledWith('mesaj_sayaclari', {});
  expect(await mesajSayaclariniGetir(rpcIstemci({ data: null, error: { message: 'x' } }).istemci)).toBeNull();
  expect(await mesajSayaclariniGetir(rpcIstemci({ data: [], error: null }).istemci)).toBeNull();
  expect(rozetMetni(null)).toBeNull();
  expect(rozetMetni(0)).toBeNull();
  expect(rozetMetni(7)).toBe('7');
  expect(rozetMetni(120)).toBe('99+');
});

test('mesajlar sorgusu: web seçimi, sohbet süzgeci, yeniden eskiye, 50 sınırı, eskiden yeniye döner', async () => {
  const z = zincir({ data: [MESAJ_SATIRI('m2', '2026-12-12T10:00:00Z'), MESAJ_SATIRI('m1', '2026-12-12T09:00:00Z')], error: null });
  const from = jest.fn(() => z);
  const liste = await mesajlariGetir('s1', undefined, undefined, { from } as never);
  expect(from).toHaveBeenCalledWith('mesajlar');
  expect(z.select).toHaveBeenCalledWith('id, sohbet_id, gonderen, metin, created_at, davet_ilan_id, davet_durumu, davet_yanit_at');
  expect(MESAJ_SECIMI).toBe('id, sohbet_id, gonderen, metin, created_at, davet_ilan_id, davet_durumu, davet_yanit_at');
  expect(z.eq).toHaveBeenCalledWith('sohbet_id', 's1');
  expect(z.order).toHaveBeenCalledWith('created_at', { ascending: false });
  expect(z.limit).toHaveBeenCalledWith(50);
  expect(z.lt).not.toHaveBeenCalled();
  expect(liste.map((m) => m.id)).toEqual(['m1', 'm2']);
  expect(liste[0]).toEqual({
    id: 'm1', sohbetId: 's1', gonderen: 'k1', metin: 'Selam', olusturmaAni: '2026-12-12T09:00:00Z',
    davetIlanId: null, davetDurumu: null, davetYanitAni: null,
  });
  for (const ad of ['insert', 'update', 'delete', 'upsert']) expect(z[ad]).not.toHaveBeenCalled();
});

test('yukarı sayfa: onceki HAM damgayla lt; hata → cümle', async () => {
  const z = zincir({ data: [], error: null });
  await mesajlariGetir('s1', '2026-12-12T09:00:00.123456+00:00', undefined, { from: () => z } as never);
  expect(z.lt).toHaveBeenCalledWith('created_at', '2026-12-12T09:00:00.123456+00:00');
  await expect(mesajlariGetir('s1', undefined, undefined, { from: () => zincir({ data: null, error: { message: 'x' } }) } as never)).rejects.toThrow(
    'Mesajlar alınamadı. Bağlantını kontrol edip yeniden dene.',
  );
});

test('mesaj_gonder: parametreler aynen; dönen SUNUCU satırı (dizi ya da tek)', async () => {
  const { rpc, istemci } = rpcIstemci({ data: [MESAJ_SATIRI('m9', '2026-12-12T10:00:00Z', { gonderen: 'ben' })], error: null });
  const m = await mesajGonder('k1', 'Merhaba', istemci);
  expect(rpc).toHaveBeenCalledWith('mesaj_gonder', { p_alici: 'k1', p_metin: 'Merhaba' });
  expect(m.id).toBe('m9');
  expect((await mesajGonder('k1', 'x', rpcIstemci({ data: MESAJ_SATIRI('m8', 'x'), error: null }).istemci)).id).toBe('m8');
});

test('istek ve davet RPC adları ve parametreleri', async () => {
  const a = rpcIstemci({ data: null, error: null });
  await istegiKabulEt('s1', a.istemci);
  expect(a.rpc).toHaveBeenCalledWith('sohbet_istegini_kabul_et', { p_sohbet: 's1' });
  await istegiSil('s1', a.istemci);
  expect(a.rpc).toHaveBeenCalledWith('sohbet_istegini_sil', { p_sohbet: 's1' });
  await okunduIsaretle('s1', a.istemci);
  expect(a.rpc).toHaveBeenCalledWith('sohbet_okundu', { p_sohbet: 's1' });

  const d = rpcIstemci({ data: [MESAJ_SATIRI('m3', 'x', { davet_ilan_id: 'i1', davet_durumu: 'kabul' })], error: null });
  const m = await gorusmeDavetineYanit('m3', true, d.istemci);
  expect(d.rpc).toHaveBeenCalledWith('gorusme_davetine_yanit', { p_mesaj: 'm3', p_kabul: true });
  expect(m).toMatchObject({ davetIlanId: 'i1', davetDurumu: 'kabul' });
});

test('okundu hatası sessiz (fırlatılmaz)', async () => {
  await expect(okunduIsaretle('s1', { rpc: () => Promise.resolve({ error: { message: 'x' } }) } as never)).resolves.toBeUndefined();
  await expect(okunduIsaretle('s1', { rpc: () => Promise.reject(new Error('ağ')) } as never)).resolves.toBeUndefined();
});

test.each([
  ['istek-bekliyor', 'İsteğin kabul edilene kadar en çok 3 mesaj gönderebilirsin.'],
  ['cok-hizli', 'Çok hızlı mesaj gönderiyorsun. Biraz bekleyip yeniden dene.'],
  ['engel', 'Bu kişiyle mesajlaşamazsın.'],
  ['davet-yok', 'Bu davet artık yanıt beklemiyor.'],
  ['mesaj-cok-uzun', 'Mesaj en fazla 2000 karakter olabilir.'],
])('sunucu kodu %s → web cümlesi', async (kod, cumle) => {
  expect(CUMLELER[kod]).toBe(cumle);
  const hata = await mesajGonder('k1', 'x', rpcIstemci({ data: null, error: { message: kod } }).istemci).catch((e) => e);
  expect(hata).toBeInstanceOf(MesajHatasi);
  expect(hata).toMatchObject({ message: cumle, kod });
});

test('kod details içinde de tanınır; 42501 oturum; ağ ve tanınmayan hata ham metin basmaz', async () => {
  const d = await istegiSil('s1', rpcIstemci({ error: { message: 'P0001', details: 'istek-yok' } }).istemci).catch((e) => e);
  expect(d).toMatchObject({ kod: 'istek-yok', message: 'Bu istek artık yok ya da zaten kabul edilmiş.' });
  const o = await istegiKabulEt('s1', rpcIstemci({ error: { code: '42501', message: 'permission denied for table mesajlar' } }).istemci).catch((e) => e);
  expect(o).toMatchObject({ kod: 'oturum-yok', message: 'Oturumun kapanmış görünüyor. Yeniden giriş yap.' });
  const ag = await sohbetlerimiGetir('gelen', rpcIstemci({ error: { message: 'TypeError: Network request failed' } }).istemci).catch((e) => e);
  expect(ag).toMatchObject({ kod: 'baglanti', message: 'Sohbetler alınamadı. Bağlantını kontrol edip yeniden dene.' });
  const ham = await gorusmeDavetineYanit('m', false, rpcIstemci({ error: { message: 'relation "x" does not exist' } }).istemci).catch((e) => e);
  expect(ham).toMatchObject({ kod: 'sunucu', message: 'Yanıt kaydedilemedi. Bağlantını kontrol edip yeniden dene.' });
});

/* Realtime sahte kanal: .on kayıtları, .subscribe, removeChannel. */
function kanalIstemci() {
  const kayitlar: { ayar: Record<string, string>; cb: (y: unknown) => void }[] = [];
  type Kanal = { on: jest.Mock; subscribe: jest.Mock };
  const kanal: Kanal = {
    on: jest.fn((_tur: string, ayar: Record<string, string>, cb: (y: unknown) => void): Kanal => {
      kayitlar.push({ ayar, cb });
      return kanal;
    }),
    subscribe: jest.fn((): Kanal => kanal),
  };
  const channel = jest.fn((_ad: string) => kanal);
  const removeChannel = jest.fn(() => Promise.resolve('ok'));
  return { kanal, kayitlar, channel, removeChannel, istemci: { channel, removeChannel } as never };
}

test('sohbetiDinle: web süzgeçleri, olay dönüşümü, temizleyici removeChannel', () => {
  const k = kanalIstemci();
  const mesaj = jest.fn();
  const guncelleme = jest.fn();
  const okuma = jest.fn();
  const kapat = sohbetiDinle('s1', { mesaj, guncelleme, okuma }, k.istemci);
  expect(k.channel.mock.calls[0][0]).toMatch(/^sohbet:s1:.+/);
  expect(k.kayitlar.map((x) => x.ayar)).toEqual([
    { event: 'INSERT', schema: 'public', table: 'mesajlar', filter: 'sohbet_id=eq.s1' },
    { event: 'UPDATE', schema: 'public', table: 'mesajlar', filter: 'sohbet_id=eq.s1' },
    { event: '*', schema: 'public', table: 'sohbet_okumalari', filter: 'sohbet_id=eq.s1' },
  ]);
  expect(k.kanal.on.mock.calls.every((c: unknown[]) => c[0] === 'postgres_changes')).toBe(true);
  expect(k.kanal.subscribe).toHaveBeenCalledTimes(1);
  k.kayitlar[0].cb({ new: MESAJ_SATIRI('m1', 'x') });
  expect(mesaj).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1', sohbetId: 's1' }));
  k.kayitlar[1].cb({ new: MESAJ_SATIRI('m1', 'x', { davet_durumu: 'red' }) });
  expect(guncelleme).toHaveBeenCalledWith(expect.objectContaining({ davetDurumu: 'red' }));
  k.kayitlar[2].cb({ new: { profil_id: 'k1', okundu_at: '2026-12-12T10:00:00Z' } });
  k.kayitlar[2].cb({ new: {} });
  expect(okuma.mock.calls).toEqual([['k1', '2026-12-12T10:00:00Z']]);
  expect(k.removeChannel).not.toHaveBeenCalled();
  kapat();
  expect(k.removeChannel).toHaveBeenCalledWith(k.kanal);
});

test('gelenKutusunuDinle: mesajlar INSERT + sohbetler *, yalnız tetikler; temizleyici removeChannel', () => {
  const k = kanalIstemci();
  const degisti = jest.fn();
  const kapat = gelenKutusunuDinle(degisti, k.istemci);
  expect(k.channel.mock.calls[0][0]).toMatch(/^gelen-kutusu:.+/);
  expect(k.kayitlar.map((x) => x.ayar)).toEqual([
    { event: 'INSERT', schema: 'public', table: 'mesajlar' },
    { event: '*', schema: 'public', table: 'sohbetler' },
  ]);
  k.kayitlar[0].cb({ new: { okunmamis: 99 } });
  expect(degisti).toHaveBeenCalledWith();
  kapat();
  expect(k.removeChannel).toHaveBeenCalledWith(k.kanal);
});

test('kanal adı tekil ve crypto kullanmıyor', () => {
  const asil = (globalThis as { crypto?: unknown }).crypto;
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
  try {
    const adlar = new Set(Array.from({ length: 200 }, () => tekilAd()));
    expect(adlar.size).toBe(200);
    const k = kanalIstemci();
    sohbetiDinle('s1', {}, k.istemci);
    sohbetiDinle('s1', {}, k.istemci);
    gelenKutusunuDinle(() => undefined, k.istemci);
    gelenKutusunuDinle(() => undefined, k.istemci);
    const kanalAdlari = k.channel.mock.calls.map((c) => c[0]);
    expect(new Set(kanalAdlari).size).toBe(4);
  } finally {
    Object.defineProperty(globalThis, 'crypto', { value: asil, configurable: true, writable: true });
  }
});

test('Postgres damgası Hermes için düzeltilir; ortak saf kurallar web ile aynı sonucu verir', () => {
  expect(anDamgasi('2026-12-12 09:30:00.123456+00')).toBe('2026-12-12T09:30:00.123+00:00');
  expect(Number.isNaN(Date.parse(anDamgasi('2026-12-12T09:30:00.123456+00:00')))).toBe(false);
  const simdi = new Date(2026, 11, 12, 15, 0);
  expect(gunAyraci(new Date(2026, 11, 12, 9, 0).toISOString(), simdi)).toBe('Bugün');
  expect(gunAyraci(new Date(2026, 11, 11, 23, 50).toISOString(), simdi)).toBe('Dün');
  expect(gunAyraci(new Date(2026, 8, 6, 12, 0).toISOString(), simdi)).toBe('6 Eylül 2026');
  expect(saatMetni(new Date(2026, 11, 12, 14, 5).toISOString())).toBe('14:05');
  expect(gorulduMu('2026-12-12T10:00:00Z', '2026-12-12T10:01:00Z')).toBe(true);
  expect(gorulduMu('2026-12-12T10:00:00Z', null)).toBe(false);
  expect(sonMesajOnizlemesi('Selam', true)).toBe('Sen: Selam');
  expect(kalanKarakter('a'.repeat(1800), 2000)).toBeNull();
  expect(kalanKarakter('a'.repeat(1990), 2000)).toBe(10);
  expect(istekHakki(1, 3)).toBe(2);
  expect(istekHakki(5, 3)).toBe(0);
});
