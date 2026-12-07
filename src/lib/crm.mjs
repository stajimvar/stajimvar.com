/**
 * CRM — ORTAK ETİKETLER, İÇE AKTARMA AYRIŞTIRMASI, SÜZGEÇ (7 Aralık 2026)
 *
 * Sunucu (20270221010000_crm_cekirdek_uyum.sql) değerleri kod olarak
 * tutuyor; ekran adları burada. Bir kodun adı iki ekranda farklı
 * yazılmasın diye tek yer.
 *
 * HUKUKİ UYUM DİLİ
 * ----------------
 * "Kontrolleri tamam" = yöneticinin girdiği kayıtlar eksiksiz. Hukuki
 * uygunluğun garantisi DEĞİL; ekranlar bunu "uygun" ya da "yasal" diye
 * yazmıyor. İYS ile entegrasyon yok: İYS durumu yöneticinin elle
 * girdiği bir değerlendirme ve öyle etiketleniyor.
 */

export const ASAMALAR = [
  ['yeni', 'Yeni'],
  ['arastiriliyor', 'Araştırılıyor'],
  ['iletisime_hazir', 'İletişime hazır'],
  ['ilk_eposta_gonderildi', 'İlk e-posta gönderildi'],
  ['yanit_bekleniyor', 'Yanıt bekleniyor'],
  ['olumlu_donus', 'Olumlu dönüş'],
  ['gorusme_planlandi', 'Görüşme planlandı'],
  ['is_birligi_gorusmesinde', 'İş birliği görüşmesinde'],
  ['platforma_kayit_oldu', 'Platforma kayıt oldu'],
  ['ilan_yayinladi', 'İlan yayınladı'],
  ['olumsuz_donus', 'Olumsuz dönüş'],
  ['sonra_tekrar', 'Daha sonra tekrar'],
  ['iletisim_istemiyor', 'İletişim istemiyor'],
];
export const ASAMA_ADI = Object.fromEntries(ASAMALAR);

export function asamaTonu(asama) {
  if (asama === 'ilan_yayinladi' || asama === 'platforma_kayit_oldu') return 'iyi';
  if (asama === 'olumlu_donus' || asama === 'gorusme_planlandi' || asama === 'is_birligi_gorusmesinde') return 'vurgu';
  if (asama === 'olumsuz_donus' || asama === 'iletisim_istemiyor') return 'kritik';
  if (asama === 'sonra_tekrar' || asama === 'yanit_bekleniyor') return 'uyari';
  return 'notr';
}

export const SINIFLAR = [
  ['dogrulanmadi', 'Doğrulanmadı'],
  ['tacir', 'Tacir'],
  ['esnaf', 'Esnaf'],
  ['gercek_kisi', 'Gerçek kişi'],
];
export const SINIF_ADI = Object.fromEntries(SINIFLAR);

/* İYS: entegrasyon yok; değerler yöneticinin elle değerlendirmesi. */
export const IYS_DURUMLARI = [
  ['kontrol_yapilmadi', 'Kontrol yapılmadı'],
  ['iys_dogrulandi', 'İYS’de doğrulandı (elle)'],
  ['istisna_degerlendirildi', 'İstisna değerlendirildi'],
  ['onay_gerekli', 'Onay gerekli'],
  ['ret_alindi', 'Ret alındı'],
  ['gonderim_engellendi', 'Gönderim engellendi'],
];
export const IYS_ADI = Object.fromEntries(IYS_DURUMLARI);

export const EPOSTA_TURLERI = [
  ['kurumsal_genel', 'Şirketin genel adresi (info@, kariyer@)'],
  ['kisisel_is', 'Çalışanın kişisel iş adresi'],
];
export const EPOSTA_TURU_ADI = Object.fromEntries(EPOSTA_TURLERI);

export const DAYANAKLAR = [
  ['mesru_menfaat', 'Meşru menfaat'],
  ['acik_riza', 'Açık rıza'],
  ['sozlesme', 'Sözleşmenin ifası'],
  ['belirlenmedi', 'Belirlenmedi'],
];
export const DAYANAK_ADI = Object.fromEntries(DAYANAKLAR);

export const AYDINLATMALAR = [
  ['yapilmadi', 'Yapılmadı'],
  ['yapildi', 'Yapıldı'],
  ['gerekmiyor', 'Gerekmiyor'],
];
export const AYDINLATMA_ADI = Object.fromEntries(AYDINLATMALAR);

/* crm_uygunluk sonucu: ad, ton, kısa açıklama. */
export const UYGUNLUK = {
  kontrolleri_tamam: { ad: 'Kontroller tamam', ton: 'iyi' },
  hukuki_kontrol_bekliyor: { ad: 'Hukuki kontrol bekliyor', ton: 'uyari' },
  onay_gerekli: { ad: 'Onay gerekli', ton: 'uyari' },
  iys_bekliyor: { ad: 'İYS kontrolü bekliyor', ton: 'uyari' },
  kvkk_eksik: { ad: 'KVKK bilgisi eksik', ton: 'uyari' },
  engelli: { ad: 'Gönderim engelli', ton: 'kritik' },
  adres_yok: { ad: 'E-posta adresi yok', ton: 'notr' },
};

export const GOREV_DURUMLARI = [
  ['bekliyor', 'Bekliyor'],
  ['devam_ediyor', 'Devam ediyor'],
  ['tamamlandi', 'Tamamlandı'],
  ['iptal', 'İptal'],
];
export const GOREV_DURUM_ADI = Object.fromEntries(GOREV_DURUMLARI);
export const ONCELIKLER = [['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']];
export const ONCELIK_ADI = Object.fromEntries(ONCELIKLER);

export const RET_KANALLARI = [
  ['eposta_yaniti', 'E-posta yanıtı'],
  ['ret_baglantisi', 'Ret bağlantısı'],
  ['telefon', 'Telefon'],
  ['diger', 'Diğer'],
];
export const RET_KANAL_ADI = Object.fromEntries(RET_KANALLARI);

export const KVKK_TURLERI = [['silme', 'Silme'], ['duzeltme', 'Düzeltme'], ['itiraz', 'İtiraz'], ['bilgi', 'Bilgi talebi']];
export const KVKK_TUR_ADI = Object.fromEntries(KVKK_TURLERI);

export const ENGEL_NEDENLERI = [
  ['ret_bildirimi', 'Ret bildirimi'],
  ['kvkk_itiraz', 'KVKK itirazı'],
  ['hatali_adres', 'Hatalı adres'],
  ['yonetici_karari', 'Yönetici kararı'],
];
export const ENGEL_NEDEN_ADI = Object.fromEntries(ENGEL_NEDENLERI);

/* Saklama ve imha politikası: sunucudaki "saklamaSuresiDolan" sayımıyla aynı süre. */
export const SAKLAMA_AY = 24;

/* Gönderim modülü yazıldığında her gönderim için tutulacak alanlar. */
export const GONDERIM_KAYIT_ALANLARI = [
  'Alıcı adresi ve alıcı türü (kurumsal genel / kişisel iş)',
  'Gönderim anındaki hukuki sınıf ve statü kanıtı',
  'Gönderim anındaki İYS değerlendirmesi ve kontrol tarihi',
  'Onay kanıtı (gerekiyorsa) ve aydınlatma durumu',
  'Kullanılan şablon ve sürümü, konu satırı',
  'Gönderimi onaylayan yönetici ve onay zamanı',
  'Gönderim zamanı, sağlayıcı ileti kimliği ve teslim sonucu',
  'İletideki ret bağlantısı ve ret talebinin işlenme zamanı',
];

/* ------------------------------------------------------------------ */
/*  İÇE AKTARMA                                                         */
/* ------------------------------------------------------------------ */

const KATLA = (s) =>
  String(s ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[ıi̇]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/* Dosyadaki sütun adı → sunucunun beklediği alan. Türkçe ve İngilizce adlar. */
const SUTUN_ESLESME = {
  company_name: ['company_name', 'company', 'sirket', 'sirket_adi', 'firma', 'firma_adi', 'ad', 'name'],
  sector: ['sector', 'sektor', 'industry'],
  website: ['website', 'web', 'web_sitesi', 'site', 'url'],
  email: ['email', 'e_posta', 'eposta', 'mail', 'genel_e_posta', 'genel_eposta'],
  hr_email: ['hr_email', 'ik_e_posta', 'ik_eposta', 'insan_kaynaklari'],
  phone: ['phone', 'telefon', 'tel'],
  city: ['city', 'sehir', 'il', 'konum'],
  linkedin_url: ['linkedin_url', 'linkedin'],
  contact_name: ['contact_name', 'yetkili', 'yetkili_adi', 'kisi', 'kisi_adi', 'ilgili_kisi'],
  contact_position: ['contact_position', 'pozisyon', 'unvan', 'gorev'],
  notes: ['notes', 'not', 'notlar', 'aciklama'],
  source: ['source', 'kaynak', 'veri_kaynagi'],
};
export const ICE_AKTARMA_ALANLARI = Object.keys(SUTUN_ESLESME);

export function sutunuEsle(baslik) {
  const k = KATLA(baslik);
  for (const [alan, adlar] of Object.entries(SUTUN_ESLESME)) if (adlar.includes(k)) return alan;
  return null;
}

/** Ayraç: ilk satırda en çok geçen (Excel'in Türkçe CSV'si ";" yazıyor). */
function ayracBul(ilkSatir) {
  const say = (c) => ilkSatir.split(c).length - 1;
  return [';', ',', '\t'].sort((a, b) => say(b) - say(a))[0];
}

/** RFC 4180 tırnaklı CSV. Satır sonu CRLF ya da LF. */
export function csvAyristir(metin) {
  const m = String(metin ?? '').replace(/^﻿/, '');
  if (!m.trim()) return [];
  const ayrac = ayracBul(m.split(/\r?\n/, 1)[0]);
  const satirlar = [];
  let satir = [];
  let alan = '';
  let tirnak = false;
  for (let i = 0; i < m.length; i++) {
    const c = m[i];
    if (tirnak) {
      if (c === '"' && m[i + 1] === '"') { alan += '"'; i++; }
      else if (c === '"') tirnak = false;
      else alan += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) { satir.push(alan); alan = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && m[i + 1] === '\n') i++;
      satir.push(alan); alan = '';
      if (satir.some((x) => x.trim() !== '')) satirlar.push(satir);
      satir = [];
    } else alan += c;
  }
  satir.push(alan);
  if (satir.some((x) => x.trim() !== '')) satirlar.push(satir);
  return satirlar;
}

/**
 * CSV metnini sunucu satırlarına çevirir.
 * @returns {{ satirlar: object[], eslesen: Record<string,string>, eslesmeyen: string[] }}
 */
export function iceAktarmaSatirlari(metin) {
  const tablo = csvAyristir(metin);
  if (!tablo.length) return { satirlar: [], eslesen: {}, eslesmeyen: [] };
  const [baslik, ...govde] = tablo;
  const eslesen = {};
  const eslesmeyen = [];
  const alanlar = baslik.map((b) => {
    const a = sutunuEsle(b);
    if (a && !Object.values(eslesen).includes(a)) { eslesen[b.trim()] = a; return a; }
    if (b.trim()) eslesmeyen.push(b.trim());
    return null;
  });
  const satirlar = govde.map((s) => {
    const r = {};
    alanlar.forEach((a, i) => { if (a) r[a] = (s[i] ?? '').trim(); });
    return r;
  });
  return { satirlar, eslesen, eslesmeyen };
}

/* ------------------------------------------------------------------ */
/*  SÜZGEÇ                                                              */
/* ------------------------------------------------------------------ */

const ARA = (s) => KATLA(s).replace(/_/g, ' ');

/** Şirket listesi süzgeci: arama, aşama, sektör, şehir, uygunluk, platform, arşiv. */
export function sirketleriSuz(liste, s = {}) {
  const q = ARA(s.arama);
  return liste.filter((x) => {
    if (!s.arsiv && x.arsiv) return false;
    if (s.arsiv && !x.arsiv) return false;
    if (s.asama && x.asama !== s.asama) return false;
    if (s.sektor && (x.sektor ?? '') !== s.sektor) return false;
    if (s.sehir && (x.sehir ?? '') !== s.sehir) return false;
    if (s.uygunluk && x.uygunluk?.durum !== s.uygunluk) return false;
    if (s.platform === 'kayitli' && !x.platform?.uyelik) return false;
    if (s.platform === 'ilanli' && !(x.platform?.aktifIlan > 0)) return false;
    if (s.platform === 'yok' && x.platform) return false;
    if (q) {
      const metin = ARA([x.ad, x.alanAdi, x.genelEposta, x.ikEposta, x.sektor, x.sehir].filter(Boolean).join(' '));
      if (!metin.includes(q)) return false;
    }
    return true;
  });
}

/** Kişi listesi süzgeci. */
export function kisileriSuz(liste, s = {}) {
  const q = ARA(s.arama);
  return liste.filter((k) => {
    if (s.uygunluk && k.uygunluk?.durum !== s.uygunluk) return false;
    if (s.tur && k.epostaTuru !== s.tur) return false;
    if (q && !ARA([k.ad, k.sirket, k.eposta, k.pozisyon].filter(Boolean).join(' ')).includes(q)) return false;
    return true;
  });
}

/** Benzersiz, sıralı değerler (açılır liste seçenekleri). */
export function benzersiz(liste, alan) {
  return [...new Set(liste.map((x) => x[alan]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
}
