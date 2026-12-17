import { oneCikanPuani } from './one-cikan-burslar.mjs';

/**
 * ÖNE ÇIKAN FIRSATLAR — Fırsatlar sayfasının yatay şeridi (17 Aralık 2026,
 * kullanıcının mobil tasarımı).
 *
 * NEDEN AYRI KURAL
 * ----------------
 * `oneCikanBurslar` yalnız 45 gün içinde kapanan kayıtları alıyor. Katalogda
 * son başvuru tarihi yazan kayıt çok az (çoğu "takvim için resmî kaynağı
 * kontrol edin"); o kuralla şerit hiç çizilmezdi.
 *
 * SEÇİM YİNE VERİDEN, UYDURMA SEÇKİ YOK
 * -------------------------------------
 *   1. Logosu VE doğrulanmış kaynağı olmayan kayıt girmiyor: vitrinde
 *      görselsiz ya da kaynağı belirsiz kart durmuyor.
 *   2. Sıra `oneCikanPuani` (yaklaşan son tarih, doğrulanmış tutar, kaynak,
 *      görsel); eşitlikte listenin kendi sırası korunuyor — çağıran zaten
 *      sıralanmış listeyi veriyor, sayfa ile şerit aynı sırayı söylüyor.
 *   3. Üçten az aday varsa şerit hiç çizilmiyor (boş dizi).
 */

export const ONE_CIKAN_FIRSAT_EN_FAZLA = 8;
export const ONE_CIKAN_FIRSAT_EN_AZ = 3;

export function oneCikabilirFirsat(item) {
  return Boolean(item?.organizationLogoUrl && item?.verifiedAt);
}

export function oneCikanFirsatlar(items = [], now = new Date()) {
  const aday = (items || [])
    .map((item, sira) => ({ item, sira }))
    .filter(({ item }) => oneCikabilirFirsat(item));
  if (aday.length < ONE_CIKAN_FIRSAT_EN_AZ) return [];
  return aday
    .sort((a, b) => oneCikanPuani(b.item, now) - oneCikanPuani(a.item, now) || a.sira - b.sira)
    .slice(0, ONE_CIKAN_FIRSAT_EN_FAZLA)
    .map(({ item }) => item);
}
