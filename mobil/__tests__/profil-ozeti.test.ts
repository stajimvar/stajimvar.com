/**
 * Profil özeti (Profil v3) — sayaçlar, kendi paylaşımlarım, başlık, katılma
 * metni, Hakkında ve Eğitim. Sahte istemci; ağ yok, yazma yok.
 * Kural: sıfır uydurulmaz (okunamayan sayaç null), takipçi okunmaz (Takip —
 * kişinin takip ettiği — 14 Aralık 2026'dan beri okunuyor), taslak ve arşiv
 * ızgaraya girmez, yıl uydurulmaz, öğrenciye özgü parçalar rolle değil
 * student_profiles satırıyla görünür.
 */
import {
  EGITIM_DUZEYI_ETIKET,
  egitimSatirlari,
  hakkindaMetni,
  katilmaMetni,
  kendiPaylasimlarimiGetir,
  ogrenciSatiriVarMi,
  ogrenciSatirlariGorunur,
  paylasimlariGetir,
  profilBasligiOku,
  profilSayaclariGetir,
} from '../src/veri/profil-ozeti';
import { PAYLASIM_ALANLARI, SosyalHata } from '../src/veri/topluluk';

/* Node tipleri eklenmeden (hesap-sil.test.ts ile aynı kalıp). */
declare const require: (m: string) => any;
declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };

jest.mock('expo-secure-store', () => ({}));

describe('sayaçlar', () => {
  const rpcIstemci = (yanit: unknown) => ({ rpc: jest.fn().mockResolvedValue(yanit) });

  /*
    v3'te yalnız paylaşım ve bağlantı dönüyordu. Kullanıcı 14 Aralık 2026'da
    Takip sayacını istedi (`takip`: kişinin takip ettiği). Takipçi kararı
    değişmedi: `takipci` sütunu satırdan hiç OKUNMUYOR — erişimi sayan bir
    satırla denetleniyor, yalnız sonuçta olmaması yetmez.
  */
  test('sosyal_sayaclar RPC\'si: paylaşım, bağlantı ve takip; takipçi hiç okunmuyor', async () => {
    const okunan: string[] = [];
    const satir = new Proxy({ paylasim: 6, baglanti: 3, takipci: 4, takip: 12 } as Record<string, number>, {
      get: (h, k) => {
        if (typeof k === 'string') okunan.push(k);
        return h[k as string];
      },
    });
    const i = rpcIstemci({ data: [satir], error: null });
    const x = await profilSayaclariGetir('u1', i as never);
    expect(i.rpc).toHaveBeenCalledWith('sosyal_sayaclar', { hedef: 'u1' });
    expect(x).toEqual({ paylasim: 6, baglanti: 3, takip: 12 });
    expect(Object.keys(x ?? {})).not.toContain('takipci');
    expect(okunan).toContain('takip');
    expect(okunan).not.toContain('takipci');
  });

  test('başkasının profilinde de aynı çağrı: hedef o kişinin kimliği', async () => {
    const i = rpcIstemci({ data: [{ paylasim: 1, baglanti: 0, takip: 2 }], error: null });
    expect(await profilSayaclariGetir('baska', i as never)).toEqual({ paylasim: 1, baglanti: 0, takip: 2 });
    expect(i.rpc).toHaveBeenCalledWith('sosyal_sayaclar', { hedef: 'baska' });
  });

  test('sıfır satır, hata ya da atılan istisna: null (sayaç çizilmez, 0 uydurulmaz)', async () => {
    expect(await profilSayaclariGetir('u1', rpcIstemci({ data: [], error: null }) as never)).toBeNull();
    expect(await profilSayaclariGetir('u1', rpcIstemci({ data: null, error: { message: 'x' } }) as never)).toBeNull();
    expect(await profilSayaclariGetir('u1', { rpc: jest.fn().mockRejectedValue(new Error('ağ')) } as never)).toBeNull();
  });

  test('bozuk değer yalnız o sayacı düşürür; gerçek sıfır sıfırdır', async () => {
    const x = await profilSayaclariGetir('u1', rpcIstemci({ data: { paylasim: 0, baglanti: 'abc', takip: -1 }, error: null }) as never);
    expect(x).toEqual({ paylasim: 0, baglanti: null, takip: null });
  });
});

describe('kendi paylaşımlarım', () => {
  function istemci(yanit: unknown) {
    const z: Record<string, jest.Mock> = {};
    for (const ad of ['select', 'eq', 'neq', 'is']) z[ad] = jest.fn(() => z);
    z.order = jest.fn(() => Promise.resolve(yanit));
    return { z, from: jest.fn(() => z) };
  }

  test('posts: kendi satırı, yalnız hazır ve arşivsiz, yeniden eskiye; kapak sıraya göre', async () => {
    const i = istemci({
      data: [
        { id: 'p1', aciklama: 'Atölye', kitle: 'baglantilarim', created_at: '2026-12-01T10:00:00Z', archived_at: null, post_media: [
          { sira: 2, storage_path: 'u1/b.jpg', alt: null, genislik: 10, yukseklik: 10 },
          { sira: 1, storage_path: 'u1/a.jpg', alt: 'kumaş', genislik: 10, yukseklik: 10 },
        ] },
        { id: 'p2', aciklama: 'Yalnız metin', kitle: 'alan-toplulugum', created_at: '2026-11-01T10:00:00Z', archived_at: null, post_media: [] },
      ],
      error: null,
    });
    const liste = await kendiPaylasimlarimiGetir('u1', i as never);
    expect(i.from).toHaveBeenCalledWith('posts');
    expect(i.z.select).toHaveBeenCalledWith(PAYLASIM_ALANLARI);
    expect(i.z.eq).toHaveBeenCalledWith('author_id', 'u1');
    expect(i.z.eq).toHaveBeenCalledWith('durum', 'hazir');
    /* Kulüpte yazılan profilde görünmez; RLS o satırı yazara verdiği için süzgeç burada. */
    expect(i.z.neq).toHaveBeenCalledWith('kitle', 'kulup');
    expect(i.z.is).toHaveBeenCalledWith('archived_at', null);
    expect(i.z.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(liste.map((p) => [p.id, p.gorselSayisi, p.kapakYolu])).toEqual([
      ['p1', 2, 'u1/a.jpg'],
      ['p2', 0, null],
    ]);
  });

  test('hata: SosyalHata, ağ hatası "baglanti" koduyla ayrılıyor', async () => {
    await expect(kendiPaylasimlarimiGetir('u1', istemci({ data: null, error: { message: 'Network request failed' } }) as never)).rejects.toMatchObject({
      kod: 'baglanti',
    });
    const e = await kendiPaylasimlarimiGetir('u1', istemci({ data: null, error: { message: 'permission denied' } }) as never).catch((x) => x);
    expect(e).toBeInstanceOf(SosyalHata);
    expect(e.kod).toBe('sunucu');
  });

  test('başkasının ızgarası aynı süzgeçle (web paylasimlariGetir): author_id, hazır, arşivsiz; görünürlük RLS\'te', async () => {
    const i = istemci({ data: [], error: null });
    expect(await paylasimlariGetir('baska', i as never)).toEqual([]);
    expect(i.z.eq).toHaveBeenCalledWith('author_id', 'baska');
    expect(i.z.eq).toHaveBeenCalledWith('durum', 'hazir');
    expect(i.z.is).toHaveBeenCalledWith('archived_at', null);
    /* Kitle süzgeci istemcide yok: web'de de yok, karar sunucuda. */
    expect(i.z.eq).toHaveBeenCalledTimes(2);
  });
});

describe('öğrenci satırı kuralı (rol değil veri)', () => {
  function istemci(yanit: unknown) {
    const z: Record<string, jest.Mock> = {};
    z.select = jest.fn(() => z);
    z.eq = jest.fn(() => z);
    z.maybeSingle = jest.fn(() => Promise.resolve(yanit));
    return { z, from: jest.fn(() => z) };
  }

  test('student_profiles kendi satırı: yalnız id okunur; var / yok / okunamadı ayrı', async () => {
    const i = istemci({ data: { id: 'u1' }, error: null });
    expect(await ogrenciSatiriVarMi('u1', i as never)).toBe(true);
    expect(i.from).toHaveBeenCalledWith('student_profiles');
    expect(i.z.select).toHaveBeenCalledWith('id');
    expect(i.z.eq).toHaveBeenCalledWith('id', 'u1');
    expect(await ogrenciSatiriVarMi('u1', istemci({ data: null, error: null }) as never)).toBe(false);
    expect(await ogrenciSatiriVarMi('u1', istemci({ data: null, error: { message: 'x' } }) as never)).toBeNull();
  });

  test('satır varsa görünür (yönetici dahil); yoksa gizli (şirket dahil); bilinmiyorsa rol yedeği', () => {
    expect(ogrenciSatirlariGorunur(true, 'admin')).toBe(true);
    expect(ogrenciSatirlariGorunur(true, 'company')).toBe(true);
    expect(ogrenciSatirlariGorunur(true, 'student')).toBe(true);
    expect(ogrenciSatirlariGorunur(false, 'company')).toBe(false);
    expect(ogrenciSatirlariGorunur(false, 'student')).toBe(false);
    expect(ogrenciSatirlariGorunur(null, 'admin')).toBe(false);
    expect(ogrenciSatirlariGorunur(null, 'company')).toBe(false);
    expect(ogrenciSatirlariGorunur(null, 'student')).toBe(true);
    expect(ogrenciSatirlariGorunur(null, null)).toBe(true);
  });
});

describe('başlık', () => {
  function istemci(sosyal: unknown, hesap: unknown) {
    const tablo = (yanit: unknown) => {
      const z: Record<string, jest.Mock> = {};
      z.select = jest.fn(() => z);
      z.eq = jest.fn(() => z);
      z.maybeSingle = jest.fn(() => Promise.resolve(yanit));
      return z;
    };
    const t = { social_profiles: tablo(sosyal), profiles: tablo(hesap) };
    return { t, from: jest.fn((ad: 'social_profiles' | 'profiles') => t[ad]) };
  }

  test('kendi sosyal satırı ve profiles.created_at; paylaşabilir web\'in kapısıyla', async () => {
    const i = istemci(
      { data: { username: 'ada', biyografi: ' Moda ', resmi_mi: false, sector_id: 's1', yayinda_mi: true, avatar_path: 'u1/avatar.jpg' }, error: null },
      { data: { created_at: '2026-08-10T09:00:00Z' }, error: null },
    );
    const b = await profilBasligiOku('u1', i as never);
    expect(i.t.social_profiles.eq).toHaveBeenCalledWith('profile_id', 'u1');
    expect(i.t.profiles.eq).toHaveBeenCalledWith('id', 'u1');
    /* v4: avatar_path depolama yolu olarak geliyor (adres değil); ekran oturumla indiriyor. */
    expect(i.t.social_profiles.select).toHaveBeenCalledWith(expect.stringContaining('avatar_path'));
    expect(b).toEqual({ kullaniciAdi: 'ada', resmiMi: false, biyografi: 'Moda', katilmaAni: '2026-08-10T09:00:00Z', avatarYolu: 'u1/avatar.jpg', sirketId: null, paylasabilir: true });
  });

  test('biri okunamazsa yalnız onun alanları boş; tik yalnız resmi_mi === true', async () => {
    const b = await profilBasligiOku('u1', istemci({ data: null, error: { message: 'x' } }, { data: { created_at: '2026-08-10T09:00:00Z' }, error: null }) as never);
    expect(b).toEqual({ kullaniciAdi: null, resmiMi: false, biyografi: null, katilmaAni: '2026-08-10T09:00:00Z', avatarYolu: null, sirketId: null, paylasabilir: false });
    const r = await profilBasligiOku('u1', istemci({ data: { resmi_mi: 'true', yayinda_mi: true }, error: null }, { data: null, error: null }) as never);
    expect(r.resmiMi).toBe(false);
    expect(r.paylasabilir).toBe(false);
  });
});

test('katılma metni web\'in cümlesi ve yıl eki; Türkiye saatine göre ay; geçersizse null', () => {
  expect(katilmaMetni('2026-08-10T09:00:00Z')).toBe("Ağustos 2026'da katıldı");
  expect(katilmaMetni('2027-01-15T09:00:00Z')).toBe("Ocak 2027'de katıldı");
  expect(katilmaMetni('2030-03-01T09:00:00Z')).toBe("Mart 2030'da katıldı");
  /* UTC 31 Ağustos 22:30 = Türkiye 1 Eylül 01:30. */
  expect(katilmaMetni('2026-08-31T22:30:00Z')).toBe("Eylül 2026'da katıldı");
  expect(katilmaMetni(null)).toBeNull();
  expect(katilmaMetni('bozuk')).toBeNull();
});

test('Hakkında: önce CV Hakkımda, yoksa sosyal biyografi, ikisi de yoksa null', () => {
  expect(hakkindaMetni({ bio: ' Tasarım öğrencisi ' }, { biyografi: 'Moda' })).toBe('Tasarım öğrencisi');
  expect(hakkindaMetni({ bio: '' }, { biyografi: 'Moda' })).toBe('Moda');
  expect(hakkindaMetni(null, null)).toBeNull();
});

describe('Eğitim', () => {
  const temel = { university: 'MSGSÜ', department: 'Giyim Üretim', gradeLevel: '2. Sınıf' as const };

  test('student_educations varsa onlar; düzey adı, bölüm ve dönem; yıl uydurulmaz', () => {
    const s = egitimSatirlari({
      ...temel,
      educations: [
        { id: 'e1', school: 'MSGSÜ', department: 'Giyim', level: 'lisans', startYear: 2024, endYear: null, ongoing: true, gpa: null },
        { id: 'e2', school: 'Anadolu Lisesi', department: '', level: 'lise', startYear: null, endYear: 2024, ongoing: false, gpa: null },
        { id: 'e3', school: '  ', department: '', level: null, startYear: null, endYear: null, ongoing: false, gpa: null },
      ],
    });
    expect(s).toEqual([
      { anahtar: 'e1', okul: 'MSGSÜ', alt: 'Lisans · Giyim', donem: '2024 – devam ediyor' },
      { anahtar: 'e2', okul: 'Anadolu Lisesi', alt: 'Lise', donem: '2024' },
    ]);
  });

  test('kayıt yoksa profilin okul/bölüm/sınıf\'ı tek satır; okul da yoksa boş', () => {
    expect(egitimSatirlari({ ...temel, educations: [] })).toEqual([{ anahtar: 'profil', okul: 'MSGSÜ', alt: 'Giyim Üretim · 2. Sınıf', donem: '' }]);
    expect(egitimSatirlari({ university: '', department: 'X', gradeLevel: '', educations: [] })).toEqual([]);
    expect(egitimSatirlari(null)).toEqual([]);
  });

  test('düzey adları web\'in EGITIM_DUZEYI_ETIKET\'iyle birebir', () => {
    const web = readFileSync(join(__dirname, '../../src/components/profil/form-siniflari.ts'), 'utf8');
    for (const [anahtar, ad] of Object.entries(EGITIM_DUZEYI_ETIKET)) expect([anahtar, web.includes(`${anahtar}: '${ad}'`)]).toEqual([anahtar, true]);
  });
});
