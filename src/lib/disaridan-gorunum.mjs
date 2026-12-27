/**
 * "BAŞKASI GİBİ GÖR": paylaşım listesini bağlantın olmayan birinin göreceği
 * hâle indiren saf karar.
 *
 * Sahibin oturumu kendi satırlarının HEPSİNİ okuyor (RLS yazarı ayrı
 * tutuyor); liste süzülmeden çizilseydi yalnız bağlantılara açık bir
 * paylaşım "dışarıdan görünüyor" sanılırdı. Kural sunucudaki
 * `sosyal_gizli.paylasim_gorunur`ın (20270317010000) aynısı:
 *   · 'baglantilarim'    yalnız karşılıklı bağlantı
 *   · 'alan-toplulugum'  yalnız aynı mesleki alandaki üye
 *   · 'resmi'            yalnız resmî hesapta, giriş yapan herkes
 * Tanınmayan kitle GÖRÜNMEZ sayılıyor: sunucuya yeni bir kitle eklenirse
 * önizleme fazlasını değil eksiğini gösterir.
 *
 * @template {{ kitle: string, arsivAni?: string | null }} P
 * @param {P[]} paylasimlar
 * @param {'alan' | 'diger'} bakis
 * @param {{ resmiMi?: boolean }} [hesap]
 * @returns {P[]}
 */
export function disaridanGorunenler(paylasimlar, bakis, { resmiMi = false } = {}) {
  return (paylasimlar ?? []).filter((p) => {
    if (p.arsivAni) return false;
    if (p.kitle === 'alan-toplulugum') return bakis === 'alan';
    if (p.kitle === 'resmi') return resmiMi;
    return false;
  });
}
