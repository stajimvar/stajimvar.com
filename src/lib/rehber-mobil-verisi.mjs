/**
 * REHBER VERİSİ — MOBİL UYGULAMA İÇİN (11 Aralık 2026, mobil A3)
 *
 * Rehberler veritabanında değil, src/data altında TSX olarak duruyor. Ön
 * render (scripts/onrender.mjs · rehberleriCiz) her rehberi zaten statik
 * HTML'e çiziyor; o çıktı burada mobil uygulamanın okuyacağı tek bir JSON'a
 * dönüştürülüyor (`/mobil/rehber-veri.json`). Web sayfaları bu dosyadan
 * ETKİLENMİYOR: aynı çizim, ek bir dosya olarak yazılıyor.
 *
 * İşveren rehberleri (kategori 'isveren', 5 yazı) JSON'da KALIYOR; içerik
 * silinmiyor. Öğrenci uygulaması `ogrenciRehberleri` ile onları gizliyor
 * (kullanıcı kararı, 11 Aralık 2026).
 *
 * Bu dosya saf: Node'a ve tarayıcıya bağlı değil; mobil de içe aktarıyor.
 */

/** JSON'a giren alanlar; başka alan sızmıyor. */
const ALANLAR = ['baslik', 'ozet', 'aciklama', 'kategori', 'konu', 'guncelleme', 'hizliCevap', 'sss', 'kaynaklar', 'dayanak', 'sonrakiAdim'];

/**
 * Ön render çıktısından ({ [slug]: { ...alanlar, govde } }) mobil kayıtları.
 * Güncelleme tarihi yoksa null: sabit tarih uydurulmuyor.
 *
 * @param {Record<string, Record<string, unknown>>} cizilen
 */
export function rehberKayitlari(cizilen) {
  return Object.entries(cizilen).map(([slug, r]) => {
    /** @type {Record<string, unknown>} */
    const kayit = { slug };
    for (const alan of ALANLAR) kayit[alan] = r[alan] ?? null;
    kayit.sss = Array.isArray(r.sss) ? r.sss : [];
    kayit.kaynaklar = Array.isArray(r.kaynaklar) ? r.kaynaklar : [];
    kayit.html = typeof r.govde === 'string' ? r.govde : '';
    return kayit;
  });
}

/**
 * Öğrenci uygulamasında listelenen rehberler: işveren rehberleri gizli.
 * @template {{ kategori?: unknown }} T
 * @param {T[]} kayitlar
 * @returns {T[]}
 */
export function ogrenciRehberleri(kayitlar) {
  return kayitlar.filter((r) => r.kategori !== 'isveren');
}
