/**
 * KAYIT VE ŞİFRE SÖZLEŞMESİ — WEB VE MOBİL ORTAK (B4-0, 12 Aralık 2026)
 *
 * auth.ts web istemcisine bağlı olduğu için mobil uygulama onu içe
 * aktaramıyor. Kayıt sırasında gönderilen meta veri (KVKK damgası dahil),
 * KVKK onay sürümü ve şifre kuralı burada; auth.ts aynı adlarla yeniden
 * dışa aktarıyor, web davranışı değişmedi. Tarayıcı API'si kullanılmaz.
 */
import { ESLESME_RIZA_METNI_SURUMU } from './eslesme-riza.mjs';

/** KVKK aydınlatma metni sürümü. Metin değişince burayı artır —
 *  eski onaylar geçersiz sayılıp kullanıcıdan yeniden onay istenebilir. */
/*
  ONAY SÜRÜMÜ İŞLEMEYLE BİRLİKTE ARTAR

  v1, özgeçmiş dosyası ve platform içi başvuru yokken alınmış bir onaydı.
  İkisi de yayına girince aydınlatma metni yeniden yazıldı; sürüm artmazsa
  kullanıcı, o gün var olmayan bir veri işlemesine onay vermiş sayılırdı.
*/
export const KVKK_VERSION = '2026-11-v3';

/** Şifre kuralı tek yerde: kayıt, sıfırlama ve yenileme aynı şeyi istesin. */
export const SIFRE_EN_AZ = 8;

/**
 * @param {string} sifre
 * @returns {string | null}
 */
export function sifreSorunu(sifre) {
  if (sifre.length < SIFRE_EN_AZ) return `Şifre en az ${SIFRE_EN_AZ} karakter olmalı.`;
  if (!/[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(sifre)) return 'Şifre en az bir harf içermeli.';
  if (!/[0-9]/.test(sifre)) return 'Şifre en az bir rakam içermeli.';
  return null;
}

/**
 * Öğrenci kaydında auth.signUp'a giden `options.data`.
 *
 * handle_new_user tetikleyicisi bunları okuyup profiles ve student_profiles
 * satırlarını açıyor. KVKK onayı da buradan gidiyor: "Confirm email"
 * açıkken signUp oturum döndürmediği için istemci onayı sonradan
 * yazamıyor, onay kanıtı kaybolurdu.
 *
 * @param {{ fullName: string, marketingConsent?: boolean, niyet?: 'ogrenci' | 'isveren' }} girdi
 * @returns {Record<string, string | boolean>}
 */
export function ogrenciKayitMetaVerisi(girdi) {
  return {
    full_name: girdi.fullName.trim(),
    role: 'student',
    kvkk_consent: true,
    kvkk_consent_version: KVKK_VERSION,
    marketing_consent: girdi.marketingConsent ?? false,
    // Hangi izin metnine onay verildiği (lib/eslesme-riza.mjs).
    ...(girdi.marketingConsent ? { marketing_consent_metin_surumu: ESLESME_RIZA_METNI_SURUMU } : {}),
    ...(girdi.niyet === 'isveren' ? { kayit_niyeti: 'isveren' } : {}),
  };
}
