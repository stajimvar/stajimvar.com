/**
 * KURUM ADI → LOGO (23 Aralık 2026)
 *
 * Fırsat kaydında `organization_logo_url` boşsa kart baş harflere düşüyordu;
 * oysa logosu elimizde olan kurumlar var. Kayıttaki adres her zaman
 * öncelikli (lib/opportunities `map`), bu liste yalnız boşluğu dolduruyor.
 *
 * TAM AD EŞLEŞMESİ: kısmi eşleşme yok. "İTÜ" geçen her kurum İTÜ değil;
 * yanlış logo, logosuz karttan kötü.
 */
const LOGOLAR = {
  'TEKNOFEST': '/kurum-logolari/teknofest.png',
  'Türk Eğitim Vakfı': '/kurum-logolari/tev.png',
  'Dream Games': '/kurum-logolari/dream-games.png',
  'İTÜ ve Vodafone Business': '/kurum-logolari/itu.png',
  "L'Oréal Türkiye": '/isveren-logolari/loreal.png',
  'LC Waikiki': '/kurum-logolari/lc-waikiki.png',
  'Microsoft': '/kurum-logolari/microsoft.png',
  'Turkcell': '/kurum-logolari/turkcell.png',
  'Türkiye Cumhuriyet Merkez Bankası': '/kurum-logolari/tcmb.png',
  'Amgen Scholars': '/kurum-logolari/amgen-scholars.png',
  'Avrupa Birliği Başkanlığı': '/kurum-logolari/ab-baskanligi.png',
  'Ege Hazır Giyim ve Konfeksiyon İhracatçıları Birliği': '/kurum-logolari/ege-hazir-giyim-ihracatcilari-birligi.png',
};

/** @param {string | null | undefined} ad */
const sadelestir = (ad) => (ad ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');

const HARITA = new Map(Object.entries(LOGOLAR).map(([ad, yol]) => [sadelestir(ad), yol]));

export const KURUM_LOGO_YOLLARI = Object.values(LOGOLAR);

/**
 * @param {string | null | undefined} ad
 * @returns {string | undefined} listede olmayan kurumda `undefined`
 */
export const kurumLogosu = (ad) => HARITA.get(sadelestir(ad));
