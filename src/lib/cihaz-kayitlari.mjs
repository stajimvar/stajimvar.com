import { UYE_GIRISI_ACIK } from './acik-site.mjs';

/**
 * ÜYELİKSİZ KAYDETME (30 Aralık 2026)
 *
 * Üye girişi kapalıyken "Kaydet" ilanın ya da fırsatın yalnız KİMLİĞİNİ
 * ziyaretçinin tarayıcısına yazıyor; sunucuya hiçbir şey gitmiyor.
 * `CIHAZ_SAHIBI`, kaydetme işlevlerinde kullanıcı kimliğinin yerine geçiyor:
 * lib/opportunities bu değeri görünce veritabanına değil buraya bakıyor.
 */
export const CIHAZ_SAHIBI = UYE_GIRISI_ACIK ? null : 'cihaz';

export const KAYITLI_ILAN_ANAHTARI = 'stajimvar:kayitli-ilanlar';
export const KAYITLI_FIRSAT_ANAHTARI = 'stajimvar:kayitli-firsatlar';
export const KAYIT_OLAYI = 'stajimvar:cihaz-kaydi';
/* En eski kayıt önce düşüyor; depo sonsuza kadar büyümesin. */
export const EN_COK_KAYIT = 200;

const varsayilanDepo = () => (typeof window === 'undefined' ? null : window.localStorage);

/** Bozuk değer ya da kapalı depo boş liste sayılıyor. */
export function cihazKayitlari(anahtar, depoAl = varsayilanDepo) {
  try {
    const dizi = JSON.parse(depoAl()?.getItem(anahtar) ?? '[]');
    return Array.isArray(dizi) ? dizi.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Yazılamazsa FIRLATIYOR: çağıran görünümü geri alıyor, kişi kaydettiğini sanmıyor. */
export function cihazKaydiYaz(anahtar, kimlik, ekle, depoAl = varsayilanDepo) {
  const kalan = cihazKayitlari(anahtar, depoAl).filter((x) => x !== kimlik);
  const depo = depoAl();
  if (!depo) throw new Error('Bu tarayıcıda kaydedilemiyor.');
  depo.setItem(anahtar, JSON.stringify((ekle ? [...kalan, kimlik] : kalan).slice(-EN_COK_KAYIT)));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(KAYIT_OLAYI));
}
