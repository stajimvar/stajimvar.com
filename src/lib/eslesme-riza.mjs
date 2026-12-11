/**
 * Eşleşme e-postasının (bölüme uygun ilanlar + yeni burslar) izin metni.
 *
 * Kayıt formundaki isteğe bağlı kutu ile /ayarlar/bildirimler'deki anahtar
 * AYNI metni gösteriyor: öğrenci neye izin verdiyse e-posta onu taşıyor.
 * Metin değişirse sürüm artmalı; sürüm kayıt metadatasına ve
 * eposta_riza_kayitlari'na yazılıyor (KVKK: rızanın ispatı).
 *
 * Sürüm 1'den önce kayıt kutusu "Yeni staj ilanı ve burs duyurularını
 * e-posta ile almak istiyorum" diyordu (iş ilanı yazmıyordu). O metinle
 * verilen izinler sürümsüz duruyor.
 */
export const ESLESME_RIZA_METNI_SURUMU = 1;

export const ESLESME_RIZA_METNI =
  'Bölümüme uygun yeni staj ve iş ilanlarını ve yeni burs duyurularını e-postayla almak istiyorum';
