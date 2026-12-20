/**
 * LCP GÖRSELLERİ — UYGULAMA İLE ÖN RENDER'IN ORTAK ADRESLERİ (20 Aralık 2026)
 *
 * Ana sayfa fotoğrafı ve rehber kapağı mobilde sayfanın en büyük öğesi.
 * Ön render bu görselleri `<link rel="preload">` ile HTML'in başında
 * istiyor (lib/seo/sayfa-html `onYukle`); React aynı adresleri <picture>
 * içinde çiziyor. İki taraf adresi, srcset'i ve sizes'ı BURADAN alıyor:
 * biri değişip öteki değişmezse tarayıcı önceden indirdiği dosyayı
 * kullanmaz, aynı fotoğrafı iki kez indirir.
 */

/** Ana sayfa kartındaki öğrenci fotoğrafı (MatchedInternshipsView). */
export const ANASAYFA_FOTOGRAFI = {
  avifSrcset: '/anasayfa-gorselleri/ogrenciler-340.avif 340w, /anasayfa-gorselleri/ogrenciler-664.avif 664w',
  webpSrcset: '/anasayfa-gorselleri/ogrenciler-340.webp 340w, /anasayfa-gorselleri/ogrenciler-664.webp 664w',
  webpSrc: '/anasayfa-gorselleri/ogrenciler-340.webp',
  sizes: '(min-width: 640px) 300px, 55vw',
};

/** Rehber kapaklarının önbellek sürümü (RehberKartlari). */
export const REHBER_KAPAK_SURUMU = 'rehber-fotograf-20260907-tam';

/** @param {string} slug @param {'avif'|'webp'} bicim */
export const rehberKapagi = (slug, bicim) =>
  `/rehber-gorselleri/${slug}.${bicim}?v=${REHBER_KAPAK_SURUMU}`;
