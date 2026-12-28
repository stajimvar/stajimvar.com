/**
 * Profil kartında öğrenciye özgü okul, bölüm ve alan bilgisini yalnız
 * öğrenci hesaplarında gösterir. Resmî hesap bir kurum kimliğidir.
 *
 * @param {boolean | null | undefined} resmiMi
 */
export function ogrenciKimligiGorunurMu(resmiMi) {
  return resmiMi !== true;
}

/**
 * Ekranda yazılacak ad. Resmî hesabın görünen adı boş; orada "@stajimvar"
 * yerine marka yazılıyor. Bayrak sunucudan: ada bakılsaydı taklit edilebilirdi.
 * Öğrencide boş ad `null` kalıyor, çağıran kullanıcı adına düşüyor.
 *
 * @param {string | null | undefined} gorunenAd
 * @param {boolean | null | undefined} resmiMi
 * @returns {string | null}
 */
export function hesapAdi(gorunenAd, resmiMi) {
  return gorunenAd?.trim() ? gorunenAd : resmiMi === true ? 'StajımVar' : (gorunenAd ?? null);
}
