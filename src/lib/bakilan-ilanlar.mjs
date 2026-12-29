/**
 * "BAKTIN" — kullanıcının kendisinin açtığı ilanlar (28 Aralık 2026).
 *
 * YALNIZ BU CİHAZDA: tarayıcı deposunda yalnız ilan kimlikleri duruyor,
 * sunucuya hiçbir şey yazılmıyor. Sayfa açılınca kendiliğinden seçilen ilk
 * ilan buraya girmiyor; çağıran yalnız gerçek seçimi yazıyor.
 *
 * Depo kapalıysa ya da doluysa (gizli pencere, kota) hata çıkmıyor; işaret
 * o zaman yalnız sekme açıkken duruyor.
 */
export const BAKILAN_ANAHTARI = 'stajimvar:bakilan-ilanlar';
/* Kayıt sonsuza kadar büyümesin; en eski bakılan önce düşüyor. */
export const EN_COK_BAKILAN = 300;

/** Bozuk ya da yabancı değer boş liste sayılıyor. */
export function bakilanlariCoz(ham) {
  try {
    const dizi = JSON.parse(ham ?? '[]');
    return Array.isArray(dizi) ? dizi.filter((x) => typeof x === 'string').slice(-EN_COK_BAKILAN) : [];
  } catch {
    return [];
  }
}

/**
 * @param {() => Pick<Storage, 'getItem' | 'setItem'> | null} depoAl  erişimin kendisi de fırlatabiliyor
 * @param {string} [anahtar]  okunan rehberler aynı kuralla ayrı anahtarda (lib/okunan-rehberler)
 */
export function bakilanDeposuKur(depoAl, anahtar = BAKILAN_ANAHTARI) {
  /** @type {Set<string> | null} */
  let idler = null;
  const aboneler = new Set();

  const depodan = () => {
    try {
      return bakilanlariCoz(depoAl()?.getItem(anahtar));
    } catch {
      return [];
    }
  };
  const hepsi = () => (idler ??= new Set(depodan()));
  const haberVer = () => {
    for (const haber of aboneler) haber();
  };

  return {
    /** @param {string} id */
    bakildiMi: (id) => hepsi().has(id),
    /** @param {string} id */
    ekle(id) {
      /* Öteki sekmenin yazdıkları ezilmesin: depo yeniden okunuyor. */
      const yeni = new Set([...hepsi(), ...depodan()]);
      const vardi = hepsi().has(id);
      yeni.delete(id);
      yeni.add(id);
      idler = new Set([...yeni].slice(-EN_COK_BAKILAN));
      try {
        depoAl()?.setItem(anahtar, JSON.stringify([...idler]));
      } catch {
        /* Sessiz: işaret bu sekmede yine çalışıyor. */
      }
      if (!vardi) haberVer();
    },
    /** Başka sekme yazdı. */
    tazele() {
      idler = new Set([...hepsi(), ...depodan()].slice(-EN_COK_BAKILAN));
      haberVer();
    },
    /** @param {() => void} haber */
    abone(haber) {
      aboneler.add(haber);
      return () => {
        aboneler.delete(haber);
      };
    },
  };
}
