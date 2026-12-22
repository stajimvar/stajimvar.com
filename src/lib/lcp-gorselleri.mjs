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

/**
 * Ana sayfa panosu (components/anasayfa/AnaSayfaPanosu, 21 Aralık 2026'dan
 * beri telefonda da en üstte). İlk banner ana sayfanın LCP öğesi; ölçüldü
 * (PageSpeed, telefon, 21 Aralık 01:30 UTC): 760 ms kaynak yükleme gecikmesi.
 */
export const PANO_BOYUTLARI = '(min-width: 1440px) 1000px, 70vw';

/** @param {string} id pano kaydının kimliği (lib/anasayfa-panosu) */
export function panoGorseli(id) {
  const kok = `/anasayfa-gorselleri/pano-${id}`;
  return {
    avifSrcset: `${kok}-1000.avif 1000w, ${kok}-2000.avif 2000w`,
    webpSrcset: `${kok}-1000.webp 1000w, ${kok}-2000.webp 2000w`,
    webpSrc: `${kok}-2000.webp`,
  };
}

/**
 * Panonun ilk banneri, ön render gövdesi için (ölçüleri index.html `.sv-pano`).
 * Kaynak listesi React'teki <picture> ile aynı: tarayıcı aynı dosyayı seçiyor,
 * uygulama panoyu devraldığında görsel bellekten geliyor.
 *
 * @param {{ id: string, href: string, alt: string }} banner
 */
export function panoIlkGorselHtml(banner) {
  const g = panoGorseli(banner.id);
  return (
    `<div class="sv-pano"><a href="${banner.href}"><picture>` +
    `<source type="image/avif" srcset="${g.avifSrcset}" sizes="${PANO_BOYUTLARI}" />` +
    `<img src="${g.webpSrc}" srcset="${g.webpSrcset}" sizes="${PANO_BOYUTLARI}" alt="${banner.alt}" ` +
    'width="2000" height="667" loading="eager" fetchpriority="high" decoding="async" />' +
    '</picture></a></div>'
  );
}

/** Rehber kapaklarının önbellek sürümü (RehberKartlari). */
export const REHBER_KAPAK_SURUMU = 'rehber-fotograf-20260907-tam';

/** @param {string} slug @param {'avif'|'webp'} bicim */
export const rehberKapagi = (slug, bicim) =>
  `/rehber-gorselleri/${slug}.${bicim}?v=${REHBER_KAPAK_SURUMU}`;
