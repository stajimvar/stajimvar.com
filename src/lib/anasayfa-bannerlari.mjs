/**
 * ANA SAYFA BANNERLARI (17 Aralık 2026, site sahibinin gönderdiği görseller)
 *
 * Site sahibi masaüstü ana sayfada kullanılmak üzere dört banner gönderdi.
 * Yazılar görselin içinde; bu yüzden her banner'ın NE ZAMAN görüneceği
 * görseldeki iddianın doğru olduğu zamana bağlı:
 *
 *   · yaz-staji  "Staj ve Kariyer Fırsatlarını Keşfet!" (23 Aralık 2026; önceki
 *     görsel "2027 Yaz Stajı Başvuruları Başladı!" diyordu). Yeni yazı yıla
 *     bağlı değil ama görünme kuralı değişmedi: yalnız yaz stajı
 *     başvuru döneminde (anasayfa-takvimi: ekim-mart) VE o dönemin yılı
 *     2027 iken.
 *   · burs       "Burs ve Destek Programlarını Keşfet!" — sitede açık burs
 *     kaydı varken. Burs dönemi (eylül-kasım) içinde öne geçer; dışında
 *     boş yer kalırsa doldurur.
 *   · erasmus    "Erasmus+ ile Yurt Dışında Deneyim Kazan!" — adı ya da
 *     açıklaması Erasmus geçen AÇIK bir fırsat varken: son başvurusu
 *     gelecekte ya da henüz girilmemiş (yayındaki liste zaten açık
 *     kayıtlar). Tarihi geçmiş kayıt saymaz. 18 Aralık 2026: canlıda 4 açık
 *     Erasmus kaydı var, tarihleri girilmemiş; site sahibinin istediği
 *     görünümde banner yer alıyor (görseldeki cümle zamana bağlı değil).
 *   · yarisma    "Üniversiteler Arası Kariyer Yarışması" — yalnız son
 *     başvuru tarihi bilinen ve geçmemiş bir yarışma kaydı varken.
 *
 * Görseller ~790 px genişlikte; ana sütunda yan yana üçer çiziliyor
 * (18 Aralık 2026, site sahibinin istediği görünüm: ilk ekranda çok şey).
 *
 * Saf modül: React yok (tests/anasayfa-bannerlari.test.mjs).
 */

import { gecerliDonemler, yazStajiYili } from './anasayfa-takvimi.mjs';

/** Sol bannerın gösterildiği başvuru döneminin yılı. */
export const YAZ_STAJI_BANNER_YILI = 2027;

export const ANASAYFA_BANNERLARI = {
  'yaz-staji': {
    id: 'yaz-staji',
    dosya: 'banner-v3-staj-kariyer',
    genislik: 1072,
    yukseklik: 358,
    alt: 'Staj ve Kariyer Fırsatlarını Keşfet! Staj, part-time, tam zamanlı iş ve MT programlarıyla kariyer yolculuğunda bir adım öne geç. Fırsatları İncele',
    href: '/staj-ilanlari/yaz-staji',
  },
  burs: {
    id: 'burs',
    dosya: 'banner-v3-burs',
    genislik: 1072,
    yukseklik: 358,
    alt: 'Burs ve Destek Programlarını Keşfet! Eğitim hayatına katkı sağlayacak burs, hibe ve destek fırsatlarını tek yerde incele. Bursları İncele',
    href: '/firsatlar?kategori=burslar',
  },
  erasmus: {
    id: 'erasmus',
    dosya: 'banner-v3-erasmus',
    genislik: 1072,
    yukseklik: 358,
    alt: 'Erasmus+ ile Yurt Dışında Deneyim Kazan! Staj, eğitim ve gönüllülük programlarıyla uluslararası deneyim edin, dünyanı genişlet. Detayları Gör',
    href: '/firsatlar?kategori=programlar',
  },
  yarisma: {
    id: 'yarisma',
    dosya: 'banner-v2-yarisma',
    genislik: 1072,
    yukseklik: 352,
    alt: 'Yarışmalara Katıl, Fark Yarat! Bilgi, yetenek ve fikirlerinle ödüllü yarışmalarda yerini al. Yarışmaları İncele',
    href: '/firsatlar?kategori=yarismalar',
  },
};

const BURS_TURLERI = new Set(['scholarship', 'kyk', 'student_support']);
const YARISMA_TURLERI = new Set(['competition', 'hackathon', 'teknofest']);

/** Son başvuru tarihi bilinen ve `simdi`den sonra olan kayıt mı. */
export function sonTarihiGelecekte(firsat, simdi = new Date()) {
  const t = firsat?.applicationDeadline;
  if (!t) return false;
  const zaman = Date.parse(t.length === 10 ? `${t}T23:59:59+03:00` : t);
  return Number.isFinite(zaman) && zaman > simdi.getTime();
}

export function erasmusFirsatiMi(firsat) {
  const metin = [firsat?.title, firsat?.organizationName, firsat?.shortDescription, firsat?.description]
    .filter(Boolean)
    .join(' ');
  return /erasmus/i.test(metin);
}

/**
 * Bu an gösterilecek bannerlar, sırayla (en çok `enFazla` tane).
 * `firsatlar` null ise (henüz yüklenmedi) veriye bağlı bannerlar çizilmez.
 */
export function anaSayfaBannerlari({ simdi = new Date(), firsatlar = null, enFazla = 3 } = {}) {
  const donemler = new Set(gecerliDonemler(simdi).map((d) => d.id));
  const liste = Array.isArray(firsatlar) ? firsatlar : [];

  const bursVar = liste.some((f) => BURS_TURLERI.has(f.opportunityType));
  const erasmusVar = liste.some((f) => erasmusFirsatiMi(f) && (!f.applicationDeadline || sonTarihiGelecekte(f, simdi)));
  const yarismaVar = liste.some((f) => YARISMA_TURLERI.has(f.opportunityType) && sonTarihiGelecekte(f, simdi));
  const yazStajiZamani =
    donemler.has('yaz-staji-basvurulari') && yazStajiYili(simdi) === YAZ_STAJI_BANNER_YILI;
  const bursDonemi = donemler.has('burs-donemi');

  const sira = [];
  if (bursDonemi && bursVar) sira.push('burs');
  if (yazStajiZamani) sira.push('yaz-staji');
  if (erasmusVar) sira.push('erasmus');
  if (yarismaVar) sira.push('yarisma');
  if (!bursDonemi && bursVar) sira.push('burs');

  return sira.slice(0, enFazla).map((id) => ANASAYFA_BANNERLARI[id]);
}
