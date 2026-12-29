/**
 * "BAŞKASI GİBİ GÖR": paylaşım listesini bağlantın olmayan birinin göreceği
 * hâle indiren saf karar.
 *
 * Sahibin oturumu kendi satırlarının HEPSİNİ okuyor (RLS yazarı ayrı
 * tutuyor); liste süzülmeden çizilseydi yalnız bağlantılara açık bir
 * paylaşım "dışarıdan görünüyor" sanılırdı. Kural sunucudaki
 * `sosyal_gizli.paylasim_gorunur`ın (20270412010000) aynısı:
 *   · 'profil'           aynı mesleki alandaki üye ve bağlantılar
 *   · 'baglantilarim'    yalnız karşılıklı bağlantı (eski paylaşımlar)
 *   · 'alan-toplulugum'  yalnız aynı mesleki alandaki üye (eski paylaşımlar)
 *   · 'kulup'            profilde hiç yok
 *   · 'resmi'            yalnız resmî hesapta, giriş yapan herkes
 * 'sirket' bakışı sunucudaki `sirkete_acik_paylasim` (20270416010000): izin
 * açıksa ilk üç kitle, kapalıysa hiçbiri. Kulüp ve resmî içerik o kuralda yok.
 * Tanınmayan kitle GÖRÜNMEZ sayılıyor: sunucuya yeni bir kitle eklenirse
 * önizleme fazlasını değil eksiğini gösterir.
 *
 * @template {{ kitle: string, arsivAni?: string | null }} P
 * @param {P[]} paylasimlar
 * @param {'alan' | 'diger' | 'sirket'} bakis
 * @param {{ resmiMi?: boolean, sirketeAcik?: boolean }} [hesap]
 * @returns {P[]}
 */
export function disaridanGorunenler(paylasimlar, bakis, { resmiMi = false, sirketeAcik = false } = {}) {
  return (paylasimlar ?? []).filter((p) => {
    if (p.arsivAni) return false;
    if (bakis === 'sirket') return sirketeAcik && ['profil', 'baglantilarim', 'alan-toplulugum'].includes(p.kitle);
    if (p.kitle === 'profil' || p.kitle === 'alan-toplulugum') return bakis === 'alan';
    if (p.kitle === 'resmi') return resmiMi;
    return false;
  });
}
