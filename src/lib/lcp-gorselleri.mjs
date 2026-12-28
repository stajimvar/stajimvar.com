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

/**
 * Kapak dosyası OLMAYAN rehberler: istek hiç atılmıyor (kart ve satır her
 * açılışta 404 alıyordu). Liste elle ama tests/rehber-ilk-gorsel diskle
 * karşılaştırıyor; kapak eklenince ya da kapaksız rehber yazılınca düşüyor.
 */
const KAPAKSIZ_REHBERLER = new Set([
  'bolum-bolum-staj-rehberi',
  'isletmede-mesleki-egitim',
  'sahte-staj-ilanlari',
  'staj-kabul-yazisi',
  'staj-programi-secim-asamalari',
  'staj-sigortasi-emeklilige-sayilir-mi',
  'staj-teklifi-kabul-ve-ret',
  'stajda-is-yeri-iletisimi',
  'stajda-yapay-zeka-kullanimi',
  'stajin-ilk-haftasi',
  'ulusal-staj-programi',
  'yaz-staji-ne-zaman-basvurulur',
]);

/** @param {string} slug */
export const rehberKapagiVarMi = (slug) => !KAPAKSIZ_REHBERLER.has(slug);

/** @param {string} slug @param {'avif'|'webp'} bicim */
export const rehberKapagi = (slug, bicim) =>
  `/rehber-gorselleri/${slug}.${bicim}?v=${REHBER_KAPAK_SURUMU}`;

/**
 * Kart ve satırdaki kapak için 640 piksellik kopya (23 Aralık 2026): fotoğraf
 * telefonda 260-311, masaüstünde 240-277 piksel çiziliyor. 540 denendi: iki
 * kat yoğun ekranda 311'lik kartta gözle görülür yumuşuyordu. Aynı
 * fotoğraf, yalnız küçültülmüş; dosyalar `kucuk/` altında. Yalnız AVIF:
 * AVIF bilmeyen tarayıcı eskisi gibi 720'lik WebP alıyor.
 *
 * @param {string} slug
 */
export const rehberKapagiKucuk = (slug) =>
  `/rehber-gorselleri/kucuk/${slug}.avif?v=${REHBER_KAPAK_SURUMU}`;

/**
 * Izgara kartı (telefonda iki sütun, 4:3 kutu) ve liste satırı.
 * `sizes` kutunun değil ÇİZİLEN FOTOĞRAFIN genişliği: 16:9 fotoğraf 4:3
 * kutuyu doldururken yanlardan taşıyor, 195 piksellik kutuda 260 piksel.
 */
export const REHBER_KART_BOYUTLARI = '(min-width: 640px) 420px, 67vw';
export const REHBER_SATIR_BOYUTLARI = '311px';

/**
 * Rehber yazısının kapağı — React'teki girişle aynı kutu (GuidePages `RehberGirisi`).
 *
 * `<style>`: kapağın altındaki uzun paragraf, HTML'in kalanı inerken yarım
 * boyanabiliyordu; React bekleme kopyasını çizince tam hâli "yeni en büyük
 * öğe" sayılıp LCP'yi 2,5 saniyeye atıyordu (/rehber/kyk-burs-ve-kredi).
 * Paragraf, arkasından bir öğe gelince (yani tamamı okununca) görünüyor.
 * `:last-child` işe yaramadı: tarayıcı onu ayrıştırma bitmeden saymıyor.
 */
export const rehberKapakGovdeHtml = (slug) =>
  '<style>.sv-metin figure + p:not(:has(+ *)) { display: none }</style>' +
  '<figure class="relative m-0 mb-4 overflow-hidden rounded-2xl bg-gray-100"><picture>' +
  `<source srcset="${rehberKapagi(slug, 'avif')}" type="image/avif" />` +
  `<img src="${rehberKapagi(slug, 'webp')}" alt="" aria-hidden="true" width="720" height="405" ` +
  'loading="eager" fetchpriority="high" decoding="async" class="aspect-video h-auto w-full object-cover" />' +
  '</picture><figcaption class="absolute bottom-2 right-2 rounded-full bg-white/90 px-2.5 py-0.5 ' +
  'text-xs font-semibold text-gray-700">Temsili görsel</figcaption></figure>';

/**
 * /rehber panosunun bir banner'ı (components/RehberBannerPanosu). Telefon ve
 * geniş ekran AYRI kırpım; `media` ikisini ayırıyor.
 *
 * @param {string} dosya lib/rehber-bannerlari kaydının `dosya` alanı
 */
export function rehberBannerGorseli(dosya) {
  const kok = `/rehber-bannerlari/${dosya}`;
  return {
    genisMedya: '(min-width: 640px)',
    genisAvif: `${kok}-genis-1086.avif 1086w, ${kok}-genis-2172.avif 2172w`,
    genisWebp: `${kok}-genis-1086.webp 1086w, ${kok}-genis-2172.webp 2172w`,
    genisBoyut: '(min-width: 1440px) 1360px, 100vw',
    darAvif: `${kok}-dar-540.avif 540w, ${kok}-dar-1080.avif 1080w`,
    darWebp: `${kok}-dar-540.webp 540w, ${kok}-dar-1080.webp 1080w`,
    darSrc: `${kok}-dar-1080.webp`,
    darBoyut: '100vw',
  };
}

/** İlk banner'ın `onYukle` kayıtları: ekrana uymayan `media` hiç indirilmiyor. */
export function rehberBannerOnYukle(dosya) {
  const g = rehberBannerGorseli(dosya);
  return [
    { srcset: g.darAvif, sizes: g.darBoyut, type: 'image/avif', media: '(max-width: 639.98px)' },
    { srcset: g.genisAvif, sizes: g.genisBoyut, type: 'image/avif', media: g.genisMedya },
  ];
}

/** Panonun ilk banner'ı, ön render gövdesi için. @param {{ dosya: string, slug: string, alt: string }} b */
export function rehberBannerHtml(b) {
  const g = rehberBannerGorseli(b.dosya);
  return (
    `<a href="/firsatlar/${b.slug}" class="relative block aspect-[3/1] w-full overflow-hidden rounded-2xl bg-blue-50 shadow-sm sm:aspect-[9/2]"><picture>` +
    `<source media="${g.genisMedya}" type="image/avif" srcset="${g.genisAvif}" sizes="${g.genisBoyut}" />` +
    `<source media="${g.genisMedya}" type="image/webp" srcset="${g.genisWebp}" sizes="${g.genisBoyut}" />` +
    `<source type="image/avif" srcset="${g.darAvif}" sizes="${g.darBoyut}" />` +
    `<img src="${g.darSrc}" srcset="${g.darWebp}" sizes="${g.darBoyut}" alt="${b.alt}" width="1080" height="360" ` +
    'loading="eager" fetchpriority="high" decoding="async" class="h-full w-full object-cover" /></picture></a>'
  );
}
