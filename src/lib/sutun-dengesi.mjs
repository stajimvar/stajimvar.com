/**
 * PROFİLDE SOL VE SAĞ SÜTUN EŞİT BİTSİN (29 Aralık 2026, kullanıcı isteği).
 *
 * Kartların boyu veriye bağlı (kulüp sayısı, iki satıra kırılan ilan adı), o
 * yüzden sabit satır sayısı denk düşmüyor. Sol sütunun iki listesinden kaçar
 * satır yazılacağı ölçülen boylardan seçiliyor; veri zaten okunmuş, yalnız
 * gösterilen satır sayısı değişiyor.
 */

export const ILAN_ARALIGI = /** @type {const} */ ([1, 5]);
export const KISI_ARALIGI = /** @type {const} */ ([1, 6]);
/** İkisi de açılışta üç satır; eşit sonuçta buna yakın olan seçiliyor. */
export const ILK_ADET = 3;
/** Bundan küçük kazanç için satır oynatılmıyor. */
const ESIK = 12;

/**
 * @typedef {{ adet: number, toplam: number, satir: number }} Liste
 * `adet` şu an yazılan, `toplam` eldeki, `satir` bir satırın ortalama boyu.
 */

/**
 * @param {number} fark sağ sütunun boyu − sol sütunun boyu
 * @param {Liste} ilan
 * @param {Liste} kisi
 * @param {Map<string, number>} [olculen] denenmiş sayıların GERÇEK farkı: tahmin
 *   tutmadıysa aynı iki seçenek arasında gidip gelinmiyor.
 * @returns {{ ilan: number, kisi: number }}
 */
export function sutunDengesi(fark, ilan, kisi, olculen = new Map()) {
  const secenekler = (/** @type {Liste} */ l, /** @type {readonly [number, number]} */ [az, cok]) => {
    const alt = Math.min(az, l.toplam);
    const ust = Math.min(cok, l.toplam);
    return Array.from({ length: ust - alt + 1 }, (_, i) => alt + i);
  };
  let secim = { ilan: ilan.adet, kisi: kisi.adet };
  let enIyi = Math.abs(fark) - ESIK;
  for (const i of secenekler(ilan, ILAN_ARALIGI)) {
    for (const k of secenekler(kisi, KISI_ARALIGI)) {
      if (i === ilan.adet && k === kisi.adet) continue;
      const kalan = olculen.get(`${i}-${k}`) ?? fark - (i - ilan.adet) * ilan.satir - (k - kisi.adet) * kisi.satir;
      const bedel = Math.abs(kalan) + 4 * (Math.abs(i - ILK_ADET) + Math.abs(k - ILK_ADET));
      if (bedel < enIyi) {
        enIyi = bedel;
        secim = { ilan: i, kisi: k };
      }
    }
  }
  return secim;
}
