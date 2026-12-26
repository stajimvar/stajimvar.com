/**
 * Topluluk akış performansı (mobil Y6): görsel önbelleği, eşzamanlı indirme
 * sınırı, oturum değişince temizlik ve "yalnız görünen kart istek atar".
 * Sahte istemci; ağ yok, canlı Supabase'e istek yok.
 *
 * Önbellek modül düzeyinde: her sınama modülü baştan yükler (isolateModules),
 * bir sınamanın önbelleği ötekine taşınmasın.
 */
import { EszamanlilikSiniri, istenecekKimlikler, VeriAdresiOnbellegi } from '../src/veri/akis-yukleme';

jest.mock('expo-secure-store', () => ({}));

type Topluluk = typeof import('../src/veri/topluluk');
const taze = (): Topluluk => {
  let m!: Topluluk;
  jest.isolateModules(() => {
    m = require('../src/veri/topluluk');
  });
  return m;
};

type Dinleyici = (olay: string, oturum: { user: { id: string } } | null) => void;

/* supabase-js gibi: yeni dinleyiciye o anki oturumu INITIAL_SESSION ile bildirir. */
function sahte(download: jest.Mock, simdiki: string | null = 'A') {
  const dinleyiciler: Dinleyici[] = [];
  const istemci = {
    storage: { from: jest.fn(() => ({ download })) },
    auth: {
      onAuthStateChange: jest.fn((f: Dinleyici) => {
        dinleyiciler.push(f);
        queueMicrotask(() => f('INITIAL_SESSION', simdiki ? { user: { id: simdiki } } : null));
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      }),
    },
    rpc: jest.fn(),
  };
  const bildir = (olay: string, kim: string | null) => dinleyiciler.forEach((f) => f(olay, kim ? { user: { id: kim } } : null));
  return { istemci: istemci as never, bildir, rpc: istemci.rpc };
}

const indirildi = () => Promise.resolve({ data: { tur: 'image/jpeg' }, error: null });

/* Elle çözülen indirme: eşzamanlılığı adım adım saymak için. */
function bekleyenIndirme() {
  const cozuculer: (() => void)[] = [];
  const download = jest.fn(
    () =>
      new Promise((coz) => {
        cozuculer.push(() => coz({ data: { tur: 'image/jpeg' }, error: null }));
      }),
  );
  return { download, cozuculer };
}

const bosalt = () => new Promise((r) => setTimeout(r, 0));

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

/* ------------------------------------------------------------------ LRU */

describe('görsel önbelleği (LRU)', () => {
  test('adet sınırı: en eski kullanılan tahliye edilir; al() kullanımı tazeler', () => {
    const o = new VeriAdresiOnbellegi(3, 1000);
    o.koy('a', 'x');
    o.koy('b', 'x');
    o.koy('c', 'x');
    expect(o.al('a')).toBe('x');
    o.koy('d', 'x');
    expect(o.anahtarlar()).toEqual(['c', 'a', 'd']);
    expect(o.al('b')).toBeUndefined();
  });

  test('toplam uzunluk sınırı: hangisi önce dolarsa', () => {
    const o = new VeriAdresiOnbellegi(40, 10);
    o.koy('a', '1234');
    o.koy('b', '1234');
    o.koy('c', '1234');
    expect(o.anahtarlar()).toEqual(['b', 'c']);
    expect(o.toplamUzunluk).toBe(8);
    o.koy('b', '12');
    expect(o.toplamUzunluk).toBe(6);
  });

  test('tek başına sınırı aşan değer saklanmaz, ötekiler düşmez', () => {
    const o = new VeriAdresiOnbellegi(40, 10);
    o.koy('a', '1234');
    o.koy('dev', '12345678901');
    expect(o.anahtarlar()).toEqual(['a']);
  });

  test('modülün sınırları: 40 görsel / 40 MB karakter', () => {
    const m = taze();
    expect(m.GORSEL_ONBELLEK_ADEDI).toBe(40);
    expect(m.GORSEL_ONBELLEK_UZUNLUGU).toBe(40 * 1024 * 1024);
    expect(m.GORSEL_ESZAMANLI_INDIRME).toBe(3);
  });
});

/* -------------------------------------------------------------- indirme */

describe('gorselIndir önbelleği', () => {
  test('aynı yolun ikinci isteği önbellekten: download bir kez', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const { istemci } = sahte(download);
    expect(await m.gorselIndir('u/p/a.jpg', istemci)).toBe('data:image/jpeg;base64,QUJD');
    expect(await m.gorselIndir('u/p/a.jpg', istemci)).toBe('data:image/jpeg;base64,QUJD');
    expect(m.gorselOnbellektenAl('u/p/a.jpg')).toBe('data:image/jpeg;base64,QUJD');
    expect(download).toHaveBeenCalledTimes(1);
  });

  test('aynı anda iki istek tek indirme; hata (null) saklanmaz, yeniden denenir', async () => {
    const m = taze();
    const download = jest.fn(() => Promise.resolve({ data: null, error: { message: '400' } }));
    const { istemci } = sahte(download);
    const [a, b] = await Promise.all([m.gorselIndir('u/p/b.jpg', istemci), m.gorselIndir('u/p/b.jpg', istemci)]);
    expect([a, b]).toEqual([null, null]);
    expect(download).toHaveBeenCalledTimes(1);
    await m.gorselIndir('u/p/b.jpg', istemci);
    expect(download).toHaveBeenCalledTimes(2);
  });

  test('41. görsel en eskiyi tahliye eder', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const { istemci } = sahte(download);
    for (let i = 0; i <= 40; i++) await m.gorselIndir(`u/p/${i}.jpg`, istemci);
    expect(m.gorselOnbellekDurumu().adet).toBe(40);
    expect(m.gorselOnbellektenAl('u/p/0.jpg')).toBeUndefined();
    expect(m.gorselOnbellektenAl('u/p/40.jpg')).toBeDefined();
  });
});

/* ------------------------------------------------- kova parametresi (v4) */

/*
  Profil fotoğrafı için gorselIndir yalnız kova parametresiyle genelleşti
  (14 Aralık 2026). Varsayılan çağrı eskisi gibi sosyal-paylasim; kova
  önbellek ve uçuş anahtarına giriyor; indirme yine oturumla (download),
  imzalı adres hiç istenmiyor.
*/
describe('gorselIndir kova parametresi', () => {
  function kovali(download: jest.Mock) {
    const createSignedUrl = jest.fn();
    const getPublicUrl = jest.fn();
    const from = jest.fn(() => ({ download, createSignedUrl, getPublicUrl }));
    const istemci = { storage: { from }, auth: { onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })) } };
    return { istemci: istemci as never, from, createSignedUrl, getPublicUrl };
  }

  test('varsayılan kova aynı: sosyal-paylasim', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const k = kovali(download);
    await m.gorselIndir('u/p/a.jpg', k.istemci);
    expect(k.from).toHaveBeenCalledWith('sosyal-paylasim');
    expect(m.SOSYAL_PAYLASIM_KOVASI).toBe('sosyal-paylasim');
  });

  test('avatar: sosyal-avatar kovasından oturumla download; createSignedUrl / getPublicUrl yok', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const k = kovali(download);
    expect(m.SOSYAL_AVATAR_KOVASI).toBe('sosyal-avatar');
    expect(await m.gorselIndir('u1/avatar.jpg', k.istemci, m.SOSYAL_AVATAR_KOVASI)).toBe('data:image/jpeg;base64,QUJD');
    expect(k.from).toHaveBeenCalledWith('sosyal-avatar');
    expect(download).toHaveBeenCalledWith('u1/avatar.jpg');
    expect(k.createSignedUrl).not.toHaveBeenCalled();
    expect(k.getPublicUrl).not.toHaveBeenCalled();
  });

  test('kova anahtarda: aynı yol iki kovada ayrı indirilir ve ayrı saklanır', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const k = kovali(download);
    await m.gorselIndir('ortak/yol.jpg', k.istemci);
    expect(m.gorselOnbellektenAl('ortak/yol.jpg')).toBeDefined();
    expect(m.gorselOnbellektenAl('ortak/yol.jpg', m.SOSYAL_AVATAR_KOVASI)).toBeUndefined();
    await m.gorselIndir('ortak/yol.jpg', k.istemci, m.SOSYAL_AVATAR_KOVASI);
    expect(download).toHaveBeenCalledTimes(2);
    expect(m.gorselOnbellektenAl('ortak/yol.jpg', m.SOSYAL_AVATAR_KOVASI)).toBeDefined();
    /* İkinci istek her iki kovada da önbellekten. */
    await m.gorselIndir('ortak/yol.jpg', k.istemci);
    await m.gorselIndir('ortak/yol.jpg', k.istemci, m.SOSYAL_AVATAR_KOVASI);
    expect(download).toHaveBeenCalledTimes(2);
  });

  test('uçuştaki paylaşım da kovaya göre: aynı yol iki kovada aynı anda iki indirme', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const k = kovali(download);
    await Promise.all([m.gorselIndir('x.jpg', k.istemci), m.gorselIndir('x.jpg', k.istemci, m.SOSYAL_AVATAR_KOVASI), m.gorselIndir('x.jpg', k.istemci)]);
    expect(download).toHaveBeenCalledTimes(2);
  });
});

/* ------------------------------------------------------------- oturum */

describe('oturum değişince temizlik', () => {
  test('ilk bildirim temizlemez; aynı kimlikle yenileme temizlemez; başka hesap ve çıkış temizler', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const { istemci, bildir } = sahte(download);
    await m.gorselIndir('u/p/a.jpg', istemci);
    bildir('TOKEN_REFRESHED', 'A');
    expect(m.gorselOnbellektenAl('u/p/a.jpg')).toBeDefined();

    bildir('SIGNED_IN', 'B');
    expect(m.gorselOnbellekDurumu().adet).toBe(0);
    await m.gorselIndir('u/p/a.jpg', istemci);
    expect(download).toHaveBeenCalledTimes(2);

    /* Bağlantısızken gelen null çıkış değil: önbellek duruyor. */
    bildir('INITIAL_SESSION', null);
    expect(m.gorselOnbellektenAl('u/p/a.jpg')).toBeDefined();
    bildir('SIGNED_OUT', null);
    expect(m.gorselOnbellektenAl('u/p/a.jpg')).toBeUndefined();
  });

  test('oturum değişirken uçuştaki eski indirme önbelleğe yazılmaz; sıradaki eski istek atılmaz', async () => {
    const m = taze();
    const { download, cozuculer } = bekleyenIndirme();
    const { istemci, bildir } = sahte(download);
    const sozler = ['1', '2', '3', '4'].map((y) => m.gorselIndir(`u/p/${y}.jpg`, istemci));
    await bosalt();
    expect(download).toHaveBeenCalledTimes(3);
    bildir('SIGNED_IN', 'B');
    cozuculer.forEach((c) => c());
    await Promise.all(sozler);
    /* 4. istek sıradaydı: yeni oturumla atılmadı. */
    expect(download).toHaveBeenCalledTimes(3);
    expect(m.gorselOnbellekDurumu().adet).toBe(0);
  });
});

/* ------------------------------------------------------- eşzamanlılık */

describe('eşzamanlı indirme sınırı', () => {
  test('aynı anda en çok 3 download; biri bitince sıradaki başlar', async () => {
    const m = taze();
    const { download, cozuculer } = bekleyenIndirme();
    const { istemci } = sahte(download);
    const sozler = [1, 2, 3, 4, 5].map((i) => m.gorselIndir(`u/p/${i}.jpg`, istemci));
    await bosalt();
    expect(download).toHaveBeenCalledTimes(3);
    expect(m.gorselOnbellekDurumu()).toMatchObject({ calisan: 3, bekleyen: 2 });
    cozuculer[0]();
    await bosalt();
    expect(download).toHaveBeenCalledTimes(4);
    cozuculer.slice(1).forEach((c) => c());
    await bosalt();
    cozuculer.slice(1).forEach((c) => c());
    await Promise.all(sozler);
    expect(download).toHaveBeenCalledTimes(5);
    expect(m.gorselOnbellekDurumu()).toMatchObject({ calisan: 0, bekleyen: 0 });
  });

  test('EszamanlilikSiniri: reddedilen iş yuvayı bırakır', async () => {
    const s = new EszamanlilikSiniri(1);
    await expect(s.calistir(() => Promise.reject(new Error('x')))).rejects.toThrow('x');
    await expect(s.calistir(() => Promise.resolve(7))).resolves.toBe(7);
    expect(s.calisanSayisi).toBe(0);
  });
});

/* ----------------------------------------------------------- görünürlük */

describe('yalnız görünen kart istek atar', () => {
  const kimlikler = Array.from({ length: 20 }, (_, i) => `p${i}`);

  test('görünür + öndeki 2 kart; ekran dışı yok', () => {
    expect(istenecekKimlikler([0, 1], kimlikler, 2)).toEqual(['p0', 'p1', 'p2', 'p3']);
    expect(istenecekKimlikler([7, 6], kimlikler, 2)).toEqual(['p6', 'p7', 'p8', 'p9']);
    expect(istenecekKimlikler([18, 19], kimlikler, 2)).toEqual(['p18', 'p19']);
    expect(istenecekKimlikler([], kimlikler, 2)).toEqual([]);
    expect(istenecekKimlikler([null, undefined, 25], kimlikler, 2)).toEqual([]);
  });

  test('ilk sayfa: 20 paylaşımdan yalnız istenen 4 kartın görseli ve beğeni sayısı istenir', async () => {
    const m = taze();
    const download = jest.fn(indirildi);
    const { istemci, rpc } = sahte(download);
    rpc.mockImplementation((_ad: string, arg: { hedef_post: string }) => Promise.resolve(arg.hedef_post === 'p1' ? { data: null, error: { message: 'x' } } : { data: [{ adet: 2 }], error: null }));
    const idler = istenecekKimlikler([0, 1], kimlikler, 2);
    await Promise.all(idler.map((id) => m.gorselIndir(`u/${id}/0.jpg`, istemci)));
    expect((download.mock.calls as unknown as string[][]).map((c) => c[0])).toEqual(idler.map((id) => `u/${id}/0.jpg`));
    const sayilar = await m.begeniSayilariGetir(idler, istemci);
    expect(rpc).toHaveBeenCalledTimes(4);
    /* Hata veren kimlik haritada yok: sayı basılmaz, uydurulmaz. */
    expect([...sayilar]).toEqual([
      ['p0', 2],
      ['p2', 2],
      ['p3', 2],
    ]);
  });
});
