/**
 * İLANDA YAZANLAR (web src/lib/karar-seridi.mjs) — NEDEN BURADA İKİNCİ KOPYA
 *
 * Web dosyası dil ve ülke adını Intl.DisplayNames'ten alıyor; Hermes'te yok
 * ve ortak kapı testi (tests/mobil-ortak-moduller) o dosyayı bu yüzden
 * reddediyor. Kural burada aynı, adlar sabit tablodan. İkisi ayrışırsa
 * __tests__/ilan-ayrintisi.test.ts düşer: aynı ilanlar iki işleve de verilip
 * sonuç karşılaştırılıyor.
 */
import { konumCoz } from '../ortak/ortak';
import { ULKE_ADLARI } from './ilan-bicimi';

export const KAYNAKTA_YOK = 'kaynakta yok';
export type SeritSatiri = { etiket: string; deger: string; yok: boolean };

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/* Tabloda olmayan dilin kodu yazılır: "kaynakta yok" demek yanlış olurdu. */
export const DIL_ADLARI: Record<string, string> = {
  tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca', it: 'İtalyanca', nl: 'Felemenkçe',
  pt: 'Portekizce', pl: 'Lehçe', ja: 'Japonca', ko: 'Korece', zh: 'Çince', ar: 'Arapça', ru: 'Rusça', sv: 'İsveççe', az: 'Azerbaycan dili',
};

type Ilan = {
  workType?: string | null;
  origin?: string | null;
  countryCode?: string | null;
  city?: string | null;
  applicationDeadline?: string | null;
  originalLanguage?: string | null;
  stipend?: { isPaid?: boolean | null; amountText?: string | null } | null;
};

/** 'On-site' veritabanı varsayılanı; yalnız şirketin kendi formunda seçtiği ilanda bilgi sayılır. */
export function aciklanmisCalisma(ilan: { workType?: string | null; origin?: string | null }): 'Remote' | 'Hybrid' | 'On-site' | null {
  const b = ilan.workType;
  if (b === 'Remote' || b === 'Hybrid') return b;
  return b === 'On-site' && ilan.origin === 'employer_posted' ? b : null;
}

export const CALISMA_ADI = { Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'İş yerinde' } as const;

function tarih(ham: string | null | undefined): string | null {
  const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ham ?? '').slice(0, 10));
  return p ? `${Number(p[3])} ${AYLAR[Number(p[2]) - 1]} ${p[1]}` : null;
}

export function kararSeridi(i: Ilan): SeritSatiri[] {
  const satir = (etiket: string, deger: string | null): SeritSatiri => ({ etiket, deger: deger || KAYNAKTA_YOK, yok: !deger });
  const ulke = String(i.countryCode ?? '').trim().toUpperCase();
  let sehir: string | null = null;
  if (/^[A-Z]{2}$/.test(ulke) && ulke !== 'TR') {
    const ham = String(i.city ?? '').trim();
    const ad = ULKE_ADLARI[ulke] ?? ulke;
    sehir = ham ? `${ham}, ${ad}` : ad;
  } else {
    const k = konumCoz({ city: i.city, country_code: ulke || null }) as { il?: string | null; ilce?: string | null };
    if (k.il) sehir = k.ilce ? `${k.ilce}, ${k.il}` : k.il;
  }
  const calisma = aciklanmisCalisma(i);
  const dil = String(i.originalLanguage ?? '').trim().toLowerCase();
  const odenir = i.stipend?.isPaid ?? null;
  return [
    satir('Son başvuru', tarih(i.applicationDeadline)),
    satir('Şehir', sehir),
    satir('Çalışma şekli', calisma ? CALISMA_ADI[calisma] : null),
    satir('Dil', /^[a-z]{2}$/.test(dil) ? DIL_ADLARI[dil] ?? dil.toUpperCase() : null),
    satir('Ücret', odenir === true ? String(i.stipend?.amountText ?? '').trim() || 'Ücretli' : odenir === false ? 'Ücretsiz' : null),
  ];
}
