/**
 * FIRSATLAR EKRANININ SÜZGECİ — web OpportunitiesPage'in ince kopyası.
 * Kural sayfanın içinde (bileşen), ayrı modül değil; parçaları (kategori,
 * yurt dışı ölçütü, arama, sıralama, kalan gün) ortak modüllerden.
 * "Bana uygun" yok: web de yalnız doğrulanmış kısıtı olan kayıt varken
 * çiziyor ve öyle kayıt bugün yok.
 */
import { daysUntilDeadline, FIRSAT_KATEGORILERI, firsatAramaEslesiyor, firsatKategorisi, firsatSirala, yurtDisiFirsatMi } from '../ortak/ortak';
import type { Firsat } from './firsat';

export type FirsatSuzgeci = {
  query: string;
  kategori: string;
  kaynak: '' | 'kyk' | 'diger';
  sehir: string;
  bolge: '' | 'turkiye' | 'yurtdisi';
  mod: '' | 'yuz-yuze' | 'cevrim-ici';
  sonGun: '' | '7' | '30';
  kaydedilen: boolean;
  arsiv: boolean;
  siralama: '' | 'yeni' | 'son-tarih';
};

export const BOS_SUZGEC: FirsatSuzgeci = {
  query: '', kategori: '', kaynak: '', sehir: '', bolge: '', mod: '', sonGun: '', kaydedilen: false, arsiv: false, siralama: '',
};

/* Tekil adlar web KATEGORI_TEKIL_ADLARI; renkler Tailwind 4'ün 100/700 (amber 800) tonları. */
export const KATEGORI_GORUNUMU: Record<string, { tekil: string; simge: 'kep' | 'briefcase' | 'kupa' | 'calendar'; zemin: string; metin: string; ton: string }> = {
  burslar: { tekil: 'Burs', simge: 'kep', zemin: '#EDE9FE', metin: '#7008E7', ton: '#F5F3FF' },
  programlar: { tekil: 'Program', simge: 'briefcase', zemin: '#DBEAFE', metin: '#1447E6', ton: '#EFF6FF' },
  yarismalar: { tekil: 'Yarışma', simge: 'kupa', zemin: '#FEF3C6', metin: '#963C00', ton: '#FFFBEB' },
  'kariyer-etkinlikleri': { tekil: 'Etkinlik', simge: 'calendar', zemin: '#D0FAE5', metin: '#007A55', ton: '#ECFDF5' },
};

/* Uygulamanın eski kategori adresleri (/firsatlar/kyk…): paylaşılmış bağlantı aynı listeyi açsın. */
const ESKI_KATEGORI: Record<string, Partial<FirsatSuzgeci>> = {
  kyk: { kategori: 'burslar', kaynak: 'kyk' },
  'diger-burslar': { kategori: 'burslar', kaynak: 'diger' },
  'destek-genclik': { kategori: 'programlar' },
  'yurt-disi': { bolge: 'yurtdisi' },
};

/** Adresteki kategori → süzgeç; tanınmayan değer süzgeçsiz liste. */
export function adresSuzgeci(kategori: unknown): Partial<FirsatSuzgeci> {
  const k = String(kategori ?? '');
  if ((FIRSAT_KATEGORILERI as string[]).includes(k)) return { kategori: k };
  return ESKI_KATEGORI[k] ?? {};
}

const kucult = (m: string) => m.toLocaleLowerCase('tr-TR').trim();
const burs = (f: Firsat) => firsatKategorisi(f.opportunityType) === 'burslar';

export function kategoriAdetleri(firsatlar: Firsat[]): { id: string; adet: number }[] {
  return (FIRSAT_KATEGORILERI as string[])
    .map((id) => ({ id, adet: firsatlar.filter((f) => firsatKategorisi(f.opportunityType) === id).length }))
    .filter((k) => k.adet > 0);
}

export function firsatlariSuz(firsatlar: Firsat[], s: FirsatSuzgeci, kayitliMi: (id: string) => boolean, simdi = new Date()) {
  const taban = firsatlar.filter((f) => {
    if (s.kaydedilen && !kayitliMi(f.id)) return false;
    if (s.sonGun) {
      const gun = f.applicationDeadline ? (daysUntilDeadline(f.applicationDeadline, simdi) as number | null) : null;
      if (gun == null || gun > Number(s.sonGun)) return false;
    }
    if (s.sehir.trim() && ![...f.cities, ...f.countries].some((yer) => kucult(yer).includes(kucult(s.sehir)))) return false;
    if (s.bolge && (s.bolge === 'yurtdisi') !== yurtDisiFirsatMi(f)) return false;
    if (s.mod && f.eventMode !== 'hybrid' && f.eventMode !== (s.mod === 'yuz-yuze' ? 'in_person' : 'online')) return false;
    return !s.query || firsatAramaEslesiyor(f, s.query);
  });
  const burslar = taban.filter(burs);
  const kyk = burslar.filter((f) => f.opportunityType === 'kyk').length;
  const liste = taban.filter(
    (f) =>
      (!s.kategori || firsatKategorisi(f.opportunityType) === s.kategori) &&
      (!s.kaynak || (s.kaynak === 'kyk') === (f.opportunityType === 'kyk')),
  );
  return {
    liste: firsatSirala(liste, { ogrenci: null, mod: s.siralama }) as Firsat[],
    kaynak: { kyk, diger: burslar.length - kyk },
  };
}

/** Panelde açık süzgeç sayısı (rozet). Arama, sıralama ve kategori ekranda görünüyor; arşiv daraltma değil. */
export const panelSayisi = (s: FirsatSuzgeci) => [s.kaynak, s.sehir.trim(), s.bolge, s.mod, s.sonGun, s.kaydedilen].filter(Boolean).length;

/** Konum satırı: yalnız veriden, en çok iki yer ve "+N"; yoksa satır yok. */
export function konumMetni(f: Firsat): string | null {
  const yerler = (f.cities.length ? f.cities : f.countries).map((y) => y.trim()).filter(Boolean);
  if (!yerler.length) return null;
  return yerler.length > 2 ? `${yerler.slice(0, 2).join(', ')} +${yerler.length - 2}` : yerler.join(', ');
}
