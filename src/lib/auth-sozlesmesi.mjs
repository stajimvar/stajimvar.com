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

  v4 (29 Aralık 2026): başvurulan ve kaydedilen şirketler profildeki
  fotoğrafları görüyor; aydınlatma metni bu aktarımla birlikte değişti.
*/
export const KVKK_VERSION = '2026-12-v4';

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

// ---------------------------------------------------------------------------
// Hata çevirisi
// Supabase hataları İngilizce ve teknik geliyor; kullanıcıya böyle göstermeyelim.
// ---------------------------------------------------------------------------

/** Okul listede yok: form kuralı (gercek-okul.mjs) ve sunucu hatası aynı cümleyi söylüyor. */
export const OKUL_LISTEDE_YOK_MESAJI = 'Okulunu listeden seç.';

/**
 * @param {string} message
 * @returns {string}
 */
export function translateError(message) {
  /** @type {Array<[RegExp, string]>} */
  const map = [
    /* Sunucudaki okul_kontrol (20270406010000): ad gerçek okul listesinde yok. */
    [/okul_listede_yok/, OKUL_LISTEDE_YOK_MESAJI],
    /*
      SÜRESİ DOLMUŞ / KULLANILMIŞ E-POSTA BAĞLANTISI (10 Kasım 2026)
      Supabase `#error=access_denied&error_code=otp_expired&error_description=
      Email link is invalid or has expired` döndürüyor. `access_denied`
      aşağıda "Giriş iptal edildi" ile eşleşiyordu; kişi neden giremediğini
      anlamıyordu. Bu kural ondan ÖNCE durmalı.
    */
    [
      /otp_expired|link is invalid or has expired|token has expired|expired.*link/i,
      'Bu bağlantının süresi dolmuş ya da daha önce kullanılmış. Giriş ekranından yenisini isteyebilirsin.',
    ],
    /* Proje genelindeki saatlik e-posta sınırı: kişinin "çok denemesi" değil. */
    [
      /email rate limit exceeded|over_email_send_rate_limit/i,
      'Şu an çok fazla e-posta gönderiliyor. Birkaç dakika sonra tekrar dene.',
    ],
    [/new password should be different/i, 'Yeni şifre eskisinden farklı olmalı.'],
    [/password is known to be weak|weak password|weak_password/i, 'Bu şifre çok yaygın. Daha güçlü bir şifre seç.'],
    [/signups not allowed|signup.*disabled/i, 'Şu an yeni kayıt alınmıyor. Daha sonra tekrar dene.'],
    [/user not found/i, 'Bu e-postayla kayıtlı bir hesap bulunamadı.'],
    [/invalid login credentials/i, 'E-posta veya şifre hatalı.'],
    [/email not confirmed/i, 'E-posta adresini doğrulaman gerekiyor. Gelen kutunu kontrol et.'],
    [/user already registered|already been registered/i, 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.'],
    [/password should be at least/i, 'Şifre en az 8 karakter olmalı.'],
    [/rate limit|too many requests/i, 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.'],
    /*
      Aynı adrese 30 saniye içinde ikinci doğrulama postası (429,
      over_email_send_rate_limit). Ölçüldü (7 Kasım 2026): ilk kayıt
      BAŞARILIYDI, ikinci basış bu hatayı aldı ve ekran "Bir sorun
      oluştu" dedi; kişi hesabın açılmadığını sandı.
    */
    [/only request this after|for security purposes/i, 'Doğrulama e-postası az önce gönderildi. Gelen kutunu ve spam klasörünü kontrol et; yeniden göndermek için yarım dakika bekle.'],
    [/invalid email/i, 'Geçerli bir e-posta adresi gir.'],
    [/network|fetch/i, 'Bağlantı kurulamadı. İnternetini kontrol et.'],

    /*
      OAUTH DURUMLARI

      Bunlar teknik mesajlar olarak geliyordu ve kullanıcı ne yapacağını
      anlamıyordu. Üçü de gerçekten olabilecek durumlar:

      - Sağlayıcı kapalı: Supabase panelinde Google/Azure açılmamışsa.
        Kullanıcının hatası değil, bunu söylemek gerekiyor.
      - İptal: kullanıcı sağlayıcı ekranında vazgeçti; hata değil.
      - Aynı e-posta başka yöntemle kayıtlı: hesap ele geçirmeyi önlemek
        için Supabase birleştirmeyi reddediyor. Doğru davranış bu, ama
        kullanıcıya çıkış yolu göstermek gerekiyor.
    */
    [
      /provider is not enabled|unsupported provider/i,
      'Bu giriş yöntemi şu an kullanılamıyor. Kurumsal e-postanla devam edebilirsin.',
    ],
    [
      /access_denied|user denied|cancell?ed|consent_required/i,
      'Giriş iptal edildi. İstersen kurumsal e-postanla devam edebilirsin.',
    ],
    [
      /identity is already linked|email address is already/i,
      'Bu e-posta başka bir yöntemle kayıtlı. Şifrenle giriş yapıp hesabını oradan bağlayabilirsin.',
    ],
    [
      /popup|window closed/i,
      'Giriş penceresi kapandı. Tekrar deneyebilir ya da kurumsal e-postanla devam edebilirsin.',
    ],
  ];

  for (const [pattern, tr] of map) {
    if (pattern.test(message)) return tr;
  }
  return 'Bir sorun oluştu. Lütfen tekrar dene.';
}
