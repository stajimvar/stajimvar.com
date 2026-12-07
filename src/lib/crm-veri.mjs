import { csvAyristir } from './crm.mjs';

/**
 * CRM VERİ ZENGİNLEŞTİRME — ORTAK TANIMLAR (20270222010000)
 *
 * Sunucu kuralların sahibi (crm_veri_kaydet, crm_veri_uygula,
 * crm_veri_toplu). Buradaki denetimler yalnız yöneticiye ERKEN uyarı
 * vermek için; sunucuyla aynı kuralı yazıyor ama son söz sunucuda.
 */

/* [kod, ad, tür] — sıra sunucudaki crm_veri_alanlari() ile aynı. */
export const VERI_ALANLARI = [
  ['web_sitesi', 'Resmî web sitesi', 'url'],
  ['genel_eposta', 'Genel iletişim e-postası', 'eposta'],
  ['ik_eposta', 'İK e-postası', 'eposta'],
  ['telefon', 'Telefon', 'telefon'],
  ['linkedin_url', 'LinkedIn şirket sayfası', 'linkedin'],
  ['sektor', 'Sektör', 'metin'],
  ['sehir', 'Şehir', 'metin'],
  ['kariyer_sayfasi', 'Kariyer sayfası', 'url'],
  ['iletisim_sayfasi', 'İletişim sayfası', 'url'],
];
export const VERI_ALAN_ADI = Object.fromEntries(VERI_ALANLARI.map(([k, a]) => [k, a]));
export const VERI_ALAN_TURU = Object.fromEntries(VERI_ALANLARI.map(([k, , t]) => [k, t]));

export const VERI_DURUMLARI = [
  ['eksik', 'Eksik'],
  ['arastiriliyor', 'Araştırılıyor'],
  ['bulundu', 'Bulundu'],
  ['dogrulandi', 'Doğrulandı'],
  ['hatali', 'Hatalı'],
  ['bulunamadi', 'Bulunamadı'],
];
export const VERI_DURUM_ADI = Object.fromEntries(VERI_DURUMLARI);
export const VERI_DURUM_TONU = {
  eksik: 'notr', arastiriliyor: 'vurgu', bulundu: 'uyari', dogrulandi: 'iyi', hatali: 'kritik', bulunamadi: 'notr',
};

/* Yöneticinin seçebileceği kaynaklar (platform aktarımı ve form girişi sunucunun). */
export const KAYNAK_TURLERI = [
  ['sirket_sitesi', 'Şirketin web sitesi'],
  ['linkedin', 'LinkedIn'],
  ['stajimvar_ilani', 'StajımVar ilanı'],
  ['sirketin_kendisi', 'Şirketin kendisi bildirdi'],
  ['csv', 'CSV dosyası'],
  ['diger', 'Diğer'],
];
export const KAYNAK_ADI = {
  ...Object.fromEntries(KAYNAK_TURLERI),
  platform_aktarimi: 'Platform profilinden aktarıldı',
  yonetici_girisi: 'Şirket formundan girildi',
};

/* Sunucudaki crm_eposta_turu ile aynı kural. */
const ROLLER = new Set(['info', 'bilgi', 'iletisim', 'contact', 'hello', 'merhaba', 'ik', 'hr', 'insankaynaklari', 'insan',
  'kaynaklari', 'humanresources', 'human', 'resources', 'kariyer', 'career', 'careers', 'job', 'jobs', 'staj', 'stajyer',
  'intern', 'interns', 'internship', 'recruitment', 'recruiting', 'recruiter', 'talent', 'talents', 'isealim', 'basvuru',
  'basvurular', 'apply', 'people', 'peopleops', 'office', 'ofis', 'destek', 'support', 'admin', 'sales', 'satis', 'press',
  'basin', 'pr', 'marketing', 'pazarlama', 'muhasebe', 'finance', 'teklif', 'genel', 'kurumsal', 'corporate', 'team', 'ekip',
  'yonetim', 'egitim', 'akademi', 'academy', 'tr', 'turkey', 'turkiye', 'global', 'noreply', 'no', 'reply']);

/** 'kurumsal' | 'kisisel' | 'belirsiz' */
export function epostaTuru(eposta) {
  const yerel = String(eposta ?? '').trim().split('@')[0].toLowerCase();
  if (!yerel) return 'belirsiz';
  if (yerel.split(/[._-]+/).some((p) => ROLLER.has(p.replace(/[0-9]+$/, '')))) return 'kurumsal';
  if (/^[a-zçğıöşü]{2,}[._-][a-zçğıöşü]{2,}$/.test(yerel)) return 'kisisel';
  return 'belirsiz';
}

/** Erken biçim uyarısı (sunucu aynı kuralı uyguluyor). Hata metni ya da null. */
export function bicimHatasi(alan, deger) {
  const d = String(deger ?? '').trim();
  if (!d) return 'Değer boş';
  const tur = VERI_ALAN_TURU[alan];
  if (tur === 'url' && !/^https?:\/\/[^\s/?#]+\.[^\s/?#]{2,}/i.test(d)) return 'Adres http:// ya da https:// ile başlamalı';
  if (tur === 'eposta') {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d)) return 'E-posta adresi geçerli değil';
    if (epostaTuru(d) === 'kisisel') return 'Kişisel iş adresi (ad.soyad): İletişim Kişileri bölümüne kişi olarak eklenmeli';
  }
  if (tur === 'telefon') {
    const r = d.replace(/[^0-9]/g, '');
    if (!/^\+?[0-9 ()./-]+$/.test(d) || r.length < 7 || r.length > 15) return 'Telefon 7-15 rakam olmalı';
  }
  if (tur === 'linkedin' && !/^https?:\/\/([a-z]{2,3}\.)?(www\.)?linkedin\.com\/(company|school|showcase)\/\S+/i.test(d)) {
    return 'LinkedIn şirket sayfası olmalı (linkedin.com/company/…)';
  }
  if (tur === 'metin' && (d.length < 2 || d.length > 100)) return '2-100 karakter';
  return null;
}

export const ONCELIK_ACIKLAMA =
  'Araştırma önceliği = aktif ilanı var (+4), 3 ya da daha çok aktif ilan (+1), Türkiye’de (+3), web sitesi var (+2), platform üyesi (+2), 5 ya da daha çok alan eksik (+1).';

export const DOLULUK_ARALIKLARI = [
  ['0-25', '%0–25'], ['25-50', '%25–50'], ['50-75', '%50–75'], ['75-100', '%75–100'],
];

/** Doluluk aralığına uyuyor mu ("0-25" gibi; üst sınır son aralıkta dahil). */
export function dolulukAraligindaMi(doluluk, aralik) {
  if (!aralik) return true;
  const [alt, ust] = aralik.split('-').map(Number);
  return doluluk >= alt && (ust === 100 ? doluluk <= 100 : doluluk < ust);
}

/* ------------------------------------------------------- CSV güncelleme */

const KATLA = (s) => String(s ?? '').toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const ALAN_EKADLARI = {
  web_sitesi: ['web_sitesi', 'website', 'web', 'resmi_web_sitesi', 'site'],
  genel_eposta: ['genel_eposta', 'genel_e_posta', 'email', 'e_posta', 'eposta', 'iletisim_e_postasi'],
  ik_eposta: ['ik_eposta', 'ik_e_posta', 'ik_e_postasi', 'hr_email'],
  telefon: ['telefon', 'phone', 'tel'],
  linkedin_url: ['linkedin_url', 'linkedin'],
  sektor: ['sektor', 'sector', 'industry'],
  sehir: ['sehir', 'city', 'il'],
  kariyer_sayfasi: ['kariyer_sayfasi', 'career_page', 'kariyer'],
  iletisim_sayfasi: ['iletisim_sayfasi', 'contact_page', 'iletisim'],
};
const ANAHTARLAR = { crm_id: ['crm_id', 'crm_kimligi', 'id'], sirket_adi: ['sirket_adi', 'company_name', 'sirket', 'ad'], alan_adi: ['alan_adi', 'domain'], kaynak: ['kaynak', 'source'], kaynak_url: ['kaynak_url', 'source_url'] };
const EKLER = { _durum: ['_durum', '_status'], _kaynak_url: ['_kaynak_url', '_source_url'], _kaynak: ['_kaynak', '_source'] };

/** Başlık → sunucu anahtarı ("telefon_kaynak_url" gibi) ya da null. */
export function guncellemeSutunu(baslik) {
  const k = KATLA(baslik);
  for (const [anahtar, adlar] of Object.entries(ANAHTARLAR)) if (adlar.includes(k)) return anahtar;
  for (const [ek, ekAdlari] of Object.entries(EKLER)) {
    for (const ekAdi of ekAdlari) {
      if (!k.endsWith(ekAdi)) continue;
      const kok = k.slice(0, -ekAdi.length);
      for (const [alan, adlar] of Object.entries(ALAN_EKADLARI)) if (adlar.includes(kok)) return alan + ek;
    }
  }
  for (const [alan, adlar] of Object.entries(ALAN_EKADLARI)) if (adlar.includes(k)) return alan;
  return null;
}

/** CSV metni → sunucu satırları. */
export function guncellemeSatirlari(metin) {
  const tablo = csvAyristir(metin);
  if (!tablo.length) return { satirlar: [], eslesen: {}, eslesmeyen: [] };
  const [baslik, ...govde] = tablo;
  const eslesen = {};
  const eslesmeyen = [];
  const sutun = baslik.map((b) => {
    const a = guncellemeSutunu(b);
    if (a && !Object.values(eslesen).includes(a)) { eslesen[b.trim()] = a; return a; }
    if (b.trim()) eslesmeyen.push(b.trim());
    return null;
  });
  const satirlar = govde.map((s) => {
    /** @type {Record<string, string>} */
    const r = {};
    sutun.forEach((a, i) => {
      let v = (s[i] ?? '').trim();
      if (!a || !v) return;
      /* "Doğrulandı", "Şirketin web sitesi" gibi ekran adları da kabul: koda çevriliyor. */
      if (a.endsWith('_durum')) v = kodaCevir(v, VERI_DURUMLARI);
      else if (a === 'kaynak' || (a.endsWith('_kaynak'))) v = kodaCevir(v, KAYNAK_TURLERI);
      r[a] = v;
    });
    return r;
  });
  return { satirlar, eslesen, eslesmeyen };
}

/** Boş şablonun başlıkları. */
export function guncellemeSablonu() {
  const b = ['crm_id', 'sirket_adi', 'alan_adi', 'kaynak', 'kaynak_url'];
  for (const [k] of VERI_ALANLARI) b.push(k, `${k}_durum`, `${k}_kaynak_url`);
  return b;
}

export const TOPLU_SONUC = {
  doldur: { ad: 'Boş alan doldurulacak', ton: 'iyi' },
  ayni: { ad: 'Aynı değer', ton: 'notr' },
  cakisma: { ad: 'Çakışma', ton: 'uyari' },
  kayit: { ad: 'Yalnız durum kaydı', ton: 'vurgu' },
  hatali: { ad: 'Hatalı', ton: 'kritik' },
  eslesmedi: { ad: 'Şirket eşleşmedi', ton: 'kritik' },
};

/** Sunucudaki crm_veri_sade ile aynı: "aynı değer mi" karşılaştırması. */
export function sadeDeger(alan, deger) {
  const d = String(deger ?? '').trim();
  if (!d) return null;
  const tur = VERI_ALAN_TURU[alan];
  if (tur === 'url' || tur === 'linkedin') return d.toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  if (tur === 'telefon') return d.replace(/[^0-9]/g, '');
  return d.toLocaleLowerCase('tr-TR');
}

/** Ekran adı ya da kod → kod (tanınmazsa değer olduğu gibi; sunucu reddeder). */
function kodaCevir(v, ciftler) {
  const k = KATLA(v);
  for (const [kod, ad] of ciftler) if (KATLA(kod) === k || KATLA(ad) === k) return kod;
  return v;
}
