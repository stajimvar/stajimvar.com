/**
 * Paylaşım fotoğrafında uygunsuz görsel süzgeci (26 Aralık 2026): web'in
 * kararları — uygunsuzsa hiçbir şey yüklenmez, süzgeç çalışmazsa yükleme
 * durmaz. Sahte istemci ve sahte WebView; ağ yok.
 */
import { base64Parcasi, elleBase64, gelistirmeAdresi, gezinmeSerbestMi, GORSEL_KONTROL_ADRESI, GorselKoprusu, mesajiCoz, PARCA_BOYU, type DenetimSonucu } from '../src/veri/gorsel-denetimi';
import { paylasimOlustur, type SecilenGorsel } from '../src/veri/topluluk';
import { UYGUNSUZ_GORSEL_MESAJI } from '../src/ortak/ortak';

jest.mock('expo-secure-store', () => ({}));

const coz64 = (v: string) => Array.from(atob(v), (h) => h.charCodeAt(0));

const KOKEN = 'https://stajimvar.com';
const gorsel = (uri: string): SecilenGorsel => ({ uri, mimeType: 'image/jpeg', boyut: 8, genislik: 10, yukseklik: 10 });
const jpeg = async () => new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9]).buffer;

function sahteIstemci() {
  const rpc = jest.fn((ad: string) => Promise.resolve({ data: ad === 'sosyal_paylasim_baslat' ? { id: 'p1', author_id: 'y1' } : null, error: null }));
  const upload = jest.fn(() => Promise.resolve({ data: {}, error: null }));
  return { istemci: { rpc, storage: { from: () => ({ upload, remove: jest.fn() }) } } as never, rpc, upload };
}

function paylas(denetle: (b: Uint8Array, m: string) => Promise<DenetimSonucu>, adet = 1) {
  const s = sahteIstemci();
  const denetimBitti = jest.fn();
  const is = paylasimOlustur(
    { istemciAnahtari: 'k', aciklama: '', kitle: 'baglantilarim', dosyalar: Array.from({ length: adet }, (_, i) => gorsel(`file:///${i}.jpg`)), denetle, denetimBitti },
    s.istemci,
    jpeg,
  );
  return { ...s, is, denetimBitti };
}

describe('paylasimOlustur + denetleyici', () => {
  test('uygunsuz: web cümlesi, ne taslak ne yükleme', async () => {
    const { is, rpc, upload, denetimBitti } = paylas(async () => 'uygunsuz');
    await expect(is).rejects.toMatchObject({ kod: 'gorsel-uygunsuz', message: UYGUNSUZ_GORSEL_MESAJI });
    expect(rpc).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
    expect(denetimBitti).not.toHaveBeenCalled();
  });

  test('üç fotoğrafın sonuncusu uygunsuz: hiçbiri yüklenmiyor', async () => {
    let n = 0;
    const { is, rpc, upload } = paylas(async () => (++n === 3 ? 'uygunsuz' : 'uygun'), 3);
    await expect(is).rejects.toMatchObject({ kod: 'gorsel-uygunsuz' });
    expect(n).toBe(3);
    expect(rpc).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
  });

  test.each([
    ['uygun', async () => 'uygun' as const],
    ['çalışmadı', async () => 'calismadi' as const],
    ['denetleyici hata fırlattı', async () => Promise.reject(new Error('x'))],
  ])('%s: yükleme sürüyor', async (_ad, denetle) => {
    const { is, upload, denetimBitti } = paylas(denetle, 2);
    await expect(is).resolves.toBe('p1');
    expect(upload).toHaveBeenCalledTimes(2);
    expect(denetimBitti).toHaveBeenCalledTimes(1);
  });

  test('zaman aşımı: sayfa hiç yanıt vermezse süre dolunca yükleme sürüyor', async () => {
    const kopru = new GorselKoprusu({ enjekte: jest.fn(), yenile: jest.fn() }, { ilk: 20, sonraki: 20 });
    const { is, upload } = paylas(kopru.denetle);
    await expect(is).resolves.toBe('p1');
    expect(upload).toHaveBeenCalledTimes(1);
  });
});

/* Enjekte edilen betiği gerçekten çalıştıran sahte sayfa. */
function sahteSayfa(sureler = { ilk: 1000, sonraki: 1000 }) {
  const parcalar: { kimlik: string; mime: string; sira: number; toplam: number; veri: string }[] = [];
  const yenile = jest.fn();
  const enjekte = jest.fn((betik: string) => {
    new Function('window', betik)({ gorselKontrol: (p: (typeof parcalar)[number]) => parcalar.push(p) });
  });
  const kopru = new GorselKoprusu({ enjekte, yenile }, sureler);
  const soyle = (m: object, url = KOKEN) => kopru.mesaj(JSON.stringify(m), url);
  const bekle = async (n: number) => {
    while (parcalar.length < n) await new Promise((c) => setTimeout(c, 1));
  };
  return { kopru, parcalar, yenile, enjekte, soyle, bekle };
}

describe('köprü', () => {
  test('hazır olmadan enjekte etmiyor; baytlar parça parça bozulmadan gidiyor', async () => {
    const s = sahteSayfa();
    const bayt = Uint8Array.from({ length: PARCA_BOYU + 7 }, (_, i) => (i * 31) % 256);
    const is = s.kopru.denetle(bayt, 'image/png"});alert(1);//');
    await new Promise((c) => setTimeout(c, 5));
    expect(s.enjekte).not.toHaveBeenCalled();
    s.soyle({ tur: 'hazir' });
    await s.bekle(2);
    expect(s.parcalar.map((p) => [p.sira, p.toplam])).toEqual([[0, 2], [1, 2]]);
    /* mime kaçırılmış: betik kırılmadı, değer aynen geldi. */
    expect(s.parcalar[0].mime).toBe('image/png"});alert(1);//');
    expect(s.parcalar.flatMap((p) => coz64(p.veri)).join()).toBe(bayt.join());
    s.soyle({ tur: 'sonuc', kimlik: s.parcalar[0].kimlik, durum: 'uygunsuz' });
    await expect(is).resolves.toBe('uygunsuz');
  });

  test('yabancı köken, bilinmeyen kimlik ve bozuk mesaj sonucu değiştirmiyor', async () => {
    const s = sahteSayfa();
    s.soyle({ tur: 'hazir' });
    const is = s.kopru.denetle(new Uint8Array(3), 'image/png');
    await s.bekle(1);
    const { kimlik } = s.parcalar[0];
    s.soyle({ tur: 'sonuc', kimlik, durum: 'uygunsuz' }, 'https://baska.site');
    s.soyle({ tur: 'sonuc', kimlik: 'yok', durum: 'uygunsuz' });
    s.kopru.mesaj('{', KOKEN);
    s.soyle({ tur: 'sonuc', kimlik, durum: 'uygun' });
    await expect(is).resolves.toBe('uygun');
  });

  test('süre: ilk denetim 45 sn, sonraki 20 sn; WebView yeniden açılınca yine 45', async () => {
    jest.useFakeTimers();
    try {
      const kopru = new GorselKoprusu({ enjekte: jest.fn(), yenile: jest.fn() });
      const olc = async (ms: number) => {
        let bitti = false;
        void kopru.denetle(new Uint8Array(3), 'image/png').then(() => (bitti = true));
        await jest.advanceTimersByTimeAsync(ms - 1);
        const erken = bitti;
        await jest.advanceTimersByTimeAsync(1);
        return [erken, bitti];
      };
      expect(await olc(45_000)).toEqual([false, true]);
      expect(await olc(20_000)).toEqual([false, true]);
      kopru.bozuldu();
      expect(await olc(45_000)).toEqual([false, true]);
    } finally {
      jest.useRealTimers();
    }
  });

  test('WebView çökünce bekleyen denetim hemen bitiyor, sonraki denetim yeniden açıyor', async () => {
    const s = sahteSayfa();
    const is = s.kopru.denetle(new Uint8Array(3), 'image/png');
    s.kopru.bozuldu();
    await expect(is).resolves.toBe('calismadi');
    expect(s.yenile).not.toHaveBeenCalled();
    const ikinci = s.kopru.denetle(new Uint8Array(3), 'image/png');
    expect(s.yenile).toHaveBeenCalledTimes(1);
    s.soyle({ tur: 'hazir' });
    await s.bekle(1);
    s.soyle({ tur: 'sonuc', kimlik: s.parcalar[0].kimlik, durum: 'model-calismadi' });
    await expect(ikinci).resolves.toBe('calismadi');
  });
});

test('mesaj: yalnız kendi kökenimiz ve bilinen biçim', () => {
  const sonuc = JSON.stringify({ tur: 'sonuc', kimlik: 'g1', durum: 'uygun' });
  for (const url of [KOKEN, `${KOKEN}/gorsel-kontrol`, 'https://STAJIMVAR.com/']) expect(mesajiCoz(sonuc, url)).toEqual({ tur: 'sonuc', kimlik: 'g1', durum: 'uygun' });
  for (const url of ['http://stajimvar.com', 'https://stajimvar.com.baska.site', 'https://stajimvar.com@baska.site', 'https://stajimvar.com\\@baska.site', 'https://alt.stajimvar.com', 'null', '', undefined]) {
    expect([url, mesajiCoz(sonuc, url)]).toEqual([url, null]);
  }
  for (const veri of ['null', '[]', '1', '{"tur":"baska"}', '{"tur":"sonuc","kimlik":1,"durum":"uygun"}', '{"tur":"sonuc","kimlik":"g1","durum":"constructor"}', '{"tur":"sonuc","kimlik":"g1"}', undefined, { tur: 'hazir' }]) {
    expect([veri, mesajiCoz(veri, KOKEN)]).toEqual([veri, null]);
  }
});

test('gezinme yalnız kontrol sayfasına', () => {
  expect(GORSEL_KONTROL_ADRESI).toBe(`${KOKEN}/gorsel-kontrol`);
  expect(gezinmeSerbestMi(`${KOKEN}/gorsel-kontrol`)).toBe(true);
  expect(gezinmeSerbestMi(`${KOKEN}/gorsel-kontrol.html`)).toBe(true);
  for (const url of [`${KOKEN}/`, `${KOKEN}/gorsel-kontrol/x`, 'https://stajimvar.com.baska.site/gorsel-kontrol', 'http://stajimvar.com/gorsel-kontrol', 'file:///gorsel-kontrol', 'javascript:1', 'about:blank']) {
    expect([url, gezinmeSerbestMi(url)]).toEqual([url, false]);
  }
});

test('geliştirme adresi: yalnız kontrol sayfası; yoksa ya da bozuksa canlı', () => {
  expect(gelistirmeAdresi('http://10.0.2.2:5173/gorsel-kontrol.html')).toBe('http://10.0.2.2:5173/gorsel-kontrol.html');
  for (const ham of [undefined, '', 'http://10.0.2.2:5173', 'file:///gorsel-kontrol']) expect(gelistirmeAdresi(ham)).toBe(`${KOKEN}/gorsel-kontrol`);
});

test('base64: btoa olmadan da aynı sonuç', () => {
  for (const n of [0, 1, 2, 3, 257]) {
    const bayt = Uint8Array.from({ length: n }, (_, i) => 255 - (i % 256));
    expect(coz64(base64Parcasi(bayt, 0))).toEqual([...bayt]);
    expect(elleBase64(String.fromCharCode(...bayt))).toBe(base64Parcasi(bayt, 0));
  }
});
