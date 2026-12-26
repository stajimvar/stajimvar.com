/**
 * İLANLAR KARTI VE SÜZME — SAF KURALLAR (25 Aralık 2026)
 *
 * Web InternshipCard'ın telefon hapları ve MatchedInternshipsView'in şirket
 * sırası, bölge ve "Senin İçin" süzmesi. Eşikler ve ölçüler ortak modüllerde;
 * burada yalnız mobil ilan özetine uygulanıyorlar.
 */
import {
  calismaEtiketi,
  COGRAFYA,
  ilanCografyasi,
  ilanKarsilastirici,
  ilanKonumEtiketi,
  sonBasvuruDurumu,
  uygunlukOlcer,
  VARSAYILAN_SIRALAMA,
  type SiralamaDegeri,
  type StudentProfile,
} from '../ortak/ortak';
import { aciklanmisCalisma } from './karar-seridi';
import { ULKE_ADLARI } from './ilan-bicimi';
import type { IlanOzeti } from './katalog';

export type Bolge = 'tumu' | 'turkiye' | 'yurtdisi';
export const BOLGELER: Array<{ id: Bolge; etiket: string }> = [
  { id: 'tumu', etiket: 'Tümü' },
  { id: 'turkiye', etiket: 'Türkiye' },
  { id: 'yurtdisi', etiket: 'Yurtdışı' },
];
export const bolgeMi = (d: unknown): d is Bolge => d === 'tumu' || d === 'turkiye' || d === 'yurtdisi';

/** Web kartındaki konum: il (varsa ilçe); yurt dışında şehir + ülke adı. */
export function kartKonumu(ilan: IlanOzeti): string {
  const cografya = ilanCografyasi(ilan.ham);
  const kod = (ilan.ham.countryCode ?? '').toUpperCase();
  const ulke = cografya === COGRAFYA.YURTDISI && kod && kod !== 'TR' ? ULKE_ADLARI[kod] ?? kod : null;
  const parcalar = [ilanKonumEtiketi(ilan.ham), ulke].filter((x): x is string => Boolean(x));
  return [...new Set(parcalar)].join(', ');
}

export type KartHapi = { simge: 'map-pin' | 'briefcase' | 'layers' | 'calendar'; metin: string };

/** Boş alan hap üretmez; sıra web'deki gibi konum, çalışma, tür, son başvuru. */
export function kartHaplari(ilan: IlanOzeti, simdi?: Date): KartHapi[] {
  const son = sonBasvuruDurumu(ilan.ham.applicationDeadline, simdi)?.metin;
  const haplar: Array<{ simge: KartHapi['simge']; metin: string | null }> = [
    { simge: 'map-pin', metin: kartKonumu(ilan) },
    { simge: 'briefcase', metin: calismaEtiketi(aciklanmisCalisma(ilan.ham)) },
    { simge: 'layers', metin: ilan.tip },
    { simge: 'calendar', metin: son ? `Son başvuru: ${son}` : null },
  ];
  return haplar.filter((h): h is KartHapi => Boolean(h.metin));
}

export type SeritSirketi = { ad: string; logo: string | null; adet: number; yeni: boolean };
const GUN_MS = 86400000;

/** Şirket şeridi: son 24 saatte ilanı olan önce, sonra çok ilanlı, sonra ad (web seritSirketleri). */
export function seritSirketleri(ilanlar: IlanOzeti[], simdi = Date.now()): SeritSirketi[] {
  const harita = new Map<string, SeritSirketi>();
  for (const i of ilanlar) {
    const ad = i.ham.companyName?.trim();
    if (!ad) continue;
    const s = harita.get(ad) ?? { ad, logo: null, adet: 0, yeni: false };
    s.adet += 1;
    s.logo ??= i.logo;
    if (simdi - Date.parse(i.ham.postedAt) <= GUN_MS) s.yeni = true;
    harita.set(ad, s);
  }
  return [...harita.values()].sort((a, b) => Number(b.yeni) - Number(a.yeni) || b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr'));
}

/** Sunucu Yurtdışı'nı ayırmıyor; Türkiye zaten sunucuda süzülmüş geliyor. */
export const bolgedekiler = (ilanlar: IlanOzeti[], bolge: Bolge): IlanOzeti[] =>
  bolge === 'yurtdisi' ? ilanlar.filter((i) => ilanCografyasi(i.ham) === COGRAFYA.YURTDISI) : ilanlar;

export type Suzgec = { bolge: Bolge; sirketler: string[]; siralama: SiralamaDegeri; ogrenci: StudentProfile | null };

/**
 * Listeyi süzer ve dizer. `ogrenci` doluysa "Senin İçin" açık: bölüme ya da
 * şehre uymayan (kademe 3) düşer, "En yeni" yerine uygunluk sırası geçer.
 * Sıralama "En yeni" iken sunucunun sırası korunur.
 */
export function ilanlariSuz(ilanlar: IlanOzeti[], { bolge, sirketler, siralama, ogrenci }: Suzgec): IlanOzeti[] {
  let liste = bolgedekiler(ilanlar, bolge);
  if (sirketler.length > 0) liste = liste.filter((i) => sirketler.includes(i.ham.companyName?.trim() ?? ''));
  if (ogrenci) {
    const olc = uygunlukOlcer(ogrenci);
    const olculen = liste.flatMap((ilan) => {
      const o = olc?.(ilan.ham);
      return o && o.kademe < 3 ? [{ ilan, ...o }] : [];
    });
    if (siralama === VARSAYILAN_SIRALAMA) olculen.sort((a, b) => a.kademe - b.kademe || b.skor - a.skor);
    liste = olculen.map((x) => x.ilan);
  }
  if (siralama === VARSAYILAN_SIRALAMA) return liste;
  const kiyasla = ilanKarsilastirici(siralama);
  return [...liste].sort((a, b) => kiyasla(a.ham, b.ham));
}

/** Profilde ne bölüm ne şehir varsa "sana uygun" denemez (web'deki aynı kural). */
export const uygunlukOlculebilir = (ogrenci: StudentProfile): boolean => uygunlukOlcer(ogrenci) !== null;
