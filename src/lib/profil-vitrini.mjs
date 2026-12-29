/**
 * PROFİL VİTRİNİ: öne çıkan paylaşım (20270408010000). Saf kararlar burada;
 * kuralın asıl sahibi sunucudaki `profil_vitrini_kontrol`.
 */

/**
 * Öne çıkan paylaşımı listenin başına alır; liste AYNI satırlardan oluşuyor,
 * yani paylaşım iki kez çıkmıyor ve sayı değişmiyor.
 *
 * `oneCikanId` yalnız bakanın GÖREBİLDİĞİ listede aranıyor. Listede yoksa
 * (kitle kapalı, arşivlenmiş) `null` dönüyor ve ekranda hiçbir iz kalmıyor.
 *
 * @template {{ id: string, arsivAni?: string | null }} P
 * @param {P[]} paylasimlar
 * @param {string | null | undefined} oneCikanId
 * @returns {{ liste: P[], oneCikanId: string | null }}
 */
export function oneCikaniBasaAl(paylasimlar, oneCikanId) {
  const secilen = oneCikanId ? paylasimlar.find((p) => p.id === oneCikanId && !p.arsivAni) : undefined;
  if (!secilen) return { liste: paylasimlar, oneCikanId: null };
  return { liste: [secilen, ...paylasimlar.filter((p) => p !== secilen)], oneCikanId: secilen.id };
}

const CUMLELER = {
  'one-cikan-kendi-paylasimin-olmali': 'Yalnız profilinde duran kendi paylaşımını öne çıkarabilirsin.',
};

/**
 * Sunucunun hata kodundan kısa cümle; tanınmayan hatada `yedek`.
 *
 * @param {string | null | undefined} ileti
 * @param {string} yedek
 * @returns {string}
 */
export function vitrinHataCumlesi(ileti, yedek) {
  const kod = Object.keys(CUMLELER).find((k) => (ileti ?? '').includes(k));
  return kod ? CUMLELER[/** @type {keyof typeof CUMLELER} */ (kod)] : yedek;
}
