/**
 * PANO KAYDIRMA EŞİĞİ (21 Aralık 2026, kullanıcı: telefonda banner parmakla
 * kaydırılamıyor). Ana sayfa ve Rehber panoları aynı kuralı kullanıyor.
 *
 * 40 px: dokunuşun doğal titremesi slayt değiştirmesin, kısa bir fiske yine
 * de geçsin. Yatay hareket dikeyden büyük olmalı; yoksa kullanıcı sayfayı
 * aşağı kaydırıyordur ve pano yerinde kalır.
 */
export const KAYDIRMA_ESIGI = 40;

/**
 * @param {number} dx bitiş x − başlangıç x
 * @param {number} dy bitiş y − başlangıç y
 * @param {number} [esik]
 * @returns {-1 | 0 | 1} 1: sonraki (sola kaydırma), -1: önceki, 0: geçiş yok
 */
export function kaydirmaYonu(dx, dy, esik = KAYDIRMA_ESIGI) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
  if (Math.abs(dx) <= esik || Math.abs(dx) <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}
