import { konumCoz } from './konum-coz.mjs';

/**
 * İLAN KARAR ŞERİDİ (30 Kasım 2026)
 *
 * Ham ilan metninin üstünde beş alan: son tarih, şehir, çalışma şekli, dil,
 * ücret. YALNIZ İLANDA AÇIK YAZAN: olmayan alan "kaynakta yok". Özet cümle
 * yok, şirket tanıtımı ve E-Verify gibi kaynak metni parçaları yok.
 *
 * Varsayılanla dolan alanlar bilgi sayılmıyor:
 *   - `work_type` sütununun varsayılanı 'On-site'; otomasyon çoğu ilanda
 *     onu kaynaktan okumuyor. "İş yerinde" yalnız şirketin kendi formunda
 *     seçtiği ilanda; uzaktan ve hibrit her zaman açık beyan.
 *   - `is_paid` üç değerli: null bilinmiyor (ücretsiz DEĞİL).
 *
 * Ön render / kenar (lib/seo/ilan-sayfasi.mjs) ve React (ListingPage.tsx)
 * aynı işlevi çağırıyor. İki yazımı da kabul ediyor (snake_case ve camelCase).
 */

export const KAYNAKTA_YOK = 'kaynakta yok';

const AYLAR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

function tarih(ham) {
  const p = String(ham ?? '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return p ? `${Number(p[3])} ${AYLAR[Number(p[2]) - 1]} ${p[1]}` : null;
}

function dilAdi(kod) {
  const k = String(kod ?? '').trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(k)) return null;
  try {
    const ad = new Intl.DisplayNames(['tr'], { type: 'language' }).of(k);
    return ad ? ad.charAt(0).toLocaleUpperCase('tr') + ad.slice(1) : null;
  } catch {
    return null;
  }
}

function ulkeAdi(kod) {
  try {
    return new Intl.DisplayNames(['tr'], { type: 'region' }).of(kod) || kod;
  } catch {
    return kod;
  }
}

/**
 * Açıkça beyan edilmiş çalışma biçimi (ham şema değeri) ya da null.
 * Kart, ön render kartı ve şerit bunu kullanıyor: varsayılan 'On-site'
 * yalnız şirketin kendi formunda seçildiyse bilgi.
 * @returns {'Remote'|'Hybrid'|'On-site'|null}
 */
export function aciklanmisCalisma(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  const bicim = i.work_type ?? i.workType ?? null;
  if (bicim === 'Remote' || bicim === 'Hybrid') return bicim;
  if (bicim === 'On-site' && i.origin === 'employer_posted') return bicim;
  return null;
}

/**
 * @param {object} ilan ham satır ya da istemci ilanı
 * @returns {Array<{ etiket: string, deger: string, yok: boolean }>}
 */
export function kararSeridi(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  const ulke = String(i.country_code ?? i.countryCode ?? '').trim().toUpperCase();
  const satir = (etiket, deger) => ({ etiket, deger: deger || KAYNAKTA_YOK, yok: !deger });

  /* Şehir: Türkiye'de normalize il (ilçesiyle); yurt dışında ham şehir + ülke. */
  let sehir = null;
  if (/^[A-Z]{2}$/.test(ulke) && ulke !== 'TR') {
    const ham = String(i.city ?? '').trim();
    sehir = ham ? `${ham}, ${ulkeAdi(ulke)}` : ulkeAdi(ulke);
  } else {
    const k = konumCoz({ city: i.city, country_code: ulke || null });
    if (k.il) sehir = k.ilce ? `${k.ilce}, ${k.il}` : k.il;
  }

  const calisma = { Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'İş yerinde' }[aciklanmisCalisma(i)] ?? null;

  const odenir = i.is_paid ?? i.stipend?.isPaid ?? null;
  const tutar = String(i.stipend_text ?? i.stipend?.amountText ?? '').trim();
  const ucret = odenir === true ? tutar || 'Ücretli' : odenir === false ? 'Ücretsiz' : null;

  return [
    satir('Son başvuru', tarih(i.application_deadline ?? i.applicationDeadline)),
    satir('Şehir', sehir),
    satir('Çalışma şekli', calisma),
    satir('Dil', dilAdi(i.original_language ?? i.originalLanguage)),
    satir('Ücret', ucret),
  ];
}
