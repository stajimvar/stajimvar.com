/**
 * Adayları kurala KÜÇÜK PARALEL GRUPLARLA sorar; yeterli kişi bulununca durur.
 *
 * Adaylar tek tek sırayla soruluyordu: 14 aday 14 ardışık istek demekti ve
 * öneri ekrana saniyeler sonra geliyordu (ölçüldü, 22 Aralık 2026). Sıra ve
 * sınır aynı: sonuç, tek tek sorulsaydı çıkacak listenin aynısı.
 *
 * Kural sorulamazsa (hata) o kişi alınmıyor; kapalı bir kapı gösterilmiyor.
 *
 * @template T
 * @param {T[]} adaylar
 * @param {(aday: T) => Promise<boolean>} uygunMu
 * @param {number} adet
 * @param {number} [grup]
 * @returns {Promise<T[]>}
 */
export async function gruplaSec(adaylar, uygunMu, adet, grup = 5) {
  const secilen = [];
  for (let i = 0; i < adaylar.length && secilen.length < adet; i += grup) {
    const dilim = adaylar.slice(i, i + grup);
    const sonuclar = await Promise.all(dilim.map((a) => uygunMu(a).catch(() => false)));
    dilim.forEach((a, sira) => {
      if (sonuclar[sira] && secilen.length < adet) secilen.push(a);
    });
  }
  return secilen;
}
