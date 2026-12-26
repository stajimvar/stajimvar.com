import { katla, TR_ILLERI } from './il-bul.mjs';

/**
 * Öğrencinin zorunlu temel bilgileri: okul, bölüm, şehir (17 Kasım 2026).
 * Pencere (OgrenciTemelBilgileri.tsx) ve kapı (App.tsx) aynı kuralı kullanıyor.
 *
 * @typedef {{ university: string, department: string, city: string }} TemelBilgiler
 */

/* Sunucudaki student_profiles_city_bicimi kısıtının aynısı (20270405010000); testi göçle karşılaştırıyor. */
export const SEHIR_BICIMI = /^[A-ZÇĞİÖŞÜÂÎÛÀÁÃÄÅÆÈÉÊËÌÍÏÑÒÓÔÕØÙÚÝĄĆČĎĘĚŁŃŇŐŘŚŠŤŮŰŹŻŽ][a-zçğıiöşüâîûàáãäåæèéêëìíïñòóôõøùúýÿßąćčďęěłńňőřśšťůűźżž]+(?:[ -][A-ZÇĞİÖŞÜÂÎÛÀÁÃÄÅÆÈÉÊËÌÍÏÑÒÓÔÕØÙÚÝĄĆČĎĘĚŁŃŇŐŘŚŠŤŮŰŹŻŽ]?[a-zçğıiöşüâîûàáãäåæèéêëìíïñòóôõøùúýÿßąćčďęěłńňőřśšťůűźżž]+)*$/;

const IL_YAZIMI = new Map(TR_ILLERI.map((il) => [katla(il), il]));

/**
 * Listedeki bir ilin küçük harfli ya da şapkasız yazımı ("ankara", "hakkari")
 * listedeki yazıma çevriliyor: kişi doğru ili yazdı, hata görmesin.
 * @param {string | null | undefined} sehir
 * @returns {string}
 */
export function sehirDuzelt(sehir) {
  const t = (sehir ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  return IL_YAZIMI.get(katla(t)) ?? t;
}

/**
 * Kısıta takılacak şehir için alan altı cümlesi; uygunsa null.
 * @param {string} sehir
 * @returns {string | null}
 */
export function sehirSorunu(sehir) {
  return SEHIR_BICIMI.test(sehirDuzelt(sehir)) ? null : 'Şehrini listeden seç ya da büyük harfle başlatıp yaz (ör. Berlin).';
}

const dolu = (v, en = 2) => typeof v === 'string' && v.trim().length >= en;

/**
 * Eksik alanlar ve kaydedilemeyecek şehir → hata cümlesi. Boş nesne: hepsi tamam.
 * @param {Partial<TemelBilgiler> | null | undefined} b
 * @returns {Partial<Record<keyof TemelBilgiler, string>>}
 */
export function temelBilgiHatalari(b) {
  /** @type {Partial<Record<keyof TemelBilgiler, string>>} */
  const h = {};
  if (!dolu(b?.university, 3)) h.university = 'Okulunu yaz.';
  if (!dolu(b?.department)) h.department = 'Bölümünü yaz.';
  if (!dolu(b?.city)) h.city = 'Şehrini yaz.';
  else {
    const sorun = sehirSorunu(b?.city ?? '');
    if (sorun) h.city = sorun;
  }
  return h;
}

/**
 * Kapı yalnız EKSİĞE bakıyor: biçim sorunu olan eski bir şehir kaydı
 * kapatılamayan pencereyi yeniden açmasın.
 * @param {Partial<TemelBilgiler> | null | undefined} b
 */
export function temelBilgilerEksik(b) {
  return !dolu(b?.university, 3) || !dolu(b?.department) || !dolu(b?.city);
}
