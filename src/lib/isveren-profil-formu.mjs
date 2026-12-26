/**
 * İŞVEREN BAŞLANGICI — ŞİRKET PROFİLİ FORMU KURALLARI (7 Kasım 2026)
 *
 * "İşverenim" diye kaydolan kişi e-posta doğrulamasından sonra şirket
 * profilini dolduruyor (/isveren/baslangic). İki yol:
 *   · şirket sitede var  → sahiplenme talebi (company_claims)
 *   · şirket sitede yok  → yeni şirket talebi (sirket_talepleri)
 * Kurallar burada, saf: bileşen ve test aynı işlevi çağırıyor.
 *
 * Zorunlu: yeni şirkette şirket adı + web sitesi + görev/unvan; sahiplenmede
 * görev/unvan. Geri kalanı (sektör, çalışan sayısı, şehir, VKN, tanıtım,
 * logo, telefon) isteğe bağlı ama doluysa biçimi denetleniyor.
 *
 * VKN: 10 haneli vergi kimlik numarası, kontrol basamağıyla. Asıl kural
 * veritabanında (vkn_gecerli); burada aynısı (vknGecerli), kişi hatayı
 * göndermeden görsün diye. 11 haneli T.C. kimlik no eskiden burada geçiyor,
 * sunucuda reddediliyordu.
 */
import { vknGecerli } from './sirket-kademe.mjs';

/** Şirket panelindeki listeyle aynı (src/sirket/SirketProfilFormu.tsx · BOYUTLAR). */
export const CALISAN_SAYILARI = Object.freeze(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']);

export const TANITIM_UST_SINIR = 1200;

/** "ornek.com" → "https://ornek.com"; boş → "". Yalnız http(s) kabul. */
export function webAdresi(ham) {
  const t = String(ham ?? '').trim();
  if (!t) return '';
  const aday = /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(aday);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    /* Sunucu noktadan sonra da harf istiyor: "ornek." kısıta takılıyordu. */
    if (!/\.[^.]+$/.test(u.hostname)) return null;
    return u.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

export function vknBicimi(ham) {
  const t = String(ham ?? '').replace(/\s+/g, '');
  if (!t) return '';
  return /^\d{10}$/.test(t) ? t : null;
}

export function telefonBicimi(ham) {
  const t = String(ham ?? '').trim();
  if (!t) return '';
  const rakam = t.replace(/\D/g, '');
  return rakam.length >= 10 && rakam.length <= 13 ? t : null;
}

/**
 * Formu doğrular ve gönderilecek temiz değeri üretir.
 *
 * @param {'yeni' | 'sahiplenme'} tur
 * @param {Record<string, string>} d
 * @returns {{ hatalar: Record<string, string>, deger: Record<string, string | null> }}
 */
export function profilFormunuDogrula(tur, d) {
  const hatalar = {};
  const t = (k) => String(d?.[k] ?? '').trim();

  if (!t('gorev')) hatalar.gorev = 'Şirketteki görevini ya da unvanını yaz.';

  const vkn = vknBicimi(d?.vkn);
  if (vkn === null) hatalar.vkn = 'VKN 10 haneli olmalı. Şahıs şirketinde boş bırakabilirsin.';
  else if (vkn && !vknGecerli(vkn)) hatalar.vkn = 'Bu VKN doğrulanmıyor. Rakamları kontrol et ya da boş bırak.';
  const telefon = telefonBicimi(d?.telefon);
  if (telefon === null) hatalar.telefon = 'Telefon numarasını alan koduyla yaz.';

  const deger = {
    gorev: t('gorev') || null,
    telefon: telefon || null,
    vkn: vkn || null,
  };

  if (tur === 'yeni') {
    if (!t('sirketAdi')) hatalar.sirketAdi = 'Şirketin adını yaz.';
    const web = webAdresi(d?.webSitesi);
    if (!web) hatalar.webSitesi = web === null ? 'Geçerli bir web adresi yaz (ör. ornek.com).' : 'Şirketin web sitesini yaz.';
    const boyut = t('calisanSayisi');
    if (boyut && !CALISAN_SAYILARI.includes(boyut)) hatalar.calisanSayisi = 'Listeden seç.';
    if (t('tanitim').length > TANITIM_UST_SINIR) hatalar.tanitim = `Tanıtım en fazla ${TANITIM_UST_SINIR} karakter olabilir.`;
    Object.assign(deger, {
      sirketAdi: t('sirketAdi') || null,
      webSitesi: web || null,
      sektor: t('sektor') || null,
      calisanSayisi: boyut || null,
      sehir: t('sehir') || null,
      tanitim: t('tanitim') || null,
    });
  }

  return { hatalar, deger };
}

/**
 * Hesabın işveren durumu — üst çubuk ve yönlendirme bunu okuyor.
 *
 *   'uye'        şirket üyeliği var (company_members) → işveren paneli
 *   'bekliyor'   bekleyen talep var → "onay bekleniyor"
 *   'baslamadi'  işveren niyeti var ama talep yok → şirket profilini doldur
 *   null         işveren değil (öğrenci)
 *
 * @param {{ niyet?: string | null, uye?: boolean, talepDurumu?: string | null }} g
 */
export function isverenDurumu({ niyet, uye, talepDurumu }) {
  if (uye) return 'uye';
  if (talepDurumu === 'bekliyor') return 'bekliyor';
  if (niyet === 'isveren') return 'baslamadi';
  return null;
}

/*
  OTOMATİK DEĞERLENDİRME GEREKÇESİ (20261228010000)

  Yeni şirket ve sahiplenme talepleri hesabın DOĞRULANMIŞ e-postasıyla
  otomatik değerlendiriliyor; onaylanmayan talep yöneticiye bu gerekçeyle
  kalıyor. Metinler veritabanındaki `otomatik_karar_metni` ile aynı.
*/
export const OTOMATIK_KARAR_METINLERI = {
  HESAP_YOK: 'talep bir hesaba bağlı değil',
  EPOSTA_DOGRULANMAMIS: 'hesabın e-postası doğrulanmamış',
  EPOSTA_OKUNAMADI: 'hesabın e-posta adresi okunamadı',
  TEST_ALAN_ADI: 'test ya da örnek alan adı',
  TEK_KULLANIMLIK_EPOSTA: 'tek kullanımlık e-posta adresi',
  KURUMSAL_EPOSTA_DEGIL: 'hesap e-postası kurumsal değil (Gmail, Hotmail vb.)',
  SIRKET_SITESI_YOK: 'şirketin web sitesi yok ya da okunamadı',
  ALAN_ADI_SITEYLE_ESLESMIYOR: 'hesap e-postasının alan adı şirketin web sitesiyle eşleşmiyor',
  AYNI_ADLI_SIRKET_VAR: 'bu adla bir şirket zaten var; sahiplenme talebi olmalı',
  BENZER_ADLI_SIRKET_VAR: 'adı var olan bir şirkete benziyor; taklit olmadığını kontrol et',
  ALAN_ADI_SIRKET_ADIYLA_ESLESMIYOR: 'web sitesinin alan adı şirket adıyla uyuşmuyor',
  OTOMATIK_UYGULANAMADI: 'otomatik onay uygulanırken hata oluştu',
};

/** Bekleyen talebin otomatik onaylanmama gerekçesi; kod yoksa null. */
export function otomatikKararMetni(kod) {
  if (!kod) return null;
  return OTOMATIK_KARAR_METINLERI[kod] ?? null;
}
