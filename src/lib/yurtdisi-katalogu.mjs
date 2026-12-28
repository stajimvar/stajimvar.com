/**
 * YURTDIŞI KATALOĞU: ÜLKELER AYNI ANDA, SONUÇ TEK SEFERDE (28 Aralık 2026)
 *
 * Yurtdışı görünümü `country=all` kataloğunun bütün sayfalarını sırayla
 * okuyup istemcide süzüyordu. Ölçüldü (canlı): 418 ilan için 18 istek art
 * arda, bunların 289'u Türkiye ilanı; sayı 3'ten 115'e tırmanıyor ve
 * arada boş sonuç ekranı çıkıyordu. Burada yalnız TR dışı ülkeler, aynı
 * RPC ve aynı anlık görüntüyle okunuyor.
 *
 * ÜLKESİZ İLAN: ülke dağılımında yok, bu yolda da okunmuyor. Eski yolla
 * canlıda karşılaştırıldı (28 Aralık 2026): iki yol da aynı 115 ilanı
 * veriyor, ülkesi boş 14 ilanın hiçbiri yurtdışı sınıfına girmiyor.
 *
 * Modül saf: istek işlevi dışarıdan geliyor, tarayıcı nesnesi yok.
 */

export const YURTDISI_ES_ZAMANLI = 6;

/**
 * TR dışındaki ülke kodları, ilanı çok olan önce: birkaç sayfası olan ülke
 * sona kalırsa toplam süreyi tek başına uzatır.
 * @param {ReadonlyArray<{code: string, count: number}> | null | undefined} ulkeler
 * @returns {string[]}
 */
export function yurtdisiUlkeleri(ulkeler) {
  return (ulkeler ?? [])
    .filter((u) => u.code !== 'TR' && u.count > 0)
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
    .map((u) => u.code);
}

/**
 * @param {ReadonlyArray<{code: string, count: number}> | null | undefined} ulkeler
 * @returns {number | null} Dağılım yoksa null: bilinmeyen sayı sıfır değil.
 */
export function yurtdisiToplami(ulkeler) {
  if (!ulkeler || ulkeler.length === 0) return null;
  return ulkeler.filter((u) => u.code !== 'TR').reduce((n, u) => n + (Number(u.count) || 0), 0);
}

/*
  Sunucu mikrosaniye tutuyor, `Date` milisaniye. Aynı milisaniyedeki iki
  kaydın sırası ancak metnin kesir kısmından okunuyor.
*/
const kesir = (metin) => (/\.(\d+)/.exec(String(metin ?? ''))?.[1] ?? '').padEnd(6, '0');

/** Sunucunun sırası: tarih (posted_at ?? created_at) azalan, eşitlikte id azalan. */
function sunucuSirasi(a, b) {
  const fark = (Date.parse(b.postedAt) || 0) - (Date.parse(a.postedAt) || 0);
  if (fark !== 0) return fark;
  const ak = kesir(a.postedAt);
  const bk = kesir(b.postedAt);
  if (ak !== bk) return ak < bk ? 1 : -1;
  return a.id === b.id ? 0 : a.id < b.id ? 1 : -1;
}

/**
 * @template {{id: string, postedAt: string}} T
 * @param {ReadonlyArray<ReadonlyArray<T>>} listeler
 * @returns {T[]}
 */
export function yurtdisiBirlestir(listeler) {
  const tekil = new Map();
  for (const liste of listeler) for (const ilan of liste) if (!tekil.has(ilan.id)) tekil.set(ilan.id, ilan);
  return [...tekil.values()].sort(sunucuSirasi);
}

/**
 * Bir ülkenin (ya da `all`) bütün sayfaları, sırayla. Her sayfa bir kez
 * yeniden deneniyor. Eksik kalırsa HATA: sessizce kısa liste dönmüyor.
 * @template {{id: string, postedAt: string}} T
 * @param {string} ulke
 * @param {string | null} snapshot
 * @param {(ulke: string, imlec: any, snapshot: string | null) => Promise<{listings: T[], total: number, hasMore: boolean, nextCursor: any, snapshot: string}>} sayfaGetir
 * @returns {Promise<T[]>}
 */
export async function ulkeyiOku(ulke, snapshot, sayfaGetir) {
  const iste = async (imlec, an) => {
    try {
      return await sayfaGetir(ulke, imlec, an);
    } catch {
      return await sayfaGetir(ulke, imlec, an);
    }
  };
  let sayfa = await iste(null, snapshot);
  const an = snapshot ?? sayfa.snapshot;
  const ilanlar = [...sayfa.listings];
  while (sayfa.hasMore) {
    if (!sayfa.nextCursor) throw new Error(`${ulke}: devam sayfasının imleci yok`);
    sayfa = await iste(sayfa.nextCursor, an);
    ilanlar.push(...sayfa.listings);
  }
  if (new Set(ilanlar.map((i) => i.id)).size < sayfa.total) throw new Error(`${ulke}: ilanların tamamı okunamadı`);
  return ilanlar;
}

/**
 * Yurtdışı ilanlarının tamamı. En çok `esZamanli` istek aynı anda; ülke
 * içindeki sayfalar sırayla. Bir ülke okunamazsa eski yola (bütün katalog,
 * sırayla) dönülüyor; o da olmazsa hata çağırana gidiyor.
 * @template {{id: string, postedAt: string}} T
 * @param {{ulkeler: string[], snapshot: string | null, sayfaGetir: (ulke: string, imlec: any, snapshot: string | null) => Promise<{listings: T[], total: number, hasMore: boolean, nextCursor: any, snapshot: string}>, esZamanli?: number}} secenek
 * @returns {Promise<T[]>}
 */
export async function yurtdisiKataloguOku({ ulkeler, snapshot, sayfaGetir, esZamanli = YURTDISI_ES_ZAMANLI }) {
  /** @type {T[][]} */
  const sonuc = [];
  const kuyruk = [...ulkeler];
  let dustu = false;
  const isci = async () => {
    while (kuyruk.length > 0 && !dustu) {
      const ulke = /** @type {string} */ (kuyruk.shift());
      try {
        sonuc.push(await ulkeyiOku(ulke, snapshot, sayfaGetir));
      } catch {
        dustu = true;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(esZamanli, ulkeler.length) }, isci));
  /* Eski yol Türkiye ilanlarını da getiriyor; bölge süzgeci görünümde zaten çalışıyor. */
  if (dustu) return yurtdisiBirlestir([await ulkeyiOku('all', null, sayfaGetir)]);
  return yurtdisiBirlestir(sonuc);
}
