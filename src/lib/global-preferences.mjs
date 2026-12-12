import { ISO_BOLGE_KODLARI, ISO_DIL_KODLARI } from './iso-kodlari.mjs';

/*
  INTL.DISPLAYNAMES İLK KULLANIMDA KURULUYOR (mobil B3a, 12 Aralık 2026)

  Önce modül yüklenirken kuruluyordu. Hermes'te (React Native) bu API
  yok; bu dosyayı içe aktaran her modül (kayitli-arama, queries/mappers,
  basvuru-gonder) mobil uygulamayı açılışta çökertiyordu ("undefined
  cannot be used as a constructor", Pixel_8). Artık ilk doğrulamada
  kuruluyor; API yoksa ya da kurulamıyorsa aynı sonucu veren sabit ISO
  listesine (iso-kodlari.mjs) düşülüyor. Tarayıcı ve Node'da davranış
  aynı: DisplayNames varsa o kullanılıyor. İki yolun eşitliği
  tests/global-preferences.test.mjs'te 676 kodun tamamında denetleniyor.
*/
let bolgeAdlari;
let dilAdlari;

function adlandirici(tur) {
  const Kurucu = globalThis.Intl?.DisplayNames;
  if (typeof Kurucu !== 'function') return null;
  try {
    return new Kurucu(['en'], { type: tur });
  } catch {
    return null;
  }
}

function bolgeKoduVarMi(code) {
  if (bolgeAdlari === undefined) bolgeAdlari = adlandirici('region');
  if (!bolgeAdlari) return ISO_BOLGE_KODLARI.has(code);
  const name = bolgeAdlari.of(code);
  return Boolean(name) && name !== code && name !== 'Unknown Region';
}

function dilKoduVarMi(code) {
  if (dilAdlari === undefined) dilAdlari = adlandirici('language');
  if (!dilAdlari) return ISO_DIL_KODLARI.has(code);
  const name = dilAdlari.of(code);
  return Boolean(name) && name !== code;
}

const NON_COUNTRY_REGIONS = new Set(['EU', 'EZ', 'UN']);

export function normalizeCountryCode(value, { allowSpecial = false } = {}) {
  const raw = String(value ?? '').trim();
  const special = raw.toLocaleLowerCase('en-US');
  if (allowSpecial && (special === 'all' || special === 'remote')) return special;
  const code = raw.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || NON_COUNTRY_REGIONS.has(code)) return null;
  return bolgeKoduVarMi(code) ? code : null;
}

export function normalizeLanguageCode(value) {
  const raw = String(value ?? '').trim().replace('_', '-');
  const code = raw.split('-')[0].toLocaleLowerCase('en-US');
  if (!/^[a-z]{2}$/.test(code)) return null;
  return dilKoduVarMi(code) ? code : null;
}

export function countryFromLocale(locale) {
  const match = String(locale ?? '').trim().replace('_', '-').match(/^[a-z]{2,3}-([a-z]{2})\b/i);
  return match ? normalizeCountryCode(match[1]) : null;
}

export function resolveListingCountry({
  urlCountry,
  browserCountry,
  accountCountries = [],
  locale,
  cloudflareCountry,
}) {
  /*
    İLK ZİYARET TÜRKİYE (17 Eylül 2026)

    Öncelik: adresteki açık seçim → bu tarayıcıda daha önce yapılmış açık
    seçim → hesabın tercih ettiği ülke → Türkiye. Tarayıcı dili ve
    Cloudflare ülkesi artık varsayılanı belirlemiyor: "Yurtdışında staj"
    kullanıcının seçtiği bir kapı, konumdan tahmin edilen bir varsayılan
    değil. Parametreler imzada kalıyor (çağıranlar değişmesin).
  */
  void locale;
  void cloudflareCountry;
  return normalizeCountryCode(urlCountry, { allowSpecial: true })
    ?? normalizeCountryCode(browserCountry, { allowSpecial: true })
    ?? accountCountries.map((value) => normalizeCountryCode(value)).find(Boolean)
    ?? 'TR';
}

export function readCountryQuery(search) {
  return normalizeCountryCode(new URLSearchParams(search).get('country'), { allowSpecial: true });
}

export function writeCountryQuery(pathname, search, country) {
  const normalized = normalizeCountryCode(country, { allowSpecial: true });
  const params = new URLSearchParams(search);
  if (normalized) params.set('country', normalized);
  else params.delete('country');
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}`;
}
