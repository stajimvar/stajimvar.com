/**
 * İLANLAR SÜZGEÇ PANELİ — SAF KURALLAR (25 Aralık 2026)
 *
 * Web MatchedInternshipsView · `gecer` ile aynı koşullar, aynı ortak
 * modüllerden. Bölge, şirket, arama ve sıralama ekranda zaten var ve burada
 * yeniden yazılmıyor (ilan-karti.ts). Seçenek sayıları web'deki gibi öteki
 * süzgeçler uygulanmışken, o süzgeç gevşetilerek (`atla`) sayılıyor; katalog
 * tamamen yüklendikten sonra kesinleşiyor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  acikDonem,
  alanaUyuyorMu,
  alanSecenekleri,
  aramaEslesiyorMu,
  BOLUM_ADLARI,
  bolumeGoreAyir,
  bolumeGoreSirala,
  bolumunAlani,
  bugunIstanbul,
  COGRAFYA,
  filtreleriDogrula,
  ilanCografyasi,
  ilanIli,
  ilSecenekleri,
  VARSAYILAN_SIRALAMA,
  type SiralamaDegeri,
} from '../ortak/ortak';
import { ULKE_ADLARI } from './ilan-bicimi';
import type { IlanOzeti } from './katalog';

export type PanelSecimi = {
  bolum: string;
  alanlar: string[];
  /** 'all', il adı ya da 'diger' (ili belli olmayan). Yalnız Türkiye'de. */
  il: string;
  /** 'all' ya da ülke kodu. Türkiye dışında. */
  ulke: string;
  calisma: string[];
  tipler: string[];
  gun: 'all' | '1' | '3' | '7' | '30';
  zorunlu: boolean;
  gonullu: boolean;
  ucretli: boolean;
  donem: string;
};
export const BOS_SECIM: PanelSecimi = {
  bolum: '', alanlar: [], il: 'all', ulke: 'all', calisma: [], tipler: [], gun: 'all', zorunlu: false, gonullu: false, ucretli: false, donem: '',
};

export const CALISMA_SECENEKLERI = [
  { id: 'On-site', etiket: 'İş yerinde' },
  { id: 'Remote', etiket: 'Uzaktan' },
  { id: 'Hybrid', etiket: 'Hibrit' },
];
export const TIP_SECENEKLERI = [
  { id: 'staj', etiket: 'Staj' },
  { id: 'part_time', etiket: 'Part-time' },
  { id: 'tam_zamanli', etiket: 'Tam zamanlı' },
  { id: 'uzun_donem', etiket: 'Uzun dönem staj' },
  { id: 'mt', etiket: 'Yönetici adayı (MT)' },
  { id: 'trainee', etiket: 'Trainee' },
  { id: 'erken_kariyer', etiket: 'Erken kariyer' },
  { id: 'siniflandirilmadi', etiket: 'Sınıflandırılmadı' },
];
export const TARIH_SECENEKLERI: Array<{ id: PanelSecimi['gun']; etiket: string }> = [
  { id: 'all', etiket: 'Tümü' },
  { id: '1', etiket: 'Son 24 saat' },
  { id: '3', etiket: 'Son 3 gün' },
  { id: '7', etiket: 'Son 7 gün' },
  { id: '30', etiket: 'Son 30 gün' },
];
export const BOLUM_SECENEKLERI = (BOLUM_ADLARI as Array<[string, string]>)
  .map(([id, etiket]) => ({ id, etiket }))
  .sort((a, b) => a.etiket.localeCompare(b.etiket, 'tr'));

/** Panelde kaç seçim var; şirketler ekranda tutulduğu için ayrı veriliyor. */
export const acikSuzgecSayisi = (p: PanelSecimi, sirketler: string[]): number =>
  Number(p.bolum !== '') + p.alanlar.length + Number(p.il !== 'all') + Number(p.ulke !== 'all') + p.calisma.length + p.tipler.length +
  Number(p.gun !== 'all') + Number(p.zorunlu) + Number(p.gonullu) + Number(p.ucretli) + Number(p.donem !== '') + sirketler.length;

export type Atla = 'bolum' | 'alan' | 'konum' | 'calisma' | 'tip' | 'ozellik' | 'donem' | 'sirket' | null;

/* İl metinden çözülüyor; panel her seçimde bütün kataloğu sayıyor. İlan nesnesi değişmediği sürece bir kez. */
const iller = new WeakMap<object, string | null>();
const ili = (ilan: IlanOzeti): string | null => {
  let il = iller.get(ilan.ham);
  if (il === undefined) iller.set(ilan.ham, (il = ilanIli(ilan.ham) as string | null));
  return il ?? null;
};
const tipi = (ilan: IlanOzeti): string => ilan.ham.ilanTipi ?? 'siniflandirilmadi';

export function panelSuz(ilanlar: IlanOzeti[], p: PanelSecimi, sirketler: string[] = [], atla: Atla = null): IlanOzeti[] {
  const ozellik = atla !== 'ozellik';
  const f = filtreleriDogrula({
    country: atla === 'konum' ? 'all' : p.ulke,
    city: atla === 'konum' || p.il === 'diger' ? 'all' : p.il,
    workTypes: atla === 'calisma' ? [] : p.calisma,
    postedWithinDays: p.gun === 'all' ? null : Number(p.gun),
    mandatory: ozellik && p.zorunlu,
    voluntary: ozellik && p.gonullu,
    departments: p.bolum && atla !== 'bolum' ? [p.bolum] : [],
  });
  const bugun = bugunIstanbul();
  return ilanlar.filter(
    (i) =>
      (atla === 'sirket' || !sirketler.length || sirketler.includes(i.ham.companyName?.trim() ?? '')) &&
      (atla === 'tip' || !p.tipler.length || p.tipler.includes(tipi(i))) &&
      (atla === 'alan' || alanaUyuyorMu(i.ham.alanIdleri ?? [], p.alanlar)) &&
      (atla === 'donem' || !p.donem || acikDonem(i.ham, bugun) === p.donem) &&
      (atla === 'konum' || p.il !== 'diger' || ili(i) === null) &&
      /*
        Ücret ortak kuralın `pay` alanından geçmiyor: ilaniNormalize ücreti
        düz `is_paid`ten okuyor, bizdeki ilan nesnesinde `stipend.isPaid`;
        oradan sorulsa ücretli ilan da elenirdi. null (kaynak söylemiyor) girmez.
      */
      (!ozellik || !p.ucretli || i.ham.stipend.isPaid === true) &&
      aramaEslesiyorMu(i.aranabilir, f),
  );
}

/** Bölüm seçiliyse: alanı tutan önce (yalnız "En yeni"de), bölüm yazmayanlar ayrı başlıkta sonda. */
export function bolumeGoreDiz(ilanlar: IlanOzeti[], bolum: string, siralama: SiralamaDegeri): { liste: IlanOzeti[]; bolumsuzIlk: string | null } {
  if (!bolum) return { liste: ilanlar, bolumsuzIlk: null };
  const al = (i: IlanOzeti) => i.ham;
  const sirali = siralama === VARSAYILAN_SIRALAMA ? (bolumeGoreSirala(ilanlar, bolumunAlani(bolum), al) as IlanOzeti[]) : ilanlar;
  const { eslesen, bolumsuz } = bolumeGoreAyir(sirali, [bolum], al) as { eslesen: IlanOzeti[]; bolumsuz: IlanOzeti[] };
  return { liste: [...eslesen, ...bolumsuz], bolumsuzIlk: bolumsuz[0]?.id ?? null };
}

export type Secenek = { id: string; etiket: string; adet?: number };
export type Sektor = { id: string; slug: string; ad: string };
export type PanelSecenekleri = {
  alanlar: Secenek[];
  iller: Secenek[];
  ilansizIller: string[];
  ulkeler: Secenek[];
  calisma: Secenek[];
  tipler: Secenek[];
  ozellikler: Array<Secenek & { id: 'zorunlu' | 'gonullu' | 'ucretli' }>;
  donemler: Secenek[];
  sirketler: Secenek[];
};

function say(anahtarlar: Array<string | null | undefined>): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of anahtarlar) if (a) m.set(a, (m.get(a) ?? 0) + 1);
  return m;
}
const adetSirasi = (a: Secenek, b: Secenek) => (b.adet ?? 0) - (a.adet ?? 0) || a.etiket.localeCompare(b.etiket, 'tr');

/** İlanı olmayan seçenek çizilmiyor; seçili olan duruyor ki kaldırılabilsin (web kuralı). */
export function panelSecenekleri(ilanlar: IlanOzeti[], p: PanelSecimi, sirketler: string[], sektorler: Sektor[]): PanelSecenekleri {
  const kalan = (atla: Atla) => panelSuz(ilanlar, p, sirketler, atla);
  const sabit = (liste: Secenek[], sayim: Map<string, number>, secili: string[]) =>
    liste.map((x) => ({ ...x, adet: sayim.get(x.id) ?? 0 })).filter((x) => x.adet > 0 || secili.includes(x.id));
  const gorunen = (sayim: Map<string, number>, secili: string[], ad: (id: string) => string = (id) => id) =>
    [...new Set([...sayim.keys(), ...secili])].map((id) => ({ id, etiket: ad(id), adet: sayim.get(id) ?? 0 })).sort(adetSirasi);

  const konumlu = kalan('konum');
  const turkiyede = konumlu.filter((i) => ilanCografyasi(i.ham) === COGRAFYA.TURKIYE);
  const ilSayim = say(turkiyede.map(ili));
  const belirsiz = turkiyede.filter((i) => ili(i) === null).length;
  const { ilanli, ilansiz } = ilSecenekleri([...ilSayim].map(([il, adet]) => ({ il, adet }))) as { ilanli: Array<{ il: string; adet: number }>; ilansiz: string[] };
  const ozellikli = kalan('ozellik');
  const bugun = bugunIstanbul();
  const ozellikler = [
    { id: 'zorunlu' as const, etiket: 'Zorunlu staja uygun', adet: ozellikli.filter((i) => i.ham.mandatoryStajAccepted).length },
    { id: 'gonullu' as const, etiket: 'Gönüllü staja uygun', adet: ozellikli.filter((i) => i.ham.voluntaryStajAccepted).length },
    { id: 'ucretli' as const, etiket: 'Ücretli', adet: ozellikli.filter((i) => i.ham.stipend.isPaid).length },
  ];
  return {
    alanlar: (
      alanSecenekleri(sektorler, kalan('alan').flatMap((i) => (i.ham.alanIdleri ?? []).map((alan) => ({ alan, tip: tipi(i), count: 1 }))), p.alanlar) as Array<{ id: string; ad: string; adet: number }>
    ).map((a) => ({ id: a.id, etiket: a.ad, adet: a.adet })),
    iller: [
      ...ilanli.map((x) => ({ id: x.il, etiket: x.il, adet: x.adet })),
      ...(belirsiz > 0 ? [{ id: 'diger', etiket: 'Diğer / belirtilmemiş', adet: belirsiz }] : []),
    ],
    ilansizIller: ilansiz,
    ulkeler: gorunen(say(konumlu.map((i) => i.ham.countryCode?.toUpperCase())), p.ulke === 'all' ? [] : [p.ulke], (k) => ULKE_ADLARI[k] ?? k),
    calisma: sabit(CALISMA_SECENEKLERI, say(kalan('calisma').map((i) => i.ham.workType)), p.calisma),
    tipler: sabit(TIP_SECENEKLERI, say(kalan('tip').map(tipi)), p.tipler),
    ozellikler: ozellikler.filter((x) => x.adet > 0 || p[x.id]),
    donemler: gorunen(say(kalan('donem').map((i) => acikDonem(i.ham, bugun) as string | null)), p.donem ? [p.donem] : []),
    sirketler: gorunen(say(kalan('sirket').map((i) => i.ham.companyName?.trim())), sirketler),
  };
}

/** Alan adları (`sectors`, web fetchAktifAlanlar). Okunamazsa boş: Alan bölümü çizilmez, uydurma ad yok. */
export async function sektorleriOku(istemci: SupabaseClient): Promise<Sektor[]> {
  const { data, error } = await istemci.from('sectors').select('id, slug, ad').eq('aktif', true).order('sira');
  return error || !Array.isArray(data) ? [] : (data as Sektor[]);
}
