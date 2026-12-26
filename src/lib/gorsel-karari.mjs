/**
 * UYGUNSUZ GÖRSEL KARARI (20 Aralık 2026)
 *
 * nsfwjs (MobileNetV2) beş sınıf veriyor: Drawing, Hentai, Neutral, Porn,
 * Sexy. Karar YALNIZ açık cinsel içerikte (Porn, Hentai) veriliyor.
 * "Sexy" bilerek engellenmiyor: moda/tekstil öğrencilerinin manken ve
 * kıyafet fotoğrafları bu sınıfa düşebiliyor, gerçek öğrenciyi engellerdi.
 * Model şiddet içeriğini tanımıyor.
 *
 * Saf fonksiyon: tarayıcı modeli olmadan sınanabiliyor
 * (tests/gorsel-suzgeci.test.mjs).
 */

export const UYGUNSUZ_GORSEL_MESAJI =
  'Bu fotoğraf uygunsuz içerik barındırıyor gibi görünüyor, yüklenemedi. Başka bir fotoğraf seç.';

export const ESIKLER = Object.freeze({ tekSinif: 0.6, toplam: 0.7 });

/**
 * @param {Array<{ className: string, probability: number }>} tahminler
 * @returns {boolean}
 */
export function uygunsuzGorselKarari(tahminler) {
  const olasilik = (ad) => Number(tahminler.find((t) => t.className === ad)?.probability ?? 0);
  const porn = olasilik('Porn');
  const hentai = olasilik('Hentai');
  return porn >= ESIKLER.tekSinif || hentai >= ESIKLER.tekSinif || porn + hentai >= ESIKLER.toplam;
}
