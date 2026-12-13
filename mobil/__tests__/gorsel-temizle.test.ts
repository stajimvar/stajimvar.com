/**
 * Görselden konum bilgisini temizleme (mobil B6-5). Dosyalar testte elle
 * kuruluyor: gerçek bir fotoğraf ya da ağ yok.
 */
import { GorselIslenemedi, konumBilgisiniTemizle } from '../src/veri/gorsel-temizle';

const metin = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

function bul(b: Uint8Array, aranan: number[]): number {
  outer: for (let i = 0; i + aranan.length <= b.length; i += 1) {
    for (let k = 0; k < aranan.length; k += 1) if (b[i + k] !== aranan[k]) continue outer;
    return i;
  }
  return -1;
}

/* ---------------------------------------------------------------- JPEG */

/*
  TIFF düzeni (ofsetler TIFF başına göre):
   0  bayt sırası + 42 + IFD0 ofseti (8)
   8  IFD0: 2 girdi — Orientation=6 (SHORT), GPSInfo → gpsOfset
  38  GPS IFD: 2 girdi — GPSLatitudeRef 'N' (satır içi), GPSLatitude 3 RATIONAL → 68
  68  enlem değerleri (24 bayt)
*/
const ENLEM = [41, 1, 7, 1, 98765, 1000];

function tiff(kucukUc: boolean, gpsOfset = 38): Uint8Array {
  const t = new Uint8Array(92);
  const w16 = (o: number, v: number) => (kucukUc ? t.set([v & 0xff, v >> 8], o) : t.set([v >> 8, v & 0xff], o));
  const w32 = (o: number, v: number) =>
    kucukUc ? t.set([v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, v >>> 24], o) : t.set([v >>> 24, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff], o);
  t.set(kucukUc ? [0x49, 0x49] : [0x4d, 0x4d], 0);
  w16(2, 42);
  w32(4, 8);
  w16(8, 2);
  w16(10, 0x0112); w16(12, 3); w32(14, 1); w16(18, 6);
  w16(22, 0x8825); w16(24, 4); w32(26, 1); w32(30, gpsOfset);
  w32(34, 0);
  w16(38, 2);
  w16(40, 0x0001); w16(42, 2); w32(44, 2); t.set([0x4e, 0], 48);
  w16(52, 0x0002); w16(54, 5); w32(56, 3); w32(60, 68);
  w32(64, 0);
  ENLEM.forEach((v, k) => w32(68 + k * 4, v));
  return t;
}

const segment = (isaret: number, veri: number[] | Uint8Array) => {
  const uz = veri.length + 2;
  return [0xff, isaret, uz >> 8, uz & 0xff, ...Array.from(veri)];
};
const XMP = [...metin('http://ns.adobe.com/xap/1.0/\0'), ...metin('<x:xmpmeta><exif:GPSLatitude>41,1.7N</exif:GPSLatitude></x:xmpmeta>')];
const JFIF = [...metin('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0];
const KUYRUK = [0xff, 0xda, 0x00, 0x08, 1, 1, 0, 0, 0x3f, 0, 0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9];

function jpeg(t: Uint8Array): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    ...segment(0xe0, JFIF),
    ...segment(0xe1, [...metin('Exif\0\0'), ...Array.from(t)]),
    ...segment(0xe1, XMP),
    ...segment(0xed, [...metin('Photoshop 3.0\0'), 1, 2, 3]),
    ...KUYRUK,
  ]);
}

/* Enlem değerlerinin dosyadaki bayt dizisi (bayt sırasına göre). */
const enlemBaytlari = (t: Uint8Array) => Array.from(t.slice(68, 92));

describe.each([
  ['II (küçük uç)', true],
  ['MM (büyük uç)', false],
])('JPEG %s', (_ad, kucukUc) => {
  const okuU16 = (b: Uint8Array, o: number) => (kucukUc ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);

  test('GPS sıfırlanır, Orientation kalır, XMP ve APP13 çıkar, SOS sonrası birebir', () => {
    const t = tiff(kucukUc);
    const giris = jpeg(t);
    expect(bul(giris, enlemBaytlari(t))).toBeGreaterThan(-1);
    const cikis = konumBilgisiniTemizle(giris.slice(), 'image/jpeg');

    const exif = bul(cikis, metin('Exif\0\0'));
    expect(exif).toBeGreaterThan(-1);
    const tb = exif + 6;
    /* Segment uzunluğu değişmedi: TIFF aynı yerde ve aynı boyda. */
    expect(cikis[exif - 2] * 256 + cikis[exif - 1]).toBe(2 + 6 + t.length);
    expect(okuU16(cikis, tb + 38)).toBe(0);
    expect(bul(cikis, enlemBaytlari(t))).toBe(-1);
    expect(okuU16(cikis, tb + 10)).toBe(0x0112);
    expect(okuU16(cikis, tb + 18)).toBe(6);

    expect(bul(cikis, metin('http://ns.adobe.com/xap/1.0/'))).toBe(-1);
    expect(bul(cikis, metin('GPSLatitude'))).toBe(-1);
    expect(bul(cikis, metin('Photoshop 3.0'))).toBe(-1);
    expect(bul(cikis, JFIF)).toBeGreaterThan(-1);
    expect(Array.from(cikis.slice(cikis.length - KUYRUK.length))).toEqual(KUYRUK);
    expect(Array.from(cikis.slice(0, 2))).toEqual([0xff, 0xd8]);
  });

  test('bozuk GPS ofseti: Exif segmenti tamamen çıkar (konum sızmaktansa yön kaybı)', () => {
    const t = tiff(kucukUc, 5000);
    const cikis = konumBilgisiniTemizle(jpeg(t), 'image/jpeg');
    expect(bul(cikis, metin('Exif\0\0'))).toBe(-1);
    expect(bul(cikis, enlemBaytlari(t))).toBe(-1);
    expect(Array.from(cikis.slice(cikis.length - KUYRUK.length))).toEqual(KUYRUK);
  });
});

test('JPEG: GPS değer ofseti sınır dışında → Exif tamamen çıkar', () => {
  const t = tiff(true);
  t.set([0x10, 0x27, 0, 0], 60); /* GPSLatitude değer ofseti 10000 */
  const cikis = konumBilgisiniTemizle(jpeg(t), 'image/jpeg');
  expect(bul(cikis, metin('Exif\0\0'))).toBe(-1);
});

test('JPEG: yapısı bozuk dosya hata fırlatır', () => {
  expect(() => konumBilgisiniTemizle(new Uint8Array([0xff, 0xd8, 0x00, 0x01]), 'image/jpeg')).toThrow(GorselIslenemedi);
  expect(() => konumBilgisiniTemizle(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x40, 0x00, 1, 2]), 'image/jpeg')).toThrow(GorselIslenemedi);
  expect(() => konumBilgisiniTemizle(new Uint8Array(10), 'image/jpeg')).toThrow(GorselIslenemedi);
});

/* ----------------------------------------------------------------- PNG */

const chunk = (ad: string, veri: number[]) => {
  const n = veri.length;
  return [n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff, ...metin(ad), ...veri, 0xde, 0xad, 0xbe, 0xef];
};
const PNG_IMZA = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

test('PNG: eXIf/tEXt/iTXt/zTXt çıkar; IHDR, IDAT, IEND (CRC dahil) birebir', () => {
  const ihdr = chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  const idat = chunk('IDAT', [1, 2, 3]);
  const iend = chunk('IEND', []);
  const giris = new Uint8Array([
    ...PNG_IMZA, ...ihdr,
    ...chunk('eXIf', [0x4d, 0x4d, 0, 42]),
    ...chunk('tEXt', metin('Comment\0konum')),
    ...chunk('iTXt', metin('XML:com.adobe.xmp\0\0\0\0\0<x/>')),
    ...chunk('zTXt', metin('Raw\0\0x')),
    ...idat, ...iend,
  ]);
  expect(Array.from(konumBilgisiniTemizle(giris, 'image/png'))).toEqual([...PNG_IMZA, ...ihdr, ...idat, ...iend]);
});

test('PNG: IEND yoksa ya da chunk taşıyorsa hata', () => {
  expect(() => konumBilgisiniTemizle(new Uint8Array([...PNG_IMZA, ...chunk('IHDR', [1])]), 'image/png')).toThrow(GorselIslenemedi);
  expect(() => konumBilgisiniTemizle(new Uint8Array([...PNG_IMZA, 0, 0, 1, 0, ...metin('IDAT'), 1]), 'image/png')).toThrow(GorselIslenemedi);
});

/* ---------------------------------------------------------------- WebP */

const wchunk = (ad: string, veri: number[]) => {
  const n = veri.length;
  return [...metin(ad), n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24, ...veri, ...(n % 2 ? [0] : [])];
};
const riff = (govde: number[]) => {
  const n = govde.length + 4;
  return new Uint8Array([...metin('RIFF'), n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24, ...metin('WEBP'), ...govde]);
};

test('WebP: EXIF ve XMP çıkar (tek uzunlukta dolgu dahil), RIFF boyutu ve VP8X bayrakları güncellenir', () => {
  const vp8x = wchunk('VP8X', [0x08 | 0x04 | 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const vp8 = wchunk('VP8 ', [9, 8, 7, 6, 5]);
  const giris = riff([...vp8x, ...wchunk('EXIF', [0x49, 0x49, 42]), ...vp8, ...wchunk('XMP ', metin('<x/>'))]);
  const cikis = konumBilgisiniTemizle(giris, 'image/webp');
  const beklenenVp8x = [...vp8x];
  beklenenVp8x[8] = 0x10;
  expect(Array.from(cikis)).toEqual(Array.from(riff([...beklenenVp8x, ...vp8])));
  const boy = cikis[4] | (cikis[5] << 8) | (cikis[6] << 16) | (cikis[7] << 24);
  expect(boy).toBe(cikis.length - 8);
  expect(bul(cikis, metin('EXIF'))).toBe(-1);
  expect(bul(cikis, metin('XMP '))).toBe(-1);
});

test('WebP: RIFF boyutu dosyadan büyükse ya da chunk taşıyorsa hata', () => {
  const bozuk = riff(wchunk('VP8 ', [1, 2]));
  bozuk[4] = 0xff;
  expect(() => konumBilgisiniTemizle(bozuk, 'image/webp')).toThrow(GorselIslenemedi);
  const tasan = riff([...metin('VP8 '), 50, 0, 0, 0, 1, 2]);
  expect(() => konumBilgisiniTemizle(tasan, 'image/webp')).toThrow(GorselIslenemedi);
});

test('bilinmeyen tür ve tür/içerik uyuşmazlığı hata fırlatır', () => {
  expect(() => konumBilgisiniTemizle(new Uint8Array([1, 2, 3]), 'image/gif')).toThrow(GorselIslenemedi);
  expect(() => konumBilgisiniTemizle(new Uint8Array([...PNG_IMZA, ...chunk('IEND', [])]), 'image/jpeg')).toThrow(GorselIslenemedi);
});
