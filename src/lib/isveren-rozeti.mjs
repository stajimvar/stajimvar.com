/*
  İŞVEREN ROZETİ (27 Aralık 2026)

  Doğrulanmış şirket, kariyer sayfasına "StajımVar'da doğrulanmış işveren"
  rozetini koyabiliyor. Kod tek satır: rozet görseli ve şirketin
  /sirket/<slug> sayfasına giden bağlantı.

  GÖRSEL SUNUCUDA, HER İSTEKTE GERÇEK DURUMDAN
  ---------------------------------------------
  /rozet/<slug>.svg (functions/rozet/[ad].ts) `companies.verified`
  sütununu anonim anahtarla okuyor. Doğrulanmamış ya da olmayan şirkette
  404: kodu kopyalayan doğrulanmamış bir şirketin sayfasında rozet
  görünmüyor; doğrulaması kalkan şirketin rozeti önbellek süresi dolunca
  kendiliğinden düşüyor. Rozette sayı ya da puan yok, yalnız gerçek olan
  tek bilgi: doğrulanmış.

  Bu dosya saf: SVG metni, gömme kodu ve adres ayrıştırma. Hem arayüz
  (kod üretici) hem kenar işlevi buradan okuyor.
*/

export const ROZET_TABANI = 'https://stajimvar.com';
export const ROZET_GENISLIK = 216;
export const ROZET_YUKSEKLIK = 56;

/** Şirket slug'ı: küçük harf, rakam, tek tire. Veritabanındakilerin biçimi. */
const SLUG_DESENI = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** `/rozet/<parca>` → slug ya da null. Yalnız `<slug>.svg` kabul ediliyor. */
export function rozetSlugu(parca) {
  if (typeof parca !== 'string') return null;
  const m = /^(.+)\.svg$/.exec(parca);
  if (!m) return null;
  const slug = m[1];
  if (slug.length > 120 || !SLUG_DESENI.test(slug)) return null;
  return slug;
}

export function rozetGorselAdresi(slug) {
  return `${ROZET_TABANI}/rozet/${slug}.svg`;
}

export function sirketSayfaAdresi(slug) {
  return `${ROZET_TABANI}/sirket/${slug}`;
}

/** XML/HTML öznitelik ve metin kaçışı. */
export function kacis(metin) {
  return String(metin ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Rozet görseli. Yazı tipi sistem yazı tipi: <img> içindeki SVG dış yazı
 * tipi yükleyemiyor. Şirket adı görünen metinde yok (uzun adlar taşardı);
 * <title>'da var, ekran okuyucu ve fare üstü ipucu için.
 */
export function rozetSvg(sirketAdi) {
  const baslik = kacis(`${sirketAdi}: StajımVar'da doğrulanmış işveren`);
  const yazi = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ROZET_GENISLIK}" height="${ROZET_YUKSEKLIK}" viewBox="0 0 ${ROZET_GENISLIK} ${ROZET_YUKSEKLIK}" role="img" aria-label="${baslik}">
<title>${baslik}</title>
<rect x="0.5" y="0.5" width="${ROZET_GENISLIK - 1}" height="${ROZET_YUKSEKLIK - 1}" rx="12" fill="#FFFFFF" stroke="#CBD5E1"/>
<circle cx="28" cy="28" r="16" fill="#2563EB"/>
<path d="M20.5 28.5l5 5 10-10.5" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<text x="54" y="24" font-family="${yazi}" font-size="11" font-weight="600" fill="#475569">StajımVar'da</text>
<text x="54" y="41" font-family="${yazi}" font-size="15" font-weight="800" fill="#0B1B3F">Doğrulanmış işveren</text>
</svg>`;
}

/** Şirketin kariyer sayfasına yapıştıracağı kod. */
export function rozetKodu({ slug, ad }) {
  const alt = kacis(`${ad}: StajımVar'da doğrulanmış işveren`);
  return `<a href="${sirketSayfaAdresi(slug)}" target="_blank" rel="noopener"><img src="${rozetGorselAdresi(slug)}" alt="${alt}" width="${ROZET_GENISLIK}" height="${ROZET_YUKSEKLIK}" loading="lazy"></a>`;
}
