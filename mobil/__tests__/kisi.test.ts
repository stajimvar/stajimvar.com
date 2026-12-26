/**
 * Başkasının profili (mobil, salt okunur, 14 Aralık 2026) — veri eşleme,
 * kullanıcı adıyla okuma, okul, öğrenci kimliği kuralı ve paylaşım
 * kartındaki yazar dokunuşunun hedefi. Sahte istemci; ağ yok, yazma yok.
 */
import { bolumSinifMetni, GORUNTULENEMIYOR, KISI_ALANLARI, kisiOkulu, kisiProfiliOku, kisiSatiriCevir, ogrenciKimligiCizilir, yazarHedefi } from '../src/veri/kisi';
import { SosyalHata } from '../src/veri/topluluk';

jest.mock('expo-secure-store', () => ({}));

function istemci(yanit: unknown) {
  const z: Record<string, jest.Mock> = {};
  z.select = jest.fn(() => z);
  z.eq = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(yanit));
  return { z, from: jest.fn(() => z) };
}

const SATIR = {
  profile_id: 'p9',
  username: 'ada.yilmaz',
  gorunen_ad: ' Ada Yılmaz ',
  biyografi: 'Moda tasarımı öğrencisi',
  sinif_etiketi: '2. Sınıf',
  sehir: 'İstanbul',
  resmi_mi: false,
  sirket_id: null,
  avatar_path: 'p9/avatar.jpg',
  created_at: '2026-08-10T09:00:00Z',
  departments: { ad: 'Giyim Üretim Teknolojisi' },
};

describe('kisiProfiliOku', () => {
  test('social_profiles: normalleştirilmiş kullanıcı adıyla, yalnız ekranın sütunları', async () => {
    const i = istemci({ data: SATIR, error: null });
    const p = await kisiProfiliOku('  Ada.Yilmaz ', i as never);
    expect(i.from).toHaveBeenCalledWith('social_profiles');
    expect(i.z.select).toHaveBeenCalledWith(KISI_ALANLARI);
    expect(i.z.eq).toHaveBeenCalledWith('username', 'ada.yilmaz');
    expect(p).toEqual({
      profilId: 'p9',
      kullaniciAdi: 'ada.yilmaz',
      gorunenAd: 'Ada Yılmaz',
      biyografi: 'Moda tasarımı öğrencisi',
      bolumAdi: 'Giyim Üretim Teknolojisi',
      sinifEtiketi: '2. Sınıf',
      sehir: 'İstanbul',
      katilmaAni: '2026-08-10T09:00:00Z',
      resmiMi: false,
      sirketId: null,
      avatarYolu: 'p9/avatar.jpg',
      logoAdresi: null,
    });
  });

  test('sahibe ait ayarlar ve serbest bölüm metni okunmuyor; takipçi yok', () => {
    for (const yasak of ['yayinda_mi', 'sector_id', 'bolum_etiketi', 'kapak_path', 'takipci']) expect([yasak, KISI_ALANLARI.includes(yasak)]).toEqual([yasak, false]);
  });

  test('satır yok (gizli, engelli ya da ad yok): null — üçü aynı sonuç', async () => {
    expect(await kisiProfiliOku('kimse', istemci({ data: null, error: null }) as never)).toBeNull();
    expect(await kisiProfiliOku('   ', istemci({ data: SATIR, error: null }) as never)).toBeNull();
    expect(GORUNTULENEMIYOR).toBe('Bu profil görüntülenemiyor.');
  });

  test('sunucu/ağ hatası "görüntülenemiyor" değil: SosyalHata (ekran Tekrar dene çizer)', async () => {
    const ag = await kisiProfiliOku('ada', istemci({ data: null, error: { message: 'Network request failed' } }) as never).catch((e) => e);
    expect(ag).toBeInstanceOf(SosyalHata);
    expect(ag.kod).toBe('baglanti');
    const sunucu = await kisiProfiliOku('ada', istemci({ data: null, error: { message: 'permission denied' } }) as never).catch((e) => e);
    expect(sunucu.kod).toBe('sunucu');
  });

  test('boş alanlar null; tik yalnız resmi_mi === true', () => {
    const p = kisiSatiriCevir({ profile_id: 'p1', username: 'x', gorunen_ad: '  ', biyografi: null, resmi_mi: 'true', departments: null });
    expect(p.gorunenAd).toBeNull();
    expect(p.biyografi).toBeNull();
    expect(p.bolumAdi).toBeNull();
    expect(p.avatarYolu).toBeNull();
    expect(p.resmiMi).toBe(false);
  });
});

describe('öğrenci kimliği ve okul', () => {
  test('şirket sayfası ve resmî hesapta okul/bölüm/sınıf çizilmez', () => {
    expect(ogrenciKimligiCizilir({ resmiMi: false, sirketId: null })).toBe(true);
    expect(ogrenciKimligiCizilir({ resmiMi: true, sirketId: null })).toBe(false);
    expect(ogrenciKimligiCizilir({ resmiMi: false, sirketId: 'c1' })).toBe(false);
  });

  test('bölüm · sınıf; boş parça atlanır', () => {
    expect(bolumSinifMetni({ bolumAdi: 'Giyim', sinifEtiketi: '2. Sınıf' })).toBe('Giyim · 2. Sınıf');
    expect(bolumSinifMetni({ bolumAdi: null, sinifEtiketi: '2. Sınıf' })).toBe('2. Sınıf');
    expect(bolumSinifMetni({ bolumAdi: null, sinifEtiketi: null })).toBe('');
  });

  test('okul sosyal_okullari RPC\'sinden; şirket/resmîde hiç sorulmaz; hata null', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [{ profil_id: 'p9', okul: 'MSGSÜ' }], error: null });
    expect(await kisiOkulu({ profilId: 'p9', resmiMi: false, sirketId: null }, { rpc } as never)).toBe('MSGSÜ');
    expect(rpc).toHaveBeenCalledWith('sosyal_okullari', { hedefler: ['p9'] });
    const sorulmaz = jest.fn();
    expect(await kisiOkulu({ profilId: 'p9', resmiMi: true, sirketId: null }, { rpc: sorulmaz } as never)).toBeNull();
    expect(await kisiOkulu({ profilId: 'p9', resmiMi: false, sirketId: 'c1' }, { rpc: sorulmaz } as never)).toBeNull();
    expect(sorulmaz).not.toHaveBeenCalled();
    expect(await kisiOkulu({ profilId: 'p9', resmiMi: false, sirketId: null }, { rpc: jest.fn().mockResolvedValue({ data: null, error: { message: 'x' } }) } as never)).toBeNull();
  });
});

describe('paylaşım kartında yazara dokunuş', () => {
  test('kendi paylaşımı → kendi Profil sekmesi; başkası → /kisi/[kullaniciAdi]; adsız → bağlantı yok', () => {
    expect(yazarHedefi(true, 'ben')).toEqual({ tur: 'kendi' });
    expect(yazarHedefi(true, null)).toEqual({ tur: 'kendi' });
    expect(yazarHedefi(false, 'ada.yilmaz')).toEqual({ tur: 'kisi', kullaniciAdi: 'ada.yilmaz' });
    expect(yazarHedefi(false, null)).toBeNull();
    expect(yazarHedefi(false, '  ')).toBeNull();
  });
});
