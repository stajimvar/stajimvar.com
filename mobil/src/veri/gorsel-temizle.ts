/**
 * GÖRSELDEN KONUM BİLGİSİNİ TEMİZLE (mobil B6-5) — saf, bağımlılıksız.
 *
 * NEDEN: web fotoğrafı canvas'a yeniden çizerek 1600 piksele küçültüyor;
 * yeniden çizim piksellerden başka hiçbir şey taşımadığı için EXIF (GPS
 * konumu dahil) orada kendiliğinden düşüyor (PaylasimOlustur.tsx,
 * gorseliKucult). Mobilde görsel paketi yok (image-manipulator eklenmedi),
 * dosya olduğu gibi gidiyordu: telefon fotoğrafının konumu paylaşımı
 * görenlere ulaşabilirdi. Bu modül aynı korumayı BAYT düzeyinde veriyor.
 * Küçültme farkı sürüyor: mobilden giden fotoğraf web'dekinden büyük.
 *
 * NE KALIYOR, NE GİDİYOR
 *  · JPEG: Exif korunuyor ama GPS IFD'si (girdi tablosu ve girdilerin
 *    işaret ettiği değerler) sıfırlanıyor; Orientation ve öteki etiketler
 *    yerinde — yön bozulmasın. Segment uzunluğu değişmiyor, ofsetler
 *    kaymıyor. XMP (konum da taşıyabiliyor) ve APP13 (Photoshop/IPTC)
 *    segmentleri tamamen çıkıyor.
 *  · PNG: eXIf, iTXt, tEXt, zTXt chunk'ları çıkıyor; ötekilerin CRC'si
 *    kendi içinde, değişmiyor.
 *  · WebP: EXIF ve 'XMP ' chunk'ları çıkıyor, RIFF boyutu ve VP8X
 *    bayrakları güncelleniyor.
 *
 * GÜVENLİ TARAF: Exif yapısı beklenmedikse (sınır dışı ofset, bilinmeyen
 * tür) Exif segmentinin TAMAMI çıkıyor — konum sızmaktansa yön kaybı.
 * Dosyanın kendisi okunamıyorsa hata fırlatılıyor ve çağıran YÜKLEMİYOR.
 *
 * KAPSAM DIŞI (dürüst sınır): üretici notu (MakerNote) ya da gömülü küçük
 * resmin kendi Exif'i içinde, standart dışı yerde konum tutan cihazlar
 * olabilir; burada ayrıştırılmıyor.
 */

export type TemizlenenTur = 'image/jpeg' | 'image/png' | 'image/webp';

export class GorselIslenemedi extends Error {
  constructor(sebep: string) {
    super(sebep);
    this.name = 'GorselIslenemedi';
  }
}

function birlestir(parcalar: Uint8Array[]): Uint8Array {
  const toplam = parcalar.reduce((t, p) => t + p.length, 0);
  const sonuc = new Uint8Array(toplam);
  let i = 0;
  for (const p of parcalar) {
    sonuc.set(p, i);
    i += p.length;
  }
  return sonuc;
}

const ascii = (b: Uint8Array, bas: number, metin: string): boolean => {
  if (bas + metin.length > b.length) return false;
  for (let i = 0; i < metin.length; i += 1) if (b[bas + i] !== metin.charCodeAt(i)) return false;
  return true;
};

export function konumBilgisiniTemizle(bayt: Uint8Array, tur: TemizlenenTur | string | null): Uint8Array {
  if (tur === 'image/jpeg') return jpegTemizle(bayt);
  if (tur === 'image/png') return pngTemizle(bayt);
  if (tur === 'image/webp') return webpTemizle(bayt);
  throw new GorselIslenemedi('bilinmeyen-tur');
}

/* ------------------------------------------------------------------ JPEG */

const EXIF_ONEKI = 'Exif\0\0';
const XMP_ONEKI = 'http://ns.adobe.com/xap/1.0/\0';
const XMP_UZANTI_ONEKI = 'http://ns.adobe.com/xmp/extension/\0';

function jpegTemizle(b: Uint8Array): Uint8Array {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) throw new GorselIslenemedi('jpeg-degil');
  const parcalar: Uint8Array[] = [b.slice(0, 2)];
  let i = 2;
  for (;;) {
    if (i + 1 >= b.length || b[i] !== 0xff) throw new GorselIslenemedi('jpeg-bozuk');
    /* Dolgu: art arda 0xFF'ler bir sonraki işaretçiye kadar atlanır. */
    while (b[i + 1] === 0xff && i + 2 < b.length) i += 1;
    const isaret = b[i + 1];
    if (isaret === 0xd9) {
      parcalar.push(b.slice(i, i + 2));
      return birlestir(parcalar);
    }
    if (isaret === 0x01 || (isaret >= 0xd0 && isaret <= 0xd7)) {
      parcalar.push(b.slice(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 4 > b.length) throw new GorselIslenemedi('jpeg-bozuk');
    const uzunluk = (b[i + 2] << 8) | b[i + 3];
    const son = i + 2 + uzunluk;
    if (uzunluk < 2 || son > b.length) throw new GorselIslenemedi('jpeg-bozuk');
    /* SOS: sıkıştırılmış veri başlıyor; kalan her şey olduğu gibi. */
    if (isaret === 0xda) {
      parcalar.push(b.slice(i));
      return birlestir(parcalar);
    }
    const segment = b.slice(i, son);
    const veri = i + 4;
    if (isaret === 0xed) {
      /* APP13 (Photoshop/IPTC): çıkar. */
    } else if (isaret === 0xe1 && (ascii(b, veri, XMP_ONEKI) || ascii(b, veri, XMP_UZANTI_ONEKI))) {
      /* XMP: çıkar. */
    } else if (isaret === 0xe1 && ascii(b, veri, EXIF_ONEKI)) {
      /* Exif: GPS sıfırlanır; yapı beklenmedikse segment tamamen çıkar. */
      if (exifGpsSifirla(segment, 4 + EXIF_ONEKI.length)) parcalar.push(segment);
    } else {
      parcalar.push(segment);
    }
    i = son;
  }
}

const TUR_BOYU: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 13: 4 };

/**
 * `seg` içinde TIFF başlığı `tiff` ofsetinde. GPS IFD'sini yerinde sıfırlar.
 * Başarılıysa true; yapı beklenmedikse false (çağıran segmenti atar).
 */
function exifGpsSifirla(seg: Uint8Array, tiff: number): boolean {
  const uz = seg.length - tiff;
  if (uz < 8) return false;
  let kucukUc: boolean;
  if (seg[tiff] === 0x49 && seg[tiff + 1] === 0x49) kucukUc = true;
  else if (seg[tiff] === 0x4d && seg[tiff + 1] === 0x4d) kucukUc = false;
  else return false;
  const u16 = (o: number) => (kucukUc ? seg[tiff + o] | (seg[tiff + o + 1] << 8) : (seg[tiff + o] << 8) | seg[tiff + o + 1]);
  const u32 = (o: number) =>
    kucukUc
      ? (seg[tiff + o] | (seg[tiff + o + 1] << 8) | (seg[tiff + o + 2] << 16) | (seg[tiff + o + 3] << 24)) >>> 0
      : ((seg[tiff + o] << 24) | (seg[tiff + o + 1] << 16) | (seg[tiff + o + 2] << 8) | seg[tiff + o + 3]) >>> 0;
  if (u16(2) !== 42) return false;

  const ifd0 = u32(4);
  if (ifd0 < 8 || ifd0 + 2 > uz) return false;
  const n0 = u16(ifd0);
  if (ifd0 + 2 + n0 * 12 + 4 > uz) return false;

  let gps = -1;
  for (let k = 0; k < n0; k += 1) {
    const g = ifd0 + 2 + k * 12;
    if (u16(g) === 0x8825) gps = u32(g + 8);
  }
  if (gps === -1) return true;
  if (gps < 8 || gps + 2 > uz) return false;
  const ng = u16(gps);
  const gpsSon = gps + 2 + ng * 12 + 4;
  if (gpsSon > uz) return false;

  /* Önce bütün değer alanlarını doğrula; biri bile bozuksa hiçbirine dokunma, segment atılsın. */
  const alanlar: [number, number][] = [];
  for (let k = 0; k < ng; k += 1) {
    const g = gps + 2 + k * 12;
    const boy = TUR_BOYU[u16(g + 2)];
    if (!boy) return false;
    const toplam = boy * u32(g + 4);
    if (toplam > 4) {
      const deger = u32(g + 8);
      if (deger < 8 || deger + toplam > uz) return false;
      alanlar.push([deger, toplam]);
    }
  }
  for (const [bas, boy] of alanlar) seg.fill(0, tiff + bas, tiff + bas + boy);
  /* Girdi sayısı 0, girdi tablosu ve sonraki-IFD işaretçisi 0. */
  seg.fill(0, tiff + gps, tiff + gpsSon);
  return true;
}

/* ------------------------------------------------------------------- PNG */

const PNG_IMZA = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_CIKAN = new Set(['eXIf', 'iTXt', 'tEXt', 'zTXt']);

function pngTemizle(b: Uint8Array): Uint8Array {
  if (b.length < 8 || PNG_IMZA.some((x, k) => b[k] !== x)) throw new GorselIslenemedi('png-degil');
  const parcalar: Uint8Array[] = [b.slice(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const uz = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    const son = i + 12 + uz;
    if (son > b.length) throw new GorselIslenemedi('png-bozuk');
    const ad = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    if (!PNG_CIKAN.has(ad)) parcalar.push(b.slice(i, son));
    /* IEND sonrası (varsa) kopyalanmaz: tanımsız ek veri taşınmasın. */
    if (ad === 'IEND') return birlestir(parcalar);
    i = son;
  }
  throw new GorselIslenemedi('png-bozuk');
}

/* ------------------------------------------------------------------ WebP */

const le32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

function webpTemizle(b: Uint8Array): Uint8Array {
  if (b.length < 12 || !ascii(b, 0, 'RIFF') || !ascii(b, 8, 'WEBP')) throw new GorselIslenemedi('webp-degil');
  const riffSon = le32(b, 4) + 8;
  if (riffSon > b.length || riffSon < 12) throw new GorselIslenemedi('webp-bozuk');
  const parcalar: Uint8Array[] = [];
  let i = 12;
  while (i < riffSon) {
    if (i + 8 > riffSon) throw new GorselIslenemedi('webp-bozuk');
    const ad = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
    const uz = le32(b, i + 4);
    /* Tek sayı uzunlukta chunk'ın arkasında bir dolgu baytı var. */
    const son = i + 8 + uz + (uz % 2);
    if (son > riffSon) throw new GorselIslenemedi('webp-bozuk');
    if (ad !== 'EXIF' && ad !== 'XMP ') {
      const parca = b.slice(i, son);
      if (ad === 'VP8X' && uz >= 1) parca[8] &= ~(0x08 | 0x04);
      parcalar.push(parca);
    }
    i = son;
  }
  const govde = birlestir(parcalar);
  const sonuc = new Uint8Array(12 + govde.length);
  sonuc.set(b.slice(0, 12), 0);
  const boy = sonuc.length - 8;
  sonuc[4] = boy & 0xff;
  sonuc[5] = (boy >>> 8) & 0xff;
  sonuc[6] = (boy >>> 16) & 0xff;
  sonuc[7] = (boy >>> 24) & 0xff;
  sonuc.set(govde, 12);
  return sonuc;
}
