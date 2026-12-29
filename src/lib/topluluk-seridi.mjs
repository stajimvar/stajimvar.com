/**
 * TOPLULUK'UN TELEFON ŞERİDİ (28 Aralık 2026, kullanıcı tasarımı)
 *
 * Bağlantılar, üye olunan kulüpler ve kişiler tam beş yuvada. Yana kaydırma
 * yok (kullanıcı kuralı): sığmayan kulüpler "Tümü"nün açtığı listede.
 */
export const YUVA_SAYISI = 5;
const EN_COK_KULUP = 3;

/**
 * @template {{ slug: string }} K
 * @template P
 * @param {{ kulupler: K[], seciliSlug?: string | null, kisiler: P[], katilabilir?: boolean }} girdi
 * `kulupler` yalnız üye olunanlar; `katilabilir` = kulüp listesi okundu ve
 * hesap kulübe katılabiliyor (şirket ve okunamayan liste için false).
 * @returns {{ kulupler: K[], gizliler: K[], kisiler: P[], katil: boolean }}
 */
export function seritYuvalari({ kulupler, seciliSlug = null, kisiler, katilabilir = false }) {
  const bos = YUVA_SAYISI - 1;
  if (kulupler.length > EN_COK_KULUP) {
    const ilk = kulupler.slice(0, EN_COK_KULUP);
    const secili = kulupler.find((k) => k.slug === seciliSlug);
    /* İçinde bulunulan kulüp her zaman görünüyor; öteki ikisinin yeri oynamıyor. */
    const gorunen = secili && !ilk.includes(secili) ? [...ilk.slice(0, EN_COK_KULUP - 1), secili] : ilk;
    return { kulupler: gorunen, gizliler: kulupler.filter((k) => !gorunen.includes(k)), kisiler: [], katil: false };
  }
  const gosterilenKisiler = kisiler.slice(0, bos - kulupler.length);
  return {
    kulupler,
    gizliler: [],
    kisiler: gosterilenKisiler,
    katil: katilabilir && kulupler.length === 0 && gosterilenKisiler.length < bos,
  };
}

/** 56 piksellik karenin altına sığan ad: "Tekstil, Moda ve Hazır Giyim" → "Tekstil". */
export function kisaKulupAdi(ad) {
  return ad.split(/, | ve /)[0];
}
