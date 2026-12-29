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
 * 'sirket' bakışı sunucudaki `sirkete_acik_paylasim` (20270419010000): yalnız
 * 'profil' kitlesinin FOTOĞRAFLI paylaşımları. Yazı şirkete hiç dönmüyor;
 * bu yüzden satırın metni de burada boşaltılıyor, önizleme de göstermesin.
 * Tanınmayan kitle GÖRÜNMEZ sayılıyor: sunucuya yeni bir kitle eklenirse
 * önizleme fazlasını değil eksiğini gösterir.
 *
 * @template {{ kitle: string, arsivAni?: string | null, gorselSayisi?: number }} P
 * @param {P[]} paylasimlar
 * @param {'alan' | 'diger' | 'sirket'} bakis
 * @param {{ resmiMi?: boolean }} [hesap]
 * @returns {P[]}
 */
export function disaridanGorunenler(paylasimlar, bakis, { resmiMi = false } = {}) {
  if (bakis === 'sirket') {
    return (paylasimlar ?? [])
      .filter((p) => !p.arsivAni && p.kitle === 'profil' && (p.gorselSayisi ?? 0) > 0)
      .map((p) => ({ ...p, aciklama: null, tur: null }));
  }
  return (paylasimlar ?? []).filter((p) => {
    if (p.arsivAni) return false;
    if (p.kitle === 'profil' || p.kitle === 'alan-toplulugum') return bakis === 'alan';
    if (p.kitle === 'resmi') return resmiMi;
    return false;
  });
}
