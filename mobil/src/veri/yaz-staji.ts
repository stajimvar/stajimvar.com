/**
 * YAZ STAJI EKRANININ VERİSİ (25 Aralık 2026) — web /staj-ilanlari/yaz-staji
 *
 * Hangi ilanın yaz stajı sayıldığı ve yıl ortak modülden (seo/yaz-staji.mjs).
 * Sıra, süzgeç ve seçenekler web'de sehir-ilanlari.mjs ve yaz-staji-suzgec.mjs
 * içinde; ikisi de Hermes'te olmayan Intl.DisplayNames'e zincirli olduğu için
 * burada ince kopyası var. Ayrışırsa __tests__/yaz-staji.test.ts düşer: aynı
 * liste web işlevleriyle de işlenip karşılaştırılıyor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { alanaUyuyorMu, baslikYillari, ilanIli, istanbulBugun, yazStajiIlaniMi, yazStajiYili, yilYazanSayisi } from '../ortak/ortak';
import { aciklanmisCalisma } from './karar-seridi';

export const YAZ_ILAN_SECIMI =
  'id,title,city,il,ilce,country_code,work_type,origin,alan_idleri,posted_at,created_at,updated_at,application_deadline,status,companies(name,logo_url,verified)';

export type YazIlani = {
  id: string;
  title: string;
  city: string | null;
  il: string | null;
  ilce?: string | null;
  country_code: string | null;
  work_type: string | null;
  origin: string | null;
  alan_idleri: string[] | null;
  posted_at: string | null;
  created_at: string | null;
  application_deadline: string | null;
  status?: string;
  companies: { name: string | null; logo_url: string | null; verified: boolean | null } | null;
};
export type YazAlani = { id: string; ad: string };
export type YazVerisi = { ilanlar: YazIlani[]; alanlar: YazAlani[]; yil: number };
export type YazSuzgeci = { calisma: string[]; sehir: string; alan: string };
export const BOS_YAZ_SUZGECI: YazSuzgeci = { calisma: [], sehir: '', alan: '' };
export type YazSirasi = 'onerilen' | 'yeni' | 'basvuru';

const sade = (t: unknown) => String(t || '').trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');
const gun = (t: unknown) => String(t ?? '').slice(0, 10);

/** Son başvurusu yakın olan önce, tarihsiz sonda; eşitlikte en yeni. */
function sirala(a: YazIlani, b: YazIlani): number {
  const ta = gun(a.application_deadline);
  const tb = gun(b.application_deadline);
  if (ta !== tb) return !ta ? 1 : !tb ? -1 : ta.localeCompare(tb);
  const t = (i: YazIlani) => String(i.posted_at ?? i.created_at ?? '');
  return t(b).localeCompare(t(a)) || String(a.id).localeCompare(String(b.id));
}

/** Açık yaz stajı ilanları; tekrar yok, şirketler sırayla (tek şirket ilk ekranı doldurmasın). */
export function yazIlanlari(satirlar: YazIlani[], bugun: string = istanbulBugun()): YazIlani[] {
  const yil = yazStajiYili(bugun);
  const gorulen = new Set<string>();
  const gruplar = new Map<string, YazIlani[]>();
  let adet = 0;
  for (const i of [...satirlar].sort(sirala)) {
    if (!i?.id || !String(i.title || '').trim()) continue;
    if (i.status !== undefined && i.status !== 'published') continue;
    const son = gun(i.application_deadline);
    if (/^\d{4}-\d{2}-\d{2}$/.test(son) && son < bugun) continue;
    if (!yazStajiIlaniMi(i, yil)) continue;
    const imza = `${sade(i.companies?.name)}|${sade(i.title)}`;
    if (gorulen.has(i.id) || gorulen.has(imza)) continue;
    gorulen.add(i.id).add(imza);
    const sirket = sade(i.companies?.name) || i.id;
    const grup = gruplar.get(sirket);
    if (grup) grup.push(i);
    else gruplar.set(sirket, [i]);
    adet++;
  }
  const kuyruklar = [...gruplar.values()];
  const sonuc: YazIlani[] = [];
  for (let n = 0; sonuc.length < adet; n++) for (const k of kuyruklar) if (k[n]) sonuc.push(k[n]);
  return sonuc;
}

/** Üç sayı da listeden: açık ilan, şirket, başlığında hedef yılı yazan. */
export const yazSayilari = (liste: YazIlani[], yil: number): Array<[number, string]> => [
  [liste.length, 'açık ilan'],
  [new Set(liste.map((i) => sade(i.companies?.name)).filter(Boolean)).size, 'şirket'],
  [yilYazanSayisi(liste, yil), `${yil} yaz dönemi`],
];

const BELIRTILMEMIS = 'belirtilmemis';
const CALISMA: Array<[string, string]> = [['On-site', 'Ofisten'], ['Remote', 'Uzaktan'], ['Hybrid', 'Hibrit'], [BELIRTILMEMIS, 'Belirtilmemiş']];
export const yazCalismasi = (i: YazIlani) => aciklanmisCalisma({ workType: i.work_type, origin: i.origin });
const calismaAnahtari = (i: YazIlani) => yazCalismasi(i) ?? BELIRTILMEMIS;
const sehirAdi = (i: YazIlani) => (ilanIli(i) as string | null) || String(i.city ?? '').trim();

export function yazSuz(liste: YazIlani[], s: YazSuzgeci): YazIlani[] {
  return liste.filter(
    (i) =>
      (!s.calisma.length || s.calisma.includes(calismaAnahtari(i))) &&
      (!s.sehir || sehirAdi(i) === s.sehir) &&
      alanaUyuyorMu(i.alan_idleri, s.alan ? [s.alan] : []),
  );
}

export function yazSecenekleri(liste: YazIlani[], alanlar: YazAlani[]) {
  const say = (al: (i: YazIlani) => string[]) => {
    const m = new Map<string, number>();
    for (const i of liste) for (const k of al(i)) if (k) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const calisma = say((i) => [calismaAnahtari(i)]);
  const alan = say((i) => i.alan_idleri ?? []);
  return {
    calisma: CALISMA.filter(([k]) => calisma.has(k)).map(([id, ad]) => ({ id, ad, adet: calisma.get(id)! })),
    sehirler: [...say((i) => [sehirAdi(i)])].map(([id, adet]) => ({ id, ad: id, adet })).sort((a, b) => b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr')),
    alanlar: alanlar.filter((a) => alan.has(a.id)).map((a) => ({ id: a.id, ad: a.ad, adet: alan.get(a.id)! })),
    alansiz: liste.filter((i) => !i.alan_idleri?.length).length,
  };
}

const SIRALAR = { yeni: { ad: 'En yeni', alan: 'posted_at', yon: -1 }, basvuru: { ad: 'Son başvurusu yaklaşan', alan: 'application_deadline', yon: 1 } } as const;

/** Varsayılanın adı "En yeni" değil: liste şirketleri sırayla dolaşıyor. Tarihi olmayan ölçüt sunulmuyor. */
export const yazSiralamalari = (liste: YazIlani[]): Array<{ id: YazSirasi; ad: string }> => [
  { id: 'onerilen', ad: 'Önerilen' },
  ...(['yeni', 'basvuru'] as const).filter((id) => liste.some((i) => i[SIRALAR[id].alan])).map((id) => ({ id, ad: SIRALAR[id].ad })),
];

export function yazSirala(liste: YazIlani[], sira: YazSirasi): YazIlani[] {
  if (sira === 'onerilen') return liste;
  const { alan, yon } = SIRALAR[sira];
  return [...liste].sort((a, b) => {
    const ta = gun(a[alan]);
    const tb = gun(b[alan]);
    return ta === tb ? 0 : !ta ? 1 : !tb ? -1 : ta.localeCompare(tb) * yon;
  });
}

export const yazYiliYaziyor = (i: YazIlani, yil: number) => (baslikYillari(i.title) as number[]).includes(yil);

export async function yazVerisiniOku(istemci: SupabaseClient): Promise<YazVerisi> {
  const [ilan, alan] = await Promise.all([
    istemci.from('listings').select(YAZ_ILAN_SECIMI).eq('status', 'published'),
    istemci.from('sectors').select('id,ad').eq('aktif', true).order('sira', { ascending: true }),
  ]);
  if (ilan.error) throw new Error(ilan.error.message);
  const bugun = istanbulBugun();
  return {
    ilanlar: yazIlanlari((ilan.data ?? []) as unknown as YazIlani[], bugun),
    /* Alan adları gelmezse liste yine açılıyor; yalnız o süzgeç çizilmiyor. */
    alanlar: alan.error ? [] : ((alan.data ?? []) as YazAlani[]),
    yil: yazStajiYili(bugun),
  };
}
