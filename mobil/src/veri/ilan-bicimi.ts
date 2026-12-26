/**
 * İLAN KARTI BİÇİMLERİ — YALNIZ GERÇEK ALANLARDAN (mobil B2c, 12 Aralık 2026)
 *
 * Katalog satırındaki alanlar karta yazılacak kısa etiketlere çevriliyor.
 * Kural: alan boşsa etiket YOK; tahmin, varsayılan ya da uydurma metin yok.
 * Canlı veride ölçülenler (432 yayındaki ilan):
 *   · work_type çoğunlukla "On-site" (387) → karta yazılmıyor; yalnız
 *     Hibrit (29) ve Uzaktan (18) ayırt edici.
 *   · term çoğunlukla "All Year" (kaynağın varsayılanı) → gösterilmiyor.
 *   · Yabancı ilanlarda city kirli olabiliyor ("OCBC Singapore") → yurt
 *     dışında ülke adı yazılıyor, Türkiye'de normalize `il`.
 *   · application_deadline 21 ilanda var; geçmiş tarih gösterilmiyor.
 *   · logo_url: 428 ilanda https, 6'sında kökten göreli (/isveren-logolari/…),
 *     bir kurumda SVG (React Native Image çizemiyor → baş harf yedeği).
 *
 * Hermes'te Intl.DisplayNames yok; ülke ve ay adları burada sabit tabloda.
 * Türkiye saatinde yaz saati uygulaması yok (2016'dan beri UTC+3), gün
 * hesabı sabit +3 saatle yapılıyor.
 */

export const SITE_ADRESI = 'https://stajimvar.com';

/** Kartta çizilebilir logo adresi; yoksa ya da çizilemiyorsa null (baş harf yedeği). */
export function logoAdresi(adres: unknown): string | null {
  const s = typeof adres === 'string' ? adres.trim() : '';
  if (!s) return null;
  const tam = s.startsWith('/') && !s.startsWith('//') ? `${SITE_ADRESI}${s}` : s;
  if (!/^https:\/\//i.test(tam)) return null;
  if (/\.svg(\?|#|$)/i.test(tam)) return null;
  return tam;
}

/* Canlı katalogdaki ülke kodları (12 Aralık 2026) + sık görülen komşular. Bilinmeyen kod olduğu gibi yazılır. */
export const ULKE_ADLARI: Record<string, string> = {
  TR: 'Türkiye', DE: 'Almanya', SG: 'Singapur', FR: 'Fransa', AT: 'Avusturya', JP: 'Japonya',
  AE: 'Birleşik Arap Emirlikleri', NL: 'Hollanda', AZ: 'Azerbaycan', IE: 'İrlanda', US: 'ABD',
  KR: 'Güney Kore', MY: 'Malezya', GB: 'Birleşik Krallık', IT: 'İtalya', ES: 'İspanya',
  CH: 'İsviçre', BE: 'Belçika', PL: 'Polonya', SE: 'İsveç', CA: 'Kanada', QA: 'Katar',
};

type KonumSatiri = { country_code?: unknown; il?: unknown; city?: unknown };

const metin = (d: unknown) => (typeof d === 'string' ? d.trim() : '');

/** "İstanbul" · "Almanya" · ülke/şehir yoksa boş. */
export function konumEtiketi(satir: KonumSatiri): string {
  const ulke = metin(satir.country_code).toUpperCase();
  if (ulke && ulke !== 'TR') return ULKE_ADLARI[ulke] ?? ulke;
  return metin(satir.il) || metin(satir.city);
}

/** Yalnız ayırt edici çalışma şekli: Hibrit / Uzaktan; ofiste ya da bilinmiyorsa null. */
export function calismaSekli(satir: { work_type?: unknown; uzaktan?: unknown }): 'Hibrit' | 'Uzaktan' | null {
  if (satir.work_type === 'Remote' || satir.uzaktan === true) return 'Uzaktan';
  if (satir.work_type === 'Hybrid') return 'Hibrit';
  return null;
}

/* Web'in "Staj türü" süzgecindeki etiketlerle aynı (MatchedInternshipsView). Sınıflandırılmamışa etiket yok. */
const TIP_ETIKETI: Record<string, string> = {
  staj: 'Staj',
  uzun_donem: 'Uzun dönem staj',
  trainee: 'Trainee',
  mt: 'Yönetici adayı (MT)',
  erken_kariyer: 'Erken kariyer',
};
export function tipEtiketi(tip: unknown): string | null {
  return typeof tip === 'string' ? TIP_ETIKETI[tip] ?? null : null;
}

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const GUN_MS = 86400000;
const TR_FARK_MS = 3 * 3600000;

/** Postgres damgası → Hermes'in de okuduğu ISO biçimi; yalnız tarihse olduğu gibi. */
export function damgaIso(deger: unknown): string {
  const s = metin(deger);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return s.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00');
}

/**
 * Türkiye takvim günü (epoch'tan gün sayısı). "YYYY-MM-DD" tarih olduğu
 * gibi; zaman damgası Türkiye saatine çevrilip. Okunamazsa null.
 * Mikro saniyeli Postgres damgası Hermes'te okunmayabildiği için kırpılıyor.
 */
export function trGunu(deger: unknown): number | null {
  const s = metin(deger);
  if (!s) return null;
  const tarih = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (tarih) return Date.UTC(+tarih[1], +tarih[2] - 1, +tarih[3]) / GUN_MS;
  const ms = Date.parse(damgaIso(s));
  return Number.isNaN(ms) ? null : Math.floor((ms + TR_FARK_MS) / GUN_MS);
}

export function gunMetni(gun: number, bugun: number): string {
  const t = new Date(gun * GUN_MS);
  const yil = new Date(bugun * GUN_MS).getUTCFullYear();
  return `${t.getUTCDate()} ${AYLAR[t.getUTCMonth()]}${t.getUTCFullYear() === yil ? '' : ` ${t.getUTCFullYear()}`}`;
}

/** Yayın tarihi: "Bugün", "Dün", "3 gün önce", 7 günden eskiyse "28 Kas". */
export function yayinEtiketi(postedAt: unknown, simdi: Date = new Date()): string | null {
  const gun = trGunu(postedAt);
  const bugun = trGunu(simdi.toISOString());
  if (gun == null || bugun == null) return null;
  const fark = bugun - gun;
  if (fark <= 0) return 'Bugün';
  if (fark === 1) return 'Dün';
  if (fark < 7) return `${fark} gün önce`;
  return gunMetni(gun, bugun);
}

/** Son başvuru: geçmişse null; "Son gün bugün", "Son 3 gün", "Son başvuru 20 Ara". */
export function sonBasvuruEtiketi(deadline: unknown, simdi: Date = new Date()): { metin: string; yakin: boolean } | null {
  const gun = trGunu(deadline);
  const bugun = trGunu(simdi.toISOString());
  if (gun == null || bugun == null) return null;
  const kalan = gun - bugun;
  if (kalan < 0) return null;
  if (kalan === 0) return { metin: 'Son gün bugün', yakin: true };
  if (kalan <= 7) return { metin: `Son ${kalan} gün`, yakin: true };
  return { metin: `Son başvuru ${gunMetni(gun, bugun)}`, yakin: false };
}

/** Sayıyı Türkçe binlik ayırıcıyla yazar (Hermes'te toLocaleString'e güvenmeden): 1234 → "1.234". */
export function sayiMetni(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
