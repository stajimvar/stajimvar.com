/**
 * Topluluk (mobil B6-5): web'le aynı RPC'ler, aynı tablolar, aynı hata
 * cümleleri. Sahte istemci; ağ yok, canlı Supabase'e istek yok.
 */
import {
  akisiGetir,
  begen,
  begeniDurumuGetir,
  begeniyiKaldir,
  engeliKaldir,
  engellediklerimiGetir,
  gorselIndir,
  kaydedilenleriGetir,
  kaydet,
  kaydiKaldir,
  kulubeKatilabilirMi,
  kulubuEskit,
  kulupAkisiGetir,
  kulupEskiMi,
  KULUP_SAYFA_BOYU,
  kulupteYazabilirMi,
  kulupUyeleriGetir,
  kurucuDurumumuGetir,
  KOVA_SINIRI,
  kullaniciyiEngelle,
  olusturmaAnahtari,
  paylasabilirMi,
  paylasimiAlanaAc,
  paylasimiArsivle,
  paylasimiGetir,
  paylasimSatiriCevir,
  paylasimiSikayetEt,
  paylasimOlustur,
  secimSorunu,
  SIKAYET_SEBEPLERI,
  SosyalHata,
  tekilDosyaAdi,
  toplulugaKatil,
  topluluklariGetir,
  topluluktanAyril,
  paylasimZamani,
  paylasimMenusu,
  resmiSessizeAl,
  type SecilenGorsel,
  yaziPaylas,
} from '../src/veri/topluluk';
import { baglantiKur, kisiOnerileriGetir } from '../src/veri/kisi-onerileri';

jest.mock('expo-secure-store', () => ({}));

/* ------------------------------------------------------------ sahte istemci */

type Zincir = Record<string, jest.Mock> & { tablo: string };
const YONTEMLER = ['select', 'eq', 'in', 'is', 'not', 'order', 'limit', 'lt', 'insert', 'update', 'delete', 'upsert'];

function zincir(tablo: string, sonuc: unknown): Zincir {
  const z = { tablo } as Zincir;
  for (const ad of YONTEMLER) z[ad] = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

function sahte(o: {
  tablo?: (ad: string, sira: number) => unknown;
  rpc?: (ad: string, arg: unknown) => unknown;
  depo?: Partial<Record<'upload' | 'remove' | 'download' | 'createSignedUrl', jest.Mock>>;
} = {}) {
  const zincirler: Zincir[] = [];
  const sayac: Record<string, number> = {};
  const olaylar: string[] = [];
  const from = jest.fn((ad: string) => {
    sayac[ad] = (sayac[ad] ?? 0) + 1;
    const z = zincir(ad, o.tablo ? o.tablo(ad, sayac[ad]) : { data: null, error: null });
    zincirler.push(z);
    return z;
  });
  const rpc = jest.fn((ad: string, arg: unknown) => {
    olaylar.push(`rpc:${ad}`);
    return Promise.resolve(o.rpc ? o.rpc(ad, arg) : { data: null, error: null });
  });
  const depo = {
    upload: o.depo?.upload ?? jest.fn(() => Promise.resolve({ data: {}, error: null })),
    remove: o.depo?.remove ?? jest.fn(() => Promise.resolve({ data: [], error: null })),
    download: o.depo?.download ?? jest.fn(() => Promise.resolve({ data: null, error: { message: 'yok' } })),
    createSignedUrl: o.depo?.createSignedUrl ?? jest.fn(),
  };
  const kovalar: string[] = [];
  const storage = {
    from: jest.fn((kova: string) => {
      kovalar.push(kova);
      return {
        upload: (...a: unknown[]) => {
          olaylar.push('upload');
          return depo.upload(...a);
        },
        remove: (...a: unknown[]) => {
          olaylar.push('remove');
          return depo.remove(...a);
        },
        download: depo.download,
        createSignedUrl: depo.createSignedUrl,
      };
    }),
  };
  return { istemci: { from, rpc, storage } as never, from, rpc, depo, zincirler, olaylar, kovalar };
}

const BEN = '11111111-1111-4111-8111-111111111111';
const YAZAR = '22222222-2222-4222-8222-222222222222';
const P1 = 'aaaaaaaa-0000-4000-8000-000000000001';
const P2 = 'aaaaaaaa-0000-4000-8000-000000000002';

const postSatiri = (id: string, ek: Record<string, unknown> = {}) => ({
  id,
  author_id: YAZAR,
  aciklama: 'Atölye',
  kitle: 'alan-toplulugum',
  created_at: '2026-12-12T09:30:00.123456+00:00',
  archived_at: null,
  post_media: [
    { sira: 2, storage_path: `${YAZAR}/${id}/b.jpg`, alt: null, genislik: 800, yukseklik: 1000 },
    { sira: 1, storage_path: `${YAZAR}/${id}/a.jpg`, alt: 'Maket', genislik: 1200, yukseklik: 1500 },
  ],
  ...ek,
});
const profilSatiri = { profile_id: YAZAR, username: 'ayse', gorunen_ad: null, avatar_path: 'x.jpg', resmi_mi: false, sirket_id: null, departments: { ad: 'Mimarlık' }, sectors: { ad: 'Tasarım' }, companies: null };

/* -------------------------------------------------------------------- akış */

describe('akış', () => {
  test('ilk sayfa: RPC parametreleri, imleç son RPC satırından, yazar ve görseller', async () => {
    const { istemci, rpc, zincirler } = sahte({
      rpc: () => ({ data: [{ id: P1, created_at: 't1' }, { id: P2, created_at: 't2-ham.123456' }], error: null }),
      tablo: (ad) =>
        ad === 'posts' ? { data: [postSatiri(P1), postSatiri(P2)], error: null } : ad === 'social_profiles' ? { data: [profilSatiri], error: null } : { data: null, error: null },
    });
    const sayfa = await akisiGetir(BEN, { adet: 2 }, istemci);
    expect(rpc).toHaveBeenCalledWith('akis_paylasimlari', { p_adet: 2, p_oncesi: null });
    expect(sayfa.imlec).toBe('t2-ham.123456');
    expect(sayfa.sonMu).toBe(false);
    expect(sayfa.sessiz).toBe(false);
    expect(sayfa.paylasimlar.map((p) => p.id)).toEqual([P1, P2]);
    const p = sayfa.paylasimlar[0];
    expect(p.gorseller.map((g) => g.sira)).toEqual([1, 2]);
    expect(p.kapakYolu).toBe(`${YAZAR}/${P1}/a.jpg`);
    expect(p.yazar).toMatchObject({ kullaniciAdi: 'ayse', bolumAdi: 'Mimarlık', sektorAdi: 'Tasarım', resmiMi: false });
    /* posts okuması RPC'nin kimlikleriyle; görünürlük kuralı istemcide yok. */
    const posts = zincirler.find((z) => z.tablo === 'posts')!;
    expect(posts.in).toHaveBeenCalledWith('id', [P1, P2]);
    expect(posts.insert).not.toHaveBeenCalled();
    expect(posts.update).not.toHaveBeenCalled();
  });

  test('sonraki sayfa p_oncesi ile; sayfa boyundan az satır → son', async () => {
    const { istemci, rpc } = sahte({
      rpc: () => ({ data: [{ id: P1, created_at: 't9' }], error: null }),
      tablo: (ad) => (ad === 'posts' ? { data: [postSatiri(P1)], error: null } : ad === 'social_profiles' ? { data: [profilSatiri], error: null } : { data: null, error: null }),
    });
    const sayfa = await akisiGetir(BEN, { oncesi: 't2-ham.123456' }, istemci);
    expect(rpc).toHaveBeenCalledWith('akis_paylasimlari', { p_adet: 20, p_oncesi: 't2-ham.123456' });
    expect(sayfa.sonMu).toBe(true);
  });

  test('resmî sessizde: resmî satır çizilmez ama imleç süzgeçten önce', async () => {
    const { istemci } = sahte({
      rpc: () => ({ data: [{ id: P1, created_at: 't1' }, { id: P2, created_at: 't2' }], error: null }),
      tablo: (ad) =>
        ad === 'sosyal_resmi_sessiz'
          ? { data: { profile_id: BEN }, error: null }
          : ad === 'posts'
            ? { data: [postSatiri(P1, { kitle: 'resmi' }), postSatiri(P2, { kitle: 'resmi' })], error: null }
            : { data: [profilSatiri], error: null },
    });
    const sayfa = await akisiGetir(BEN, { adet: 2 }, istemci);
    expect(sayfa.paylasimlar).toEqual([]);
    expect(sayfa.imlec).toBe('t2');
    expect(sayfa.sonMu).toBe(false);
    expect(sayfa.sessiz).toBe(true);
  });

  test('profili gelmeyen yazarın paylaşımı çizilmez; RPC hatası cümleye döner', async () => {
    const { istemci } = sahte({
      rpc: () => ({ data: [{ id: P1, created_at: 't1' }], error: null }),
      tablo: (ad) => (ad === 'posts' ? { data: [postSatiri(P1)], error: null } : { data: [], error: null }),
    });
    expect((await akisiGetir(BEN, {}, istemci)).paylasimlar).toEqual([]);
    const { istemci: bozuk } = sahte({ rpc: () => ({ data: null, error: { message: 'x' } }) });
    await expect(akisiGetir(BEN, {}, bozuk)).rejects.toThrow('Akış alınamadı. Bağlantını kontrol edip yeniden dene.');
  });

  test('tek paylaşım: satır yoksa null, yazar yoksa null, resmî etiket kitleden', async () => {
    const { istemci: yok } = sahte({ tablo: () => ({ data: null, error: null }) });
    expect(await paylasimiGetir(P1, yok)).toBeNull();
    const { istemci: yazarsiz } = sahte({ tablo: (ad) => (ad === 'posts' ? { data: postSatiri(P1), error: null } : { data: null, error: null }) });
    expect(await paylasimiGetir(P1, yazarsiz)).toBeNull();
    const { istemci, zincirler } = sahte({
      tablo: (ad) => (ad === 'posts' ? { data: postSatiri(P1, { kitle: 'resmi' }), error: null } : { data: profilSatiri, error: null }),
    });
    const p = await paylasimiGetir(P1, istemci);
    expect(p?.resmiMi).toBe(true);
    const posts = zincirler.find((z) => z.tablo === 'posts')!;
    expect(posts.eq).toHaveBeenCalledWith('durum', 'hazir');
    expect(posts.is).toHaveBeenCalledWith('archived_at', null);
  });
});

/* ------------------------------------------------------- beğeni ve kayıt */

describe('beğeni ve kaydetme', () => {
  test('beğen: kendi satırı, 23505 başarı, başka hata cümle', async () => {
    const { istemci, zincirler } = sahte();
    await begen(P1, BEN, istemci);
    expect(zincirler[0].tablo).toBe('post_likes');
    expect(zincirler[0].insert).toHaveBeenCalledWith({ post_id: P1, user_id: BEN });
    const { istemci: zaten } = sahte({ tablo: () => ({ data: null, error: { code: '23505', message: 'duplicate' } }) });
    await expect(begen(P1, BEN, zaten)).resolves.toBeUndefined();
    const { istemci: bozuk } = sahte({ tablo: () => ({ data: null, error: { code: '42501', message: 'rls' } }) });
    await expect(begen(P1, BEN, bozuk)).rejects.toBeInstanceOf(SosyalHata);
  });

  test('beğeniyi kaldır ve kaydı kaldır: yalnız kendi satırı', async () => {
    const { istemci, zincirler } = sahte();
    await begeniyiKaldir(P1, BEN, istemci);
    await kaydiKaldir(P1, BEN, istemci);
    expect(zincirler.map((z) => z.tablo)).toEqual(['post_likes', 'post_saves']);
    for (const z of zincirler) {
      expect(z.delete).toHaveBeenCalled();
      expect(z.eq).toHaveBeenCalledWith('post_id', P1);
      expect(z.eq).toHaveBeenCalledWith('user_id', BEN);
    }
  });

  test('kaydet: kendi satırı, 23505 başarı', async () => {
    const { istemci, zincirler } = sahte();
    await kaydet(P1, BEN, istemci);
    expect(zincirler[0].tablo).toBe('post_saves');
    expect(zincirler[0].insert).toHaveBeenCalledWith({ post_id: P1, user_id: BEN });
    const { istemci: zaten } = sahte({ tablo: () => ({ data: null, error: { code: '23505' } }) });
    await expect(kaydet(P1, BEN, zaten)).resolves.toBeUndefined();
  });

  test('beğeni durumu: kendi satırım tablodan, toplam RPC\'den; sıfır satır sayı uydurmaz', async () => {
    const { istemci, rpc, zincirler } = sahte({
      tablo: () => ({ data: [{ post_id: P1 }], error: null }),
      rpc: (_ad, arg) => ((arg as { hedef_post: string }).hedef_post === P1 ? { data: [{ adet: 3 }], error: null } : { data: [], error: null }),
    });
    const h = await begeniDurumuGetir([P1, P2], BEN, istemci);
    expect(h.get(P1)).toEqual({ begendimMi: true, adet: 3 });
    expect(h.get(P2)).toEqual({ begendimMi: false, adet: 0 });
    expect(rpc).toHaveBeenCalledWith('paylasim_begeni_sayisi', { hedef_post: P1 });
    expect(zincirler[0].eq).toHaveBeenCalledWith('user_id', BEN);
  });

  test('kaydedilenler: !inner gömme, kendi satırım, taslak ve arşiv dışarıda', async () => {
    const { istemci, zincirler } = sahte({ tablo: () => ({ data: [{ post_id: P1, posts: postSatiri(P1) }, { post_id: P2, posts: null }], error: null }) });
    const liste = await kaydedilenleriGetir(BEN, istemci);
    expect(liste.map((p) => p.id)).toEqual([P1]);
    const z = zincirler[0];
    expect(z.tablo).toBe('post_saves');
    expect(String(z.select.mock.calls[0][0])).toMatch(/posts!inner/);
    expect(z.eq).toHaveBeenCalledWith('user_id', BEN);
    expect(z.eq).toHaveBeenCalledWith('posts.durum', 'hazir');
    expect(z.is).toHaveBeenCalledWith('posts.archived_at', null);
  });
});

/* ------------------------------------------------------- paylaşım oluştur */

const gorsel = (ek: Partial<SecilenGorsel> = {}): SecilenGorsel => ({ uri: 'file:///a.jpg', mimeType: 'image/jpeg', boyut: 1000, genislik: 1200, yukseklik: 1500, ...ek });
const TASLAK = { data: { id: P1, author_id: BEN }, error: null };
/* Konum temizliğinden geçebilen en küçük dosyalar (SOI + SOS + EOI; PNG imzası + IEND). */
const kucukJpeg = (ek = 0) => {
  const b = new Uint8Array(8 + ek);
  b.set([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02], 0);
  b.set([0xff, 0xd9], 6 + ek);
  return b.buffer;
};
const kucukPng = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]).buffer;
const oku = async (uri: string) => (uri.endsWith('.png') ? kucukPng() : kucukJpeg());

describe('paylaşım oluşturma', () => {
  test('sıra baslat → yükle → tamamla; yol crypto\'suz ve kullanıcı adı yola girmiyor', async () => {
    const { istemci, rpc, depo, olaylar, kovalar } = sahte({ rpc: (ad) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : { data: null, error: null }) });
    const ilerleme: string[] = [];
    const id = await paylasimOlustur(
      {
        istemciAnahtari: 'k',
        aciklama: '  Merhaba  ',
        kitle: 'profil',
        dosyalar: [gorsel({ uri: 'file:///Ev Adresim.jpg' }), gorsel({ mimeType: 'image/png', uri: 'file:///b.png' })],
        ilerleme: (a, b) => ilerleme.push(`${a}/${b}`),
      },
      istemci,
      oku,
    );
    expect(id).toBe(P1);
    expect(olaylar).toEqual(['rpc:sosyal_paylasim_baslat', 'upload', 'upload', 'rpc:sosyal_paylasim_tamamla']);
    expect(rpc).toHaveBeenCalledWith('sosyal_paylasim_baslat', { p_istemci_anahtari: 'k', p_aciklama: 'Merhaba', p_kitle: 'profil' });
    expect(new Set(kovalar)).toEqual(new Set(['sosyal-paylasim']));
    const yollar = depo.upload.mock.calls.map((c) => c[0] as string);
    expect(yollar[0]).toMatch(new RegExp(`^${BEN}/${P1}/[a-z0-9]+-\\d+-[a-z0-9]+\\.jpg$`));
    expect(yollar[1]).toMatch(/\.png$/);
    expect(yollar.join()).not.toMatch(/Ev|Adres/);
    expect(depo.upload.mock.calls[0][2]).toEqual({ contentType: 'image/jpeg', upsert: false });
    const tamamla = rpc.mock.calls.find((c) => c[0] === 'sosyal_paylasim_tamamla')!;
    expect(tamamla[1]).toEqual({
      p_post_id: P1,
      p_medya: [
        { sira: 1, storage_path: yollar[0], genislik: 1200, yukseklik: 1500, alt: null },
        { sira: 2, storage_path: yollar[1], genislik: 1200, yukseklik: 1500, alt: null },
      ],
    });
    expect(ilerleme).toEqual(['1/2', '2/2']);
  });

  test('yükleme hatası: yüklenenler silinir, taslak iptal edilir, asıl hata görünür', async () => {
    let n = 0;
    const upload = jest.fn((_yol: string, ..._geri: unknown[]) => Promise.resolve(++n === 2 ? { data: null, error: { message: 'boom' } } : { data: {}, error: null }));
    const { istemci, rpc, depo, olaylar } = sahte({ rpc: (ad) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : { data: null, error: null }), depo: { upload } });
    await expect(
      paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar: [gorsel(), gorsel()] }, istemci, oku),
    ).rejects.toThrow('Fotoğraf yüklenemedi (2/2)');
    expect(olaylar).toEqual(['rpc:sosyal_paylasim_baslat', 'upload', 'upload', 'remove', 'rpc:sosyal_paylasim_iptal']);
    expect(depo.remove.mock.calls[0][0]).toEqual([upload.mock.calls[0][0]]);
    expect(rpc).toHaveBeenCalledWith('sosyal_paylasim_iptal', { p_post_id: P1 });
    expect(rpc).not.toHaveBeenCalledWith('sosyal_paylasim_tamamla', expect.anything());
  });

  test('tamamla hatası: temizlik + iptal; kod cümleye çevrilir', async () => {
    const { istemci, olaylar } = sahte({
      rpc: (ad) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : ad === 'sosyal_paylasim_tamamla' ? { data: null, error: { message: 'gecersiz-dosya-yolu' } } : { data: null, error: null }),
    });
    await expect(
      paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar: [gorsel()] }, istemci, oku),
    ).rejects.toThrow('Yüklenen dosya bu paylaşıma ait değil; paylaşım tamamlanmadı.');
    expect(olaylar.slice(-2)).toEqual(['remove', 'rpc:sosyal_paylasim_iptal']);
  });

  test('baslat reddi: kod details\'ten okunur (kulup-uyeligi-yok), hiçbir şey yüklenmez', async () => {
    const { istemci, olaylar } = sahte({
      rpc: () => ({ data: null, error: { code: '42501', message: 'Kulüp üyesi değilsin.', details: 'kulup-uyeligi-yok' } }),
    });
    const s = paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', kulupId: 's1', dosyalar: [gorsel()] }, istemci, oku);
    await expect(s).rejects.toMatchObject({ kod: 'kulup-uyeligi-yok', message: 'Bu kulübün üyesi görünmüyorsun. Katılmadan kulüpte paylaşamazsın.' });
    expect(olaylar).toEqual(['rpc:sosyal_kulup_paylasimi_baslat']);
  });

  test('sosyal profili eksik: sunucu kodu cümleye çevrilir', async () => {
    const { istemci } = sahte({ rpc: () => ({ data: null, error: { code: 'P0001', message: 'sosyal-profil-eksik' } }) });
    await expect(
      paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar: [gorsel()] }, istemci, oku),
    ).rejects.toMatchObject({ kod: 'sosyal-profil-eksik', message: 'Paylaşım açmak için kullanıcı adı olan bir sosyal profilin olması gerekiyor.' });
  });

  test.each([
    ['0 dosya', [] as SecilenGorsel[], /en az 1, en çok 10/],
    ['11 dosya', Array.from({ length: 11 }, () => gorsel()), /en az 1, en çok 10/],
    ['5 MB üstü', [gorsel({ boyut: KOVA_SINIRI + 1 })], /5 MB/],
    ['tür (gif)', [gorsel({ mimeType: 'image/gif' })], /JPEG, PNG ya da WebP/],
    ['tür bilinmiyor', [gorsel({ mimeType: null })], /JPEG, PNG ya da WebP/],
  ])('%s: sunucuya hiç gidilmeden reddedilir', async (_ad, dosyalar, cumle) => {
    const { istemci, rpc, depo } = sahte();
    await expect(paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar }, istemci, oku)).rejects.toThrow(cumle);
    expect(rpc).not.toHaveBeenCalled();
    expect(depo.upload).not.toHaveBeenCalled();
  });

  test('tam 5 MB kabul; seçici boyut vermediyse gerçek bayt 5 MB\'ı aşınca yüklenmeden temizlik', async () => {
    expect(secimSorunu([gorsel({ boyut: KOVA_SINIRI })])).toBeNull();
    expect(secimSorunu(Array.from({ length: 10 }, () => gorsel()))).toBeNull();
    const { istemci, depo, olaylar } = sahte({ rpc: (ad) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : { data: null, error: null }) });
    await expect(
      paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar: [gorsel({ boyut: null })] }, istemci, async () => kucukJpeg(KOVA_SINIRI)),
    ).rejects.toThrow(/5 MB/);
    expect(depo.upload).not.toHaveBeenCalled();
    expect(olaylar).toEqual(['rpc:sosyal_paylasim_baslat', 'rpc:sosyal_paylasim_iptal']);
  });

  test('işlenemeyen dosya (bozuk JPEG) yüklenmez; taslak iptal edilir', async () => {
    const { istemci, depo, olaylar } = sahte({ rpc: (ad) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : { data: null, error: null }) });
    await expect(
      paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', dosyalar: [gorsel()] }, istemci, async () => new ArrayBuffer(10)),
    ).rejects.toMatchObject({ kod: 'isleme', message: 'Bu fotoğraf işlenemedi, başka bir fotoğraf seç.' });
    expect(depo.upload).not.toHaveBeenCalled();
    expect(olaylar).toEqual(['rpc:sosyal_paylasim_baslat', 'rpc:sosyal_paylasim_iptal']);
  });

  test('anahtar uuid v4 biçiminde, dosya adları tekil; crypto kullanılmıyor', () => {
    const asil = (globalThis as { crypto?: unknown }).crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const a = olusturmaAnahtari();
      expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(olusturmaAnahtari()).not.toBe(a);
      const adlar = new Set(Array.from({ length: 50 }, () => tekilDosyaAdi()));
      expect(adlar.size).toBe(50);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: asil, configurable: true });
    }
  });

  test('paylaşabilir mi: web\'in kapısı (yayında + alan)', () => {
    expect(paylasabilirMi(null)).toBe(false);
    expect(paylasabilirMi({ kullaniciAdi: 'a', sektorId: 's', yayindaMi: false, sirketId: null })).toBe(false);
    expect(paylasabilirMi({ kullaniciAdi: 'a', sektorId: null, yayindaMi: true, sirketId: null })).toBe(false);
    expect(paylasabilirMi({ kullaniciAdi: 'a', sektorId: 's', yayindaMi: true, sirketId: null })).toBe(true);
  });
});

/* ------------------------------------------------------------------ görsel */

describe('görsel indirme', () => {
  const asil = (globalThis as { FileReader?: unknown }).FileReader;
  beforeAll(() => {
    (globalThis as { FileReader?: unknown }).FileReader = class {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL(b: { tur: string }) {
        this.result = `data:${b.tur};base64,QUJD`;
        this.onload?.();
      }
    };
  });
  afterAll(() => {
    (globalThis as { FileReader?: unknown }).FileReader = asil;
  });

  test('oturumla download → data: adresi; imzalı adres istenmiyor', async () => {
    const download = jest.fn(() => Promise.resolve({ data: { tur: 'image/jpeg' }, error: null }));
    const { istemci, depo, kovalar } = sahte({ depo: { download } });
    expect(await gorselIndir('u/p/a.jpg', istemci)).toBe('data:image/jpeg;base64,QUJD');
    expect(download).toHaveBeenCalledWith('u/p/a.jpg');
    expect(kovalar).toEqual(['sosyal-paylasim']);
    expect(depo.createSignedUrl).not.toHaveBeenCalled();
  });

  test('yetki yok ya da hata: null (o kare "Görsel açılamadı")', async () => {
    const { istemci } = sahte({ depo: { download: jest.fn(() => Promise.resolve({ data: null, error: { message: '400' } })) } });
    expect(await gorselIndir('u/p/b.jpg', istemci)).toBeNull();
  });
});

/* ------------------------------------------------------------- alan grupları */

describe('alan grupları', () => {
  test('liste: üye sayısı yalnız geldiyse; null sıfıra çevrilmiyor', async () => {
    const { istemci, rpc } = sahte({
      rpc: () => ({
        data: [
          { sector_id: 's1', slug: 'tasarim', ad: 'Tasarım', uygun_mu: true, uye_miyim: true, uye_sayisi: 12 },
          { sector_id: 's2', slug: 'muh', ad: 'Mühendislik', uygun_mu: false, uye_miyim: false, uye_sayisi: null },
        ],
        error: null,
      }),
    });
    const l = await topluluklariGetir(istemci);
    expect(rpc).toHaveBeenCalledWith('sosyal_topluluklar', {});
    expect(l[0]).toEqual({ sektorId: 's1', slug: 'tasarim', ad: 'Tasarım', uygunMu: true, uyeMiyim: true, uyeSayisi: 12 });
    expect(l[1].uyeSayisi).toBeNull();
  });

  test('katıl / ayrıl: RPC parametresi ve details kodu → cümle', async () => {
    const { istemci, rpc } = sahte();
    await toplulugaKatil('s1', istemci);
    await topluluktanAyril('s1', istemci);
    expect(rpc).toHaveBeenNthCalledWith(1, 'sosyal_topluluga_katil', { p_sector_id: 's1' });
    expect(rpc).toHaveBeenNthCalledWith(2, 'sosyal_topluluktan_ayril', { p_sector_id: 's1' });
    const { istemci: red } = sahte({ rpc: () => ({ data: null, error: { code: 'P0001', message: 'x', details: 'bolum-alani-tanimsiz' } }) });
    await expect(toplulugaKatil('s1', red)).rejects.toMatchObject({ kod: 'bolum-alani-tanimsiz', message: 'Kulübe şu an katılamadın. Daha sonra yeniden dene.' });
    const { istemci: uygunDegil } = sahte({ rpc: () => ({ data: null, error: { code: '42501', message: 'x', details: 'topluluk-uygun-degil' } }) });
    await expect(toplulugaKatil('s2', uygunDegil)).rejects.toThrow('Kulüplere yalnız öğrenci profiliyle katılabilirsin. Profilin yoksa önce onu oluştur.');
  });
});

/* -------------------------------------------------------- engel ve şikâyet */

describe('engel', () => {
  test('engelle: blocks insert, 23505 sessiz, kendini engelleme reddi', async () => {
    const { istemci, zincirler } = sahte();
    await kullaniciyiEngelle(BEN, YAZAR, istemci);
    expect(zincirler[0].tablo).toBe('blocks');
    expect(zincirler[0].insert).toHaveBeenCalledWith({ blocker_id: BEN, blocked_id: YAZAR });
    const { istemci: zaten } = sahte({ tablo: () => ({ data: null, error: { code: '23505' } }) });
    await expect(kullaniciyiEngelle(BEN, YAZAR, zaten)).resolves.toBeUndefined();
    const { istemci: bos, from } = sahte();
    await expect(kullaniciyiEngelle(BEN, BEN, bos)).rejects.toThrow('Kendini engelleyemezsin.');
    expect(from).not.toHaveBeenCalled();
  });

  test('engeli kaldır: yalnız kendi satırı; liste RPC\'den', async () => {
    const { istemci, zincirler } = sahte();
    await engeliKaldir(BEN, YAZAR, istemci);
    expect(zincirler[0].delete).toHaveBeenCalled();
    expect(zincirler[0].eq).toHaveBeenCalledWith('blocker_id', BEN);
    expect(zincirler[0].eq).toHaveBeenCalledWith('blocked_id', YAZAR);
    const { istemci: liste, rpc } = sahte({
      rpc: () => ({ data: [{ profil_id: YAZAR, kullanici_adi: 'ayse', gorunen_ad: null, avatar_path: null, logo_url: null, engellendi_at: 't' }], error: null }),
    });
    expect(await engellediklerimiGetir(liste)).toEqual([
      { profilId: YAZAR, kullaniciAdi: 'ayse', gorunenAd: null, avatarYolu: null, logoAdresi: null, engellendiAni: 't' },
    ]);
    expect(rpc).toHaveBeenCalledWith('engellediklerim');
  });
});

describe('resmî paylaşım menüsü', () => {
  test('resmî paylaşımda engel yok, sessize al var; resmî olmayanda engel duruyor', () => {
    expect(paylasimMenusu({ resmiMi: true })).toEqual(['sikayet', 'sessiz']);
    expect(paylasimMenusu({ resmiMi: true })).not.toContain('engelle');
    expect(paylasimMenusu({ resmiMi: false })).toEqual(['sikayet', 'engelle']);
  });

  test('sessize al: kendi satırım, profile_id çakışmasında upsert; hata web cümlesi', async () => {
    const { istemci, zincirler } = sahte();
    await resmiSessizeAl(BEN, istemci);
    expect(zincirler[0].tablo).toBe('sosyal_resmi_sessiz');
    expect(zincirler[0].upsert).toHaveBeenCalledWith({ profile_id: BEN }, { onConflict: 'profile_id' });
    expect(zincirler[0].insert).not.toHaveBeenCalled();
    const { istemci: bozuk } = sahte({ tablo: () => ({ data: null, error: { code: '42501', message: 'rls' } }) });
    await expect(resmiSessizeAl(BEN, bozuk)).rejects.toThrow(/^Sessize alınamadı/);
  });
});

describe('şikâyet', () => {
  test('reports insert alanları: hedef_tur paylasim, kendi kimliğim, açıklama kırpılır', async () => {
    const { istemci, zincirler } = sahte();
    await paylasimiSikayetEt(BEN, P1, 'spam', '  reklam  ', istemci);
    expect(zincirler[0].tablo).toBe('reports');
    expect(zincirler[0].insert).toHaveBeenCalledWith({ reporter_id: BEN, hedef_tur: 'paylasim', hedef_id: P1, sebep: 'spam', aciklama: 'reklam' });
    await paylasimiSikayetEt(BEN, P1, 'diger', '   ', istemci);
    expect(zincirler[1].insert).toHaveBeenCalledWith(expect.objectContaining({ aciklama: null }));
  });

  test('sebepler web\'in listesi; listede olmayan sebep gönderilmeden reddedilir', async () => {
    expect(SIKAYET_SEBEPLERI.map((s) => s.deger)).toEqual(['taciz', 'spam', 'uygunsuz', 'diger']);
    const { istemci, from } = sahte();
    await expect(paylasimiSikayetEt(BEN, P1, 'nefret', '', istemci)).rejects.toMatchObject({ kod: 'sebep' });
    expect(from).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------- zaman */

test('paylaşım zamanı: mikro saniyeli damga okunur; eski tarih toLocale\'e gitmez', () => {
  const simdi = new Date('2026-12-12T12:00:00Z');
  expect(paylasimZamani('2026-12-12T11:57:59.123456+00', simdi)).toBe('2 dk önce');
  const yerel = Date.prototype.toLocaleDateString;
  Date.prototype.toLocaleDateString = () => {
    throw new Error('toLocale çağrıldı');
  };
  try {
    expect(paylasimZamani('2026-11-28T10:00:00+00:00', simdi)).toBe('28 Kas');
  } finally {
    Date.prototype.toLocaleDateString = yerel;
  }
  expect(paylasimZamani('bozuk', simdi)).toBe('');
});

/* ------------------------------------- yazı paylaşımı ve kişi önerileri */

describe('yazı paylaşımı', () => {
  const baslat = (ad: string) => (ad === 'sosyal_paylasim_baslat' ? TASLAK : { data: null, error: null });

  test('baslat → tür → tamamla, medya boş; tür kendi taslağına yazılıyor', async () => {
    const { istemci, rpc, zincirler, olaylar } = sahte({ rpc: baslat, tablo: () => ({ data: [{ id: P1 }], error: null }) });
    expect(await yaziPaylas({ istemciAnahtari: 'k', metin: '  Selam ', kitle: 'profil', tur: 'soru' }, istemci)).toBe(P1);
    expect(rpc).toHaveBeenCalledWith('sosyal_paylasim_baslat', { p_istemci_anahtari: 'k', p_aciklama: 'Selam', p_kitle: 'profil' });
    expect(zincirler[0].tablo).toBe('posts');
    expect(zincirler[0].update).toHaveBeenCalledWith({ tur: 'soru' });
    expect(zincirler[0].eq).toHaveBeenCalledWith('id', P1);
    expect(rpc).toHaveBeenLastCalledWith('sosyal_paylasim_tamamla', { p_post_id: P1, p_medya: [] });
    expect(olaylar).not.toContain('upload');
  });

  test.each([
    ['   ', 'yazi-bos'],
    ['a'.repeat(281), 'yazi-280'],
    ['siktir git', 'paylasim-uygunsuz'],
  ])('kural dışı metin istek atılmadan durur: %#', async (metin, kod) => {
    const { istemci, rpc } = sahte();
    await expect(yaziPaylas({ istemciAnahtari: 'k', metin, kitle: 'profil' }, istemci)).rejects.toMatchObject({ kod });
    expect(rpc).not.toHaveBeenCalled();
  });

  test('tür yazılamazsa (sıfır satır) paylaşım tamamlanmaz, taslak iptal edilir', async () => {
    const { istemci, olaylar } = sahte({ rpc: baslat, tablo: () => ({ data: [], error: null }) });
    await expect(yaziPaylas({ istemciAnahtari: 'k', metin: 'Selam', kitle: 'profil', tur: 'proje' }, istemci)).rejects.toBeInstanceOf(SosyalHata);
    expect(olaylar).toEqual(['rpc:sosyal_paylasim_baslat', 'rpc:sosyal_paylasim_iptal']);
  });
});

describe('kişi önerileri', () => {
  const kisi = (id: string, ad: string | null) => ({ profile_id: id, username: id, gorunen_ad: ad, avatar_path: null });
  const tablo = (ad: string, sira: number) => {
    if (ad === 'bolum_mesleki_alanlari') return sira === 1 ? { data: { mesleki_alanlar: { id: 'a1', ad: 'Yazılım' } }, error: null } : { data: [{ department_id: 'd1' }], error: null };
    if (ad === 'connections') return { data: [{ requester_id: BEN, addressee_id: 'bagli' }, { requester_id: 'isteyen', addressee_id: BEN }], error: null };
    return { data: [kisi(BEN, 'Ben'), kisi('bagli', 'B'), kisi('isteyen', 'İ'), kisi('adsiz', null), kisi('kapali', 'K'), kisi('uygun', 'Uygun Kişi')], error: null };
  };

  test('kendim, kaydım olanlar, adsızlar ve kuralın kapattıkları dışarıda', async () => {
    const { istemci, rpc } = sahte({ tablo, rpc: (_ad, arg) => ({ data: (arg as { hedef: string }).hedef === 'uygun' ? 'yok' : 'engel', error: null }) });
    const l = await kisiOnerileriGetir(BEN, 'd1', istemci);
    expect(l.map((k) => [k.gorunenAd, k.alanAdi])).toEqual([['Uygun Kişi', 'Yazılım']]);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  test('bölüm yoksa istek yok; bağlantı kayıtları okunamazsa öneri yok', async () => {
    const bos = sahte();
    expect(await kisiOnerileriGetir(BEN, null, bos.istemci)).toEqual([]);
    expect(bos.from).not.toHaveBeenCalled();
    const { istemci, rpc } = sahte({ tablo: (ad, s) => (ad === 'connections' ? { data: null, error: { message: 'x' } } : tablo(ad, s)) });
    expect(await kisiOnerileriGetir(BEN, 'd1', istemci)).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });

  test('bağlantı isteği: durum yazılmıyor, kodlar web cümlesi', async () => {
    const tamam = sahte({ tablo: () => ({ error: null }) });
    await baglantiKur(BEN, YAZAR, tamam.istemci);
    expect(tamam.zincirler[0].insert).toHaveBeenCalledWith({ requester_id: BEN, addressee_id: YAZAR });
    const red = sahte({ tablo: () => ({ error: { code: '23505' } }) });
    await expect(baglantiKur(BEN, YAZAR, red.istemci)).rejects.toThrow('Bu kişiyle zaten bir bağlantı kaydın var.');
  });
});

/* ---------------------------------- kulüp ve kitle kararı (28 Aralık 2026) */

describe('kitle: okunan değerler', () => {
  test('bilinen kitleler olduğu gibi, tanınmayan "bilinmiyor"; kulüp kimliği taşınıyor', () => {
    for (const kitle of ['profil', 'kulup', 'baglantilarim', 'alan-toplulugum', 'resmi', 'sirket']) expect(paylasimSatiriCevir(postSatiri(P1, { kitle })).kitle).toBe(kitle);
    for (const kitle of ['yeni-bir-kitle', null, undefined]) expect(paylasimSatiriCevir(postSatiri(P1, { kitle })).kitle).toBe('bilinmiyor');
    expect(paylasimSatiriCevir(postSatiri(P1, { kitle: 'kulup', kulup_id: 's1' })).kulupId).toBe('s1');
    expect(paylasimSatiriCevir(postSatiri(P1)).kulupId).toBeNull();
  });

  test('alana aç: yalnız eski bağlantı paylaşımı profil oluyor; sıfır satır başarı sayılmaz', async () => {
    const { istemci, zincirler } = sahte({ tablo: () => ({ data: [{ id: P1 }], error: null }) });
    await paylasimiAlanaAc(P1, istemci);
    expect(zincirler[0].tablo).toBe('posts');
    expect(zincirler[0].update).toHaveBeenCalledWith({ kitle: 'profil' });
    expect(zincirler[0].eq.mock.calls).toEqual([['id', P1], ['kitle', 'baglantilarim']]);
    for (const sonuc of [{ data: [], error: null }, { data: null, error: { message: 'x' } }]) {
      await expect(paylasimiAlanaAc(P1, sahte({ tablo: () => sonuc }).istemci)).rejects.toThrow(/hâlâ yalnız bağlantılarına açık/);
    }
  });
});

test('kulüpten kaldır: yalnız o satır arşivleniyor; sıfır satır ve hata başarı sayılmaz', async () => {
  const { istemci, zincirler } = sahte({ tablo: () => ({ data: [{ id: P1 }], error: null }) });
  await paylasimiArsivle(P1, istemci);
  expect(zincirler[0].tablo).toBe('posts');
  expect(zincirler[0].update).toHaveBeenCalledWith({ archived_at: expect.any(String) });
  expect(zincirler[0].eq.mock.calls).toEqual([['id', P1]]);
  expect(zincirler[0].is).toHaveBeenCalledWith('archived_at', null);
  await expect(paylasimiArsivle(P1, sahte({ tablo: () => ({ data: [], error: null }) }).istemci)).rejects.toMatchObject({ kod: 'satir-yok', message: 'Paylaşım kaldırılamadı; kulüpte duruyor.' });
  await expect(paylasimiArsivle(P1, sahte({ tablo: () => ({ data: null, error: { message: 'x' } }) }).istemci)).rejects.toBeInstanceOf(SosyalHata);
});

describe('kulüpte paylaşım ve okuma', () => {
  const kulupBaslat = (ad: string) => (ad === 'sosyal_kulup_paylasimi_baslat' ? TASLAK : { data: null, error: null });

  test('yazı ve fotoğraf kulüp ucundan; kitle gönderilmiyor, profil ucu çağrılmıyor', async () => {
    const y = sahte({ rpc: kulupBaslat });
    await yaziPaylas({ istemciAnahtari: 'k', metin: ' Selam ', kitle: 'profil', kulupId: 's1' }, y.istemci);
    expect(y.rpc).toHaveBeenCalledWith('sosyal_kulup_paylasimi_baslat', { p_istemci_anahtari: 'k', p_kulup: 's1', p_aciklama: 'Selam' });
    expect(y.olaylar).toEqual(['rpc:sosyal_kulup_paylasimi_baslat', 'rpc:sosyal_paylasim_tamamla']);
    const f = sahte({ rpc: kulupBaslat });
    await paylasimOlustur({ istemciAnahtari: 'k', aciklama: '', kitle: 'profil', kulupId: 's1', dosyalar: [gorsel()] }, f.istemci, oku);
    expect(f.rpc).toHaveBeenCalledWith('sosyal_kulup_paylasimi_baslat', { p_istemci_anahtari: 'k', p_kulup: 's1', p_aciklama: null });
    expect(f.olaylar).toEqual(['rpc:sosyal_kulup_paylasimi_baslat', 'upload', 'rpc:sosyal_paylasim_tamamla']);
  });

  test('akış: yalnız bu kulüp, arşiv ve kaldırılan dışarıda; imleç ham satırdan ve yalnız dolu sayfada', async () => {
    const satirlar = Array.from({ length: KULUP_SAYFA_BOYU }, (_, i) => postSatiri(`p${i}`, { kitle: 'kulup', kulup_id: 's1', created_at: `t${i}`, author_id: i === KULUP_SAYFA_BOYU - 1 ? 'profilsiz' : YAZAR }));
    const tablo = (n: number) => (ad: string) => (ad === 'posts' ? { data: satirlar.slice(0, n), error: null } : { data: [profilSatiri], error: null });
    const { istemci, zincirler } = sahte({ tablo: tablo(KULUP_SAYFA_BOYU) });
    const sayfa = await kulupAkisiGetir('s1', { oncesi: 'once' }, istemci);
    const z = zincirler[0];
    expect(z.eq.mock.calls).toEqual([['kitle', 'kulup'], ['kulup_id', 's1'], ['durum', 'hazir']]);
    expect(z.is.mock.calls).toEqual([['archived_at', null], ['yonetici_kaldirdi_at', null]]);
    expect(z.lt).toHaveBeenCalledWith('created_at', 'once');
    expect(sayfa.paylasimlar).toHaveLength(KULUP_SAYFA_BOYU - 1);
    expect(sayfa.imlec).toBe(`t${KULUP_SAYFA_BOYU - 1}`);
    const kisa = sahte({ tablo: tablo(3) });
    expect((await kulupAkisiGetir('s1', {}, kisa.istemci)).imlec).toBeNull();
    expect(kisa.zincirler[0].lt).not.toHaveBeenCalled();
    await expect(kulupAkisiGetir('s1', {}, sahte({ tablo: () => ({ data: null, error: { message: 'x' } }) }).istemci)).rejects.toBeInstanceOf(SosyalHata);
  });

  test('üyeler: katılma sırası, profili okunamayan çizilmez, kurucu bayrağı; hata boş liste değil', async () => {
    const tablo = (ad: string) =>
      ad === 'community_members'
        ? { data: [{ profile_id: 'a' }, { profile_id: 'gizli' }, { profile_id: 'b' }], error: null }
        : ad === 'kurucu_uyeler'
          ? { data: [{ profile_id: 'b' }], error: null }
          : { data: [{ profile_id: 'b', username: 'bb', gorunen_ad: 'B', bolum_etiketi: 'Hukuk' }, { profile_id: 'a', username: 'aa', bolum_etiketi: 'Eski bölüm', resmi_mi: true }], error: null };
    const l = await kulupUyeleriGetir('s1', sahte({ tablo }).istemci);
    expect(l.map((u) => [u.kullaniciAdi, u.bolumEtiketi, u.resmiMi, u.kurucuMu])).toEqual([['aa', null, true, false], ['bb', 'Hukuk', false, true]]);
    await expect(kulupUyeleriGetir('s1', sahte({ tablo: () => ({ data: null, error: { message: 'x' } }) }).istemci)).rejects.toThrow(/Üyeler alınamadı/);
  });

  test('kurucu durumu: kontenjan ayrı okunuyor', async () => {
    const m = await kurucuDurumumuGetir(sahte({ rpc: () => ({ data: [{ sector_id: 's1', kurucu_miyim: true, kontenjan_acik: false }], error: null }) }).istemci);
    expect(m.get('s1')).toEqual({ kurucuMuyum: true, kontenjanAcik: false });
  });

  test('kapılar: kulüpte yazmak alan istemiyor; şirket katılamıyor, resmî hesap katılıyor, okunmamış profilde düğme yok', () => {
    const p = { kullaniciAdi: 'a', gorunenAd: null, avatarYolu: null, bolumId: null, sektorId: null, yayindaMi: true, sirketId: null, resmiMi: false };
    expect(kulupteYazabilirMi(p)).toBe(true);
    for (const ek of [{ yayindaMi: false }, { kullaniciAdi: null }, { sirketId: 'c' }]) expect(kulupteYazabilirMi({ ...p, ...ek })).toBe(false);
    expect([kulubeKatilabilirMi('student', p), kulubeKatilabilirMi('student', null), kulubeKatilabilirMi(null, p), kulubeKatilabilirMi('student', { ...p, resmiMi: true })]).toEqual([true, true, true, true]);
    expect([kulubeKatilabilirMi('company', p), kulubeKatilabilirMi('student', undefined), kulubeKatilabilirMi('student', { ...p, sirketId: 'c' })]).toEqual([false, false, false]);
  });

  test('tazeleme işareti yalnız kendi kulübünde ve bir kez', () => {
    kulubuEskit('s1');
    expect([kulupEskiMi('s2'), kulupEskiMi('s1'), kulupEskiMi('s1')]).toEqual([false, true, false]);
  });
});
