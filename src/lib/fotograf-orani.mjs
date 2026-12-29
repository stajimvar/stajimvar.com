/**
 * Akış kartındaki fotoğraf çerçevesinin oranı (genişlik / yükseklik).
 */

/** Ölçüsü bilinmeyen eski görselin, dosya inene kadarki yeri. */
export const VARSAYILAN_ORAN = 4 / 5;
/** Daha uzunu (ekran görüntüsü) telefonda bir ekrana sığmıyor; bu çerçevede tam görünüyor. */
export const EN_DIK_ORAN = 9 / 16;

/** Ölçü eksik ya da anlamsızsa `null`. */
export function fotografOrani(genislik, yukseklik) {
  return genislik > 0 && yukseklik > 0 ? genislik / yukseklik : null;
}

export function cerceveOrani(ilkOran) {
  return Math.max(ilkOran ?? VARSAYILAN_ORAN, EN_DIK_ORAN);
}

/** Yüzde birden küçük fark yuvarlama payı: gözle görülen bir boşluk bırakmıyor. */
export function cerceveyiDolduruyorMu(oran, cerceve) {
  return oran !== null && Math.abs(oran / cerceve - 1) < 0.01;
}
