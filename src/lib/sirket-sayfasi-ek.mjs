/**
 * ŞİRKET SAYFASI: YAN HAKLAR, SOSYAL BAĞLANTILAR, TANITIM VİDEOSU
 * (9 Kasım 2026, rakip analizi #12)
 *
 * Kurallar veritabanı kısıtlarıyla AYNI (20270108010000); burada form
 * kaydetmeden önce söylüyor, sunucu yine reddediyor.
 */
export const YAN_HAK_EN_FAZLA = 12;
export const YAN_HAK_UZUNLUK = 60;

/** Her satır bir yan hak; boşlar atılıyor, tekrar yok, en fazla 12. */
export function yanHaklarAyir(metin) {
  const gorulen = new Set();
  const sonuc = [];
  for (const ham of String(metin ?? '').split(/\r?\n/)) {
    const s = ham.replace(/^[\s•\-*–]+/, '').trim().replace(/\s+/g, ' ');
    const anahtar = s.toLocaleLowerCase('tr');
    if (s.length < 2 || gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    sonuc.push(s);
  }
  return sonuc;
}

export function yanHaklarHatasi(metin) {
  const liste = yanHaklarAyir(metin);
  if (liste.length > YAN_HAK_EN_FAZLA) return `En fazla ${YAN_HAK_EN_FAZLA} yan hak yazılabilir.`;
  if (liste.some((s) => s.length > YAN_HAK_UZUNLUK)) return `Her yan hak en fazla ${YAN_HAK_UZUNLUK} karakter olabilir.`;
  return '';
}

export const LINKEDIN_DESENI = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(company|school|showcase)\/[A-Za-z0-9\-_.%]+\/?$/;
export const INSTAGRAM_DESENI = /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]{1,30}\/?$/;

/** YouTube adresinden 11 haneli video kimliği; tanınmıyorsa null. */
export function youtubeKimligi(adres) {
  const s = String(adres ?? '').trim();
  const m =
    s.match(/^https:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([A-Za-z0-9_-]{11})(?:[&#].*)?$/) ||
    s.match(/^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?#].*)?$/) ||
    s.match(/^https:\/\/(?:www\.|m\.)?youtube\.com\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})(?:[?#/].*)?$/);
  return m ? m[1] : null;
}

/**
 * Yapıştırılan adresi veritabanı kısıtının kabul ettiği yazıma çevirir:
 * https:// eklenir, http → https, izleme parametresi atılır, LinkedIn'deki
 * Türkçe harfli ad yüzdeyle kodlanır. Tanınmayan adres olduğu gibi döner;
 * hatayı `baglantiHatasi` söylüyor.
 *
 * @param {string} alan 'linkedin' | 'instagram' | 'video'
 * @param {string | null | undefined} deger
 * @returns {string}
 */
export function baglantiDuzelt(alan, deger) {
  const s = String(deger ?? '').trim();
  if (!s) return '';
  if (alan === 'instagram' && /^@[A-Za-z0-9_.]{1,30}$/.test(s)) return `https://www.instagram.com/${s.slice(1)}`;
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s.replace(/^http:/i, 'https:') : `https://${s}`);
  } catch {
    return s;
  }
  if (u.protocol !== 'https:') return s;
  const parca = u.pathname.split('/').filter(Boolean);
  if (alan === 'linkedin') {
    if (!/^([a-z]+\.)?linkedin\.com$/.test(u.hostname) || parca.length < 2) return s;
    const alanAdi = /^([a-z]{2,3}\.)?linkedin\.com$/.test(u.hostname) ? u.hostname : 'www.linkedin.com';
    /* URL Türkçe harfi zaten kodluyor; kısıtın tanımadığı ASCII işaretler (&, ') burada. */
    const ad = parca[1].replace(/[^A-Za-z0-9_.%-]/g, (h) => `%${h.charCodeAt(0).toString(16).toUpperCase()}`);
    return `https://${alanAdi}/${parca[0].toLowerCase()}/${ad}`;
  }
  if (alan === 'instagram') {
    /* Tek parça = profil; /p/… ve /reel/… gönderi adresi, profil diye kaydedilmiyor. */
    if (!/^((www|m)\.)?instagram\.com$/.test(u.hostname) || parca.length !== 1) return s;
    return `https://www.instagram.com/${parca[0].replace(/^(@|%40)/, '')}`;
  }
  if (alan === 'video') {
    const kimlik = youtubeKimligi(u.href);
    if (kimlik) return `https://www.youtube.com/watch?v=${kimlik}`;
  }
  return s;
}

/** Form alanı hatası; boş alan geçerli (isteğe bağlı). */
export function baglantiHatasi(alan, deger) {
  const s = baglantiDuzelt(alan, deger);
  if (!s) return '';
  if (alan === 'linkedin' && !LINKEDIN_DESENI.test(s)) return 'LinkedIn şirket sayfası adresi olmalı (https://www.linkedin.com/company/…).';
  if (alan === 'instagram' && !INSTAGRAM_DESENI.test(s)) return 'Instagram profil adresi olmalı (https://www.instagram.com/…).';
  if (alan === 'video' && !youtubeKimligi(s)) return 'Şimdilik yalnız YouTube video adresi (https://www.youtube.com/watch?v=…).';
  return '';
}

/*
  KURULUŞ YILI, ŞİRKET KÜLTÜRÜ, FAALİYET ŞEHİRLERİ (20270207010000)
  Kurallar veritabanı kısıtlarıyla aynı.
*/
export const KULTUR_UZUNLUK = 1500;
export const FAALIYET_SEHRI_EN_FAZLA = 20;

/** Boş geçerli; değilse 1800 ile bu yıl arası tam sayı. */
export function kurulusYiliHatasi(deger, bugun = new Date()) {
  const s = String(deger ?? '').trim();
  if (!s) return '';
  if (!/^\d{4}$/.test(s)) return 'Kuruluş yılı dört haneli olmalı (ör. 2019).';
  const yil = Number(s);
  if (yil < 1800 || yil > bugun.getFullYear()) return `Kuruluş yılı 1800 ile ${bugun.getFullYear()} arasında olmalı.`;
  return '';
}

/** Virgül ya da satır sonuyla ayrılmış şehirler; boşlar atılıyor, tekrar yok. */
export function faaliyetSehirleriAyir(metin) {
  const gorulen = new Set();
  const sonuc = [];
  for (const ham of String(metin ?? '').split(/[\n,]/)) {
    const s = ham.trim().replace(/\s+/g, ' ');
    const anahtar = s.toLocaleLowerCase('tr');
    if (s.length < 2 || gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    sonuc.push(s);
  }
  return sonuc;
}

export function faaliyetSehirleriHatasi(metin) {
  const liste = faaliyetSehirleriAyir(metin);
  if (liste.length > FAALIYET_SEHRI_EN_FAZLA) return `En fazla ${FAALIYET_SEHRI_EN_FAZLA} şehir yazılabilir.`;
  if (liste.some((s) => s.length > 40)) return 'Her şehir adı en fazla 40 karakter olabilir.';
  return '';
}

export function kulturHatasi(metin) {
  return String(metin ?? '').trim().length > KULTUR_UZUNLUK ? `En fazla ${KULTUR_UZUNLUK} karakter.` : '';
}

/*
  STAJ BİLGİLERİ (20270412010000): şirket künyesinde iki bilgi.
  Zorunlu staj üç durumlu: formdaki seçim ('' | 'evet' | 'hayir')
  kayıtta null | true | false; null "belirtilmedi", sayfada çizilmiyor.
  Ücret İKİ durumlu (true | null): zorunlu stajda ücret yasal zorunluluk
  (3308 sayılı Kanun md. 25), "ücret ödemiyor" diye bir rozet öğrenciyi
  ve şirketi yanıltırdı.
*/
/** @param {string} secim '' | 'evet' | 'hayir' @returns {boolean | null} */
export function ucDurumKayit(secim) {
  if (secim === 'evet') return true;
  if (secim === 'hayir') return false;
  return null;
}

/** @param {unknown} deger kayıttaki değer @returns {'' | 'evet' | 'hayir'} */
export function ucDurumSecim(deger) {
  if (deger === true) return 'evet';
  if (deger === false) return 'hayir';
  return '';
}

/**
 * Şirket sayfasındaki kısa bilgiler; belirtilmeyen bilgi listede yok.
 * @param {{ zorunluStajKabul?: boolean | null, stajyereUcret?: boolean | null }} k
 * @returns {{ metin: string, olumlu: boolean }[]}
 */
export function stajBilgileri(k) {
  const sonuc = [];
  if (k?.zorunluStajKabul === true) sonuc.push({ metin: 'Zorunlu stajı kabul ediyor', olumlu: true });
  if (k?.zorunluStajKabul === false) sonuc.push({ metin: 'Zorunlu staj kabul etmiyor', olumlu: false });
  if (k?.stajyereUcret === true) sonuc.push({ metin: 'Stajyere ücret ödüyor', olumlu: true });
  return sonuc;
}
