import { UYE_GIRISI_ACIK } from './acik-site.mjs';

/**
 * ANA SAYFA DÖNÜŞÜMLÜ PANO (19 Aralık 2026, kullanıcı isteği)
 *
 * Masaüstü vitrinin yerini alan banner sırası; koyu ve açık temalı
 * bannerlar sırayla dönüyor. Görseller site sahibinin 19 Aralık 2026'da
 * gönderdiği 2000×667 (3:1) dosyalar; yazı görselin içinde.
 *
 * TELEFONDA (28 Aralık 2026, kullanıcı onaylı görsel) yazı HTML: basılı yazı
 * o genişlikte okunmayacak kadar küçülüyordu. `telBaslik` ve `telDugme` o
 * afişin yazısı, fotoğrafı pano-tel-<id>-516.{avif,webp}.
 *
 * "Bizi sosyal medyada takip et" bannerı bilerek YOK: görseldeki telefon
 * ekranında gerçek olmayan sayılar var (1.256 gönderi, 24,8B takipçi).
 * Düzeltilmiş görsel gelince eklenir.
 *
 * Dosyalar: public/anasayfa-gorselleri/pano-<dosya>-{1000,2000}.{avif,webp}
 */
const TUM_PANO = [
  { id: 'staj-ilanlari', tema: 'koyu', href: '/staj-ilanlari', telBaslik: 'Senin için seçilen staj ilanları', telDugme: 'İlanları gör', alt: 'Senin için seçilen güncel staj fırsatları. Staj İlanlarını Gör' },
  { id: 'kulupler', tema: 'acik', href: '/topluluklar', telBaslik: 'Alanına uygun kulüpte yerini al', telDugme: 'Kulüpleri gör', alt: 'Sektörüne uygun toplulukta yerini al! Kulüpleri Keşfet' },
  { id: 'rehber', tema: 'koyu', href: '/rehber', telBaslik: 'Kariyer yolunda sana rehberlik eder', telDugme: 'Rehberleri gör', alt: 'Kariyer yolculuğunda sana rehberlik eder. Rehber İçeriklerini İncele' },
  { id: 'firsatlar', tema: 'acik', href: '/firsatlar', telBaslik: 'Sana uygun fırsatları keşfet', telDugme: 'Fırsatları gör', alt: 'Sana uygun fırsatları keşfet! Fırsatları Keşfet' },
  { id: 'topluluk', tema: 'koyu', href: '/agim', telBaslik: 'Sektörle tanış, ağını genişlet', telDugme: 'Topluluğa git', alt: 'Henüz öğrenci iken sektörle tanış, ağını genişlet. Topluluğu Keşfet' },
];

/* Kulüp ve topluluk üyelik istiyor: üye girişi kapalıyken iki afiş yok; kalanlar koyu/açık sırasında. */
export const ANASAYFA_PANOSU = UYE_GIRISI_ACIK
  ? TUM_PANO
  : ['staj-ilanlari', 'firsatlar', 'rehber'].flatMap((id) => TUM_PANO.filter((b) => b.id === id));

/** Koyu ve açık sırayla dönüyor mu (art arda aynı tema yok). */
export function temalarDonusumlu(liste = ANASAYFA_PANOSU) {
  return liste.every((b, i) => i === 0 || b.tema !== liste[i - 1].tema);
}

export const ANASAYFA_PANO_ARALIGI = 6000;
