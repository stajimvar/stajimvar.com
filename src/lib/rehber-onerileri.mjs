/**
 * "BUNLAR DA İŞİNE YARAR" (29 Aralık 2026, kullanıcı onaylı görsel)
 *
 * Bilgisayarda kısa listenin altı sol sütunun yanında boş kalıyordu. Boşluğu
 * ekrandaki konuya YAKIN gerçek rehberler dolduruyor; kaç tanesinin
 * çizileceğine ekran karar veriyor (RehberMerkezi), burası yalnız sırayı.
 *
 * Yakınlık elle yazıldı: yazılarda birbirine bağlayan bir alan yok.
 */
export const EN_FAZLA_ONERI = 6;
/* Tek satırlık arama sonucunda altı kart yetmiyor; kartlar iki katına uzuyordu (ölçüldü, 235 piksel). */
export const ARAMADA_EN_FAZLA_ONERI = 10;

/** @type {Record<string, string[]>} */
const YAKIN_KONULAR = {
  staj: ['cv', 'kariyer'],
  cv: ['kariyer', 'staj'],
  kariyer: ['cv', 'universite'],
  burs: ['yurt', 'universite'],
  yurt: ['burs', 'universite'],
  universite: ['burs', 'yurt'],
  yurtdisi: ['universite', 'burs'],
};

/* Şirketin de sorduğu sigorta, ücret ve belge; öğrenci konularının geri kalanı ona uzak. */
const ISVERENE_YAKIN = [
  'staj-sigortasi-kim-yapar',
  'staj-ucreti-nasil-hesaplanir',
  'staj-kabul-yazisi',
  'zorunlu-staj-rehberi',
  'stajyerin-gorev-ve-sorumluluklari',
  'isletmede-mesleki-egitim',
];

/**
 * @template {{ slug: string, konu: string, kategori: string }} R
 * @param {R[]} rehberler bütün rehberler
 * @param {{ konu: string, asama?: string | null, ekrandakiler: { slug: string }[], enFazla?: number }} durum
 *   Aramada `konu` ilk sonucun konusu; sonuç yoksa 'staj'.
 * @returns {R[]}
 */
export function onerilenRehberler(rehberler, { konu, asama = null, ekrandakiler, enFazla = EN_FAZLA_ONERI }) {
  const var_ = new Set(ekrandakiler.map((r) => r.slug));
  const ogrenci = rehberler.filter((r) => r.kategori === 'ogrenci' && !var_.has(r.slug));
  if (konu === 'isveren') {
    return ISVERENE_YAKIN.flatMap((slug) => ogrenci.filter((r) => r.slug === slug));
  }
  /* Stajı biten öğrencinin sıradaki işi başvuru değil, ilk iş. */
  const yakin = asama === 'bitti' ? ['kariyer', 'cv'] : (YAKIN_KONULAR[konu] ?? YAKIN_KONULAR.staj);
  /* Konunun kendisi başta: arama sonucunda o konunun kalan yazıları en yakını. Konu ekranında zaten hepsi listede. */
  const sira = asama ? yakin : [konu, ...yakin];
  return sira.flatMap((k) => ogrenci.filter((r) => r.konu === k)).slice(0, enFazla);
}
