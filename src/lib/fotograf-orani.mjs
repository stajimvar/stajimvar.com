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

/** Telefonda tek fotoğraf: kendi oranında, kırpılmadan. */
export function cerceveOrani(oran) {
  return Math.max(oran ?? VARSAYILAN_ORAN, EN_DIK_ORAN);
}

/**
 * Geniş ekranda (`md`) tek fotoğraf ve her genişlikte seri, Instagram'ın
 * sınırları: 3:4 ile 1.91:1 arası.
 */
export function genisCerceveOrani(oran) {
  return Math.min(Math.max(oran ?? VARSAYILAN_ORAN, 3 / 4), 1.91);
}

/** Çerçeveyi kaplayan fotoğrafın görünmeyen payı (0–1). */
function kirpilan(oran, cerceve) {
  return 1 - Math.min(oran / cerceve, cerceve / oran);
}

/**
 * SERİNİN ÇERÇEVESİ: fotoğrafların oranlarından, toplam kırpması en az olan.
 * İlk fotoğrafa uymak yetmiyordu: beş dik fotoğrafın başındaki tek yatay,
 * beşini de ortasından kesiyordu. Eşitlikte önce gelen kazanıyor.
 *
 * @param {Array<number | null>} oranlar bilinmeyen `null`, hesaba girmiyor
 */
export function seriCerceveOrani(oranlar) {
  const bilinen = oranlar.filter((o) => o !== null);
  let secim = genisCerceveOrani(null);
  let enAz = Infinity;
  for (const aday of bilinen.map(genisCerceveOrani)) {
    const toplam = bilinen.reduce((t, o) => t + kirpilan(o, aday), 0);
    /* Pay, kayan nokta farkının eşitliği bozmasını önlüyor. */
    if (toplam < enAz - 1e-9) {
      enAz = toplam;
      secim = aday;
    }
  }
  return secim;
}
