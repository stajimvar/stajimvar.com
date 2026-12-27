/**
 * PROFİL VİTRİNİ: profilde görünen yetenekler ve öne çıkan paylaşım
 * (20270408010000). Saf kararlar burada; sınırların asıl sahibi sunucudaki
 * `profil_vitrini_kontrol`. Arayüz aynı kuralı önden uyguluyor ki kullanıcı
 * her basışta reddedilen bir seçim yapmasın.
 */

/** Sunucudaki 'yetenek-en-cok-6' sınırı. */
export const EN_COK_YETENEK = 6;

/**
 * CV'deki yeteneklerin seçilebilir adları. Ad KIRPILMIYOR: sunucu
 * `student_skills.name` ile birebir eşitlik arıyor. Aynı ad iki kez
 * sunulmuyor ('yetenek-tekrar').
 *
 * @param {{ name: string }[] | null | undefined} yetenekler
 * @returns {string[]}
 */
export function secilebilirYetenekler(yetenekler) {
  return [...new Set((yetenekler ?? []).map((y) => y.name).filter((ad) => ad && ad.trim()))];
}

/**
 * Seçimde bir adı aç/kapat. Sınır doluyken yeni ad eklenmiyor, listedeki ad
 * her zaman kaldırılabiliyor.
 *
 * @param {string[]} secili
 * @param {string} ad
 * @returns {string[]}
 */
export function yetenekCevir(secili, ad) {
  if (secili.includes(ad)) return secili.filter((y) => y !== ad);
  return secili.length >= EN_COK_YETENEK ? secili : [...secili, ad];
}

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
  'yetenek-en-cok-6': 'En çok 6 yetenek seçebilirsin.',
  'yetenek-tekrar': 'Aynı yetenek iki kez seçilemez.',
  'yetenek-cvde-yok': 'Seçtiğin yeteneklerden biri artık CV’nde yok. Sayfayı yenileyip yeniden seç.',
  'yetenek-uygunsuz': 'Seçtiğin yeteneklerden birinin adı profilde gösterilemez.',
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
