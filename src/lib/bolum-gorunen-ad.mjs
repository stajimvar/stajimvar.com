/**
 * BÖLÜMÜN EKRANDAKİ ADI — yalnız çizimde, veri değişmiyor.
 *
 * Bölüm kataloğundaki iki eski kayıt "A / B" biçiminde; YÖK'teki ad ve
 * öğrencinin kendi yazdığı "A". Aynı kişi kendi profilinde "Giyim Üretim
 * Teknolojisi", başkasınınkinde "Giyim Üretim Teknolojisi / Tekstil"
 * okunuyordu.
 *
 * AÇIK LİSTE, "eğik çizgiden sonrasını at" kuralı değil: "Mekatronik /
 * Elektronik Teknolojisi" iki ayrı bölümün ortak kaydı ve kısaltmak
 * öğrencinin yarısına yanlış bölüm yazardı; kullanıcının serbest metni de
 * ("Makine / Endüstri") olduğu gibi kalıyor. İki satır, takma ad göçündeki
 * (20260926080000) eşlemenin aynısı.
 */
const KISA_ADLAR = new Map([
  ['Giyim Üretim Teknolojisi / Tekstil', 'Giyim Üretim Teknolojisi'],
  ['İktisat / Ekonomi', 'İktisat'],
]);

/**
 * @template {string | null | undefined} T
 * @param {T} ad
 * @returns {T}
 */
export function bolumGorunenAdi(ad) {
  return /** @type {T} */ (KISA_ADLAR.get(ad ?? '') ?? ad);
}
