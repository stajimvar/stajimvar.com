/**
 * REHBER SAYFASI DÖNÜŞÜMLÜ PANO — BANNER LİSTESİ (19 Aralık 2026)
 *
 * Her banner yayındaki GERÇEK bir fırsata gidiyor (slug canlı
 * `opportunities` tablosunda ölçüldü, 19 Aralık 2026). Yazı görselin
 * içinde; üstüne metin bindirilmiyor, `alt` görseldeki yazının karşılığı.
 *
 * `gorselHazir: true` olan banner çizilmiyor: görsel gelmeden boş kutu
 * ya da kırık resim gösterilmesin. Hiçbiri hazır değilse pano hiç yok.
 * `sonTarih` geçmiş banner da düşüyor (son başvurusu geçmiş fırsatı
 * öne çıkarmamak için).
 *
 * Dosyalar public/rehber-bannerlari/<dosya>-{800,1620}.{avif,webp}, 3:1.
 * Kaynak: site sahibinin 19 Aralık 2026'da gönderdiği 2172×724 görseller
 * (kenardan 2 px kırpıldı, küçültüldü).
 */
export const REHBER_BANNERLARI = [
  { id: 'teknofest', dosya: 'teknofest', slug: 'teknofest-yarismalari', alt: 'TEKNOFEST Teknoloji Yarışmaları', gorselHazir: true },
  { id: 'tubitak-2213a', dosya: 'tubitak-2213a', slug: 'tubitak-2213-a-yurt-disi-doktora-bursu', alt: 'TÜBİTAK 2213-A Yurt Dışı Doktora Bursu', sonTarih: '2026-12-31', gorselHazir: true },
  { id: 'esenler', dosya: 'esenler-egitim-destegi', slug: 'esenler-egitim-destegi', alt: 'Esenler Eğitim Desteği', gorselHazir: true },
  { id: 'ibb-yurt', dosya: 'ibb-ogrenci-yurtlari', slug: 'ibb-ogrenci-yurtlari-basvurusu', alt: 'İBB Öğrenci Yurtları', gorselHazir: true },
  { id: 'erasmus', dosya: 'erasmus-ogrenim', slug: 'erasmus-ogrenim-hareketliligi', alt: 'Erasmus+ Öğrenim Hareketliliği', gorselHazir: true },
];

/** Gösterilecek bannerlar: görseli hazır ve son tarihi geçmemiş olanlar. */
export function gosterilecekBannerlar(liste = REHBER_BANNERLARI, simdi = new Date()) {
  const bugun = simdi.toISOString().slice(0, 10);
  return liste.filter((b) => b.gorselHazir && (!b.sonTarih || b.sonTarih >= bugun));
}

/** Otomatik geçiş aralığı (ms). */
export const PANO_ARALIGI = 6000;
