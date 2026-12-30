/**
 * AÇIK SİTEDE NE AÇIK (30 Aralık 2026, kullanıcı kararı)
 *
 * Site üyeliksiz ve başvuru almayan ilan modeline adım adım geçiyor. Kod
 * silinmiyor; ayarlar buradan geri açılır.
 *
 * MEVCUT ÜYELER: hesaplar ve veriler duruyor ama giriş yok; açık kalmış
 * oturum da kapanıyor (App · onAuthChange). Yönetici /yonetim adresinden giriyor.
 *
 * BU AYARLAR ARAYÜZÜ KAPATIYOR, SUNUCUYU DEĞİL. Yeni hesap açmanın asıl
 * kapısı Supabase Auth'taki "Allow new users to sign up" ayarı; Google /
 * Microsoft ile giriş de yeni hesap açabildiği için o da kapatılmalı.
 */

/** Yeni hesap açılabiliyor mu? */
export const YENI_UYELIK_ACIK = false;

/** Mevcut üyeler giriş yapabiliyor mu? Yönetici bu ayardan etkilenmiyor. */
export const UYE_GIRISI_ACIK = false;

/** Dış ilan ve burs bağlantısı için üyelik isteniyor mu? */
export const DIS_BASVURU_UYELIK_ISTER = false;

/** StajımVar içinden (application_method = 'internal') yeni başvuru alınıyor mu? */
export const SITE_ICI_BASVURU_ACIK = false;

export const ILAN_GONDERME_EPOSTASI = 'iletisim@stajimvar.com';

export const UYELIK_YENILENIYOR = {
  baslik: 'Üyelik yenileniyor',
  ogrenci: 'Şimdilik ilanlara üye olmadan bakabilirsin. Üyeysen hesabın ve bilgilerin duruyor.',
  hesapTalebi: 'Bilgilerini almak ya da hesabını sildirmek için bize yaz:',
  isveren: 'Şirket hesapları şimdilik kapalı, bilgileriniz duruyor. İlanınızı görseliyle birlikte e-postayla gönderin, sitede biz yayınlayalım.',
};

const UYELIK_ISTEYEN_YOLLAR = [
  '/cv', '/profil', '/kampusum', '/agim', '/baglantilar', '/mesajlar', '/takip', '/topluluklar', '/paylasim',
  '/ayarlar', '/bana-uygun',
];

/** Yalnız hesapla anlamı olan adres mi? (alt adresler dahil) */
export const uyelikIsteyenYolMu = (yol) =>
  UYELIK_ISTEYEN_YOLLAR.some((y) => yol === y || yol.startsWith(`${y}/`));
