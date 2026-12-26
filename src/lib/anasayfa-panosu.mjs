/**
 * ANA SAYFA DÖNÜŞÜMLÜ PANO (19 Aralık 2026, kullanıcı isteği)
 *
 * Masaüstü vitrinin yerini alan banner sırası; koyu ve açık temalı
 * bannerlar sırayla dönüyor. Görseller site sahibinin 19 Aralık 2026'da
 * gönderdiği 2000×667 (3:1) dosyalar; yazı görselin içinde.
 *
 * "Bizi sosyal medyada takip et" bannerı bilerek YOK: görseldeki telefon
 * ekranında gerçek olmayan sayılar var (1.256 gönderi, 24,8B takipçi).
 * Düzeltilmiş görsel gelince eklenir.
 *
 * Dosyalar: public/anasayfa-gorselleri/pano-<dosya>-{1000,2000}.{avif,webp}
 */
export const ANASAYFA_PANOSU = [
  { id: 'staj-ilanlari', tema: 'koyu', href: '/staj-ilanlari', alt: 'Senin için seçilen güncel staj fırsatları. Staj İlanlarını Gör' },
  { id: 'kulupler', tema: 'acik', href: '/topluluklar', alt: 'Sektörüne uygun toplulukta yerini al! Kulüpleri Keşfet' },
  { id: 'rehber', tema: 'koyu', href: '/rehber', alt: 'Kariyer yolculuğunda sana rehberlik eder. Rehber İçeriklerini İncele' },
  { id: 'firsatlar', tema: 'acik', href: '/firsatlar', alt: 'Sana uygun fırsatları keşfet! Fırsatları Keşfet' },
  { id: 'topluluk', tema: 'koyu', href: '/agim', alt: 'Henüz öğrenci iken sektörle tanış, ağını genişlet. Topluluğu Keşfet' },
];

/** Koyu ve açık sırayla dönüyor mu (art arda aynı tema yok). */
export function temalarDonusumlu(liste = ANASAYFA_PANOSU) {
  return liste.every((b, i) => i === 0 || b.tema !== liste[i - 1].tema);
}

export const ANASAYFA_PANO_ARALIGI = 6000;
