import { katla } from './kayitli-arama.mjs';
import { firsatKategorisi, KATEGORI_ETIKETLERI } from './firsat-kategori.mjs';

/**
 * FIRSATLARDA ARAMA (21 Aralık 2026, kullanıcı kararı)
 *
 * Ana sayfa arama kutusu "Staj, burs veya şirket ara" diyor ve
 * /staj-ilanlari?q= adresine gidiyor. İlan araması burs metnine bakmıyor;
 * aynı terimin burs ve diğer fırsatlarda eşleşenleri o sayfada ayrı bir
 * blokta çıkıyor (FirsatSonuclari) ve "Tümünü gör" /firsatlar?q= adresine
 * gidiyor. İki yer de BU fonksiyonu kullanıyor: blokta görünen kayıt
 * /firsatlar'da da görünüyor, sayı ayrışmıyor.
 *
 * Alanlar /firsatlar aramasının eskiden baktığı üçü: başlık, kurum, kısa
 * açıklama. Harf katlaması ilan aramasının kendisi (lib/kayitli-arama ·
 * katla): "isletme" = "İşletme", "ogrenim" = "Öğrenim".
 */

export const FIRSAT_ARAMA_EN_AZ = 2;
export const FIRSAT_ARAMA_ILK = 3;

/**
 * @param {{ title?: string, organizationName?: string, shortDescription?: string }} firsat
 * @param {string} terim
 */
export function firsatAramaEslesiyor(firsat, terim) {
  const q = katla(terim);
  if (!q) return true;
  return katla(`${firsat?.title ?? ''} ${firsat?.organizationName ?? ''} ${firsat?.shortDescription ?? ''}`).includes(q);
}

/**
 * Ana sayfa aramasının fırsat bloğu: ilk birkaç eşleşme ve gerçek toplam.
 * Terim kısaysa ya da eşleşme yoksa `toplam` 0 — blok hiç çizilmiyor.
 *
 * @param {Array<{ title?: string, organizationName?: string, shortDescription?: string, opportunityType?: string }>} firsatlar
 * @param {string} terim
 */
export function firsatEslesmeleri(firsatlar, terim, ilk = FIRSAT_ARAMA_ILK) {
  const q = katla(terim);
  if (q.length < FIRSAT_ARAMA_EN_AZ || !Array.isArray(firsatlar)) return { ilkler: [], toplam: 0 };
  const hepsi = firsatlar.filter((f) => firsatAramaEslesiyor(f, q));
  return { ilkler: hepsi.slice(0, ilk), toplam: hepsi.length };
}

/** Satırdaki tür etiketi: kategori adı (Burslar → "Burs" değil; şeritle aynı ad). */
export function firsatKategoriEtiketi(firsat) {
  return KATEGORI_ETIKETLERI[firsatKategorisi(firsat?.opportunityType)] ?? '';
}
