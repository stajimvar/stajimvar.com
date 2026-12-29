/**
 * SOHBET PENCERELERİNİN SAF KURALLARI (28 Aralık 2026)
 *
 * Geniş ekranda sohbet sağ altta küçük bir pencerede açılıyor ve sayfa
 * değişince açık kalıyor. Liste sırası açılış sırası; aynı kişi iki kez
 * açılmıyor. Çalışan durum `mesaj-pencere-deposu.ts`te.
 */
import { kullaniciAdiNormalize } from './sosyal-kullanici-adi.mjs';

/** İki pencere yan yana ancak `xl` ve üstünde; 1024–1279 arasında bir tane. */
export const EN_COK_PENCERE = 2;

/**
 * @typedef {{ ad: string, avatarYolu: string | null, logoAdresi: string | null, sohbetId: string | null }} PencereKisisi
 * @typedef {{ kullaniciAdi: string, kucuk: boolean, odakIste: boolean, kisi: PencereKisisi | null }} Pencere
 */

/**
 * `/mesajlar/<ad>` adresinden kullanıcı adı; liste adresi ve başka her
 * adres için null.
 * @param {string} yol
 * @returns {string | null}
 */
export function sohbetAdi(yol) {
  const eslesme = /^\/mesajlar\/([^/?#]+)\/?(?:[?#].*)?$/.exec(yol);
  if (!eslesme) return null;
  try {
    return kullaniciAdiNormalize(decodeURIComponent(eslesme[1])) || null;
  } catch {
    return null;
  }
}

/**
 * Pencere çizilmeyen sayfalar. /mesajlar'da sohbet zaten sayfada: pencere
 * de çizilseydi aynı sohbet iki kez okundu sayılırdı. Şifre yenileme
 * giriş akışının parçası (giriş ve kayıt ayrı adres değil, pencere).
 * @param {string} yol
 */
export function pencereGizliMi(yol) {
  return /^\/(mesajlar|sifre-yenile)(\/|$)/.test(yol);
}

/**
 * Pencere aç: açıksa büyüt, yeniyse sona ekle; sınır aşılırsa en eski düşer.
 * @param {Pencere[]} liste
 * @param {string} kullaniciAdi
 * @param {number} enCok
 * @returns {Pencere[]}
 */
export function pencereAc(liste, kullaniciAdi, enCok) {
  if (liste.some((p) => p.kullaniciAdi === kullaniciAdi)) {
    return liste.map((p) => (p.kullaniciAdi === kullaniciAdi ? { ...p, kucuk: false, odakIste: true } : p));
  }
  return [...liste, { kullaniciAdi, kucuk: false, odakIste: true, kisi: null }].slice(-Math.max(1, enCok));
}

/**
 * @param {Pencere[]} liste
 * @param {string} kullaniciAdi
 * @param {Partial<Pencere>} yama
 */
export function pencereGuncelle(liste, kullaniciAdi, yama) {
  return liste.map((p) => (p.kullaniciAdi === kullaniciAdi ? { ...p, ...yama } : p));
}

/**
 * @param {Pencere[]} liste
 * @param {string} kullaniciAdi
 */
export function pencereKapat(liste, kullaniciAdi) {
  return liste.filter((p) => p.kullaniciAdi !== kullaniciAdi);
}
