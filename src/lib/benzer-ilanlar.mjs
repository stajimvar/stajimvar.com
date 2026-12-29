/**
 * BENZER İLANLAR (28 Aralık 2026) — yan ayrıntının altındaki en çok üç ilan.
 *
 * ÖLÇÜT: ilanın alanı (`alanIdleri`, sunucuda türetiliyor) ya da metninde
 * açıkça yazan bölümü ortak olanlar; aralarında aynı ildekiler önce, sonra
 * aynı ülkedekiler, sonra en yeniler. İlanın ne alanı ne bölümü biliniyorsa
 * tek ölçüt il. Uyan yoksa boş dönüyor: yalnız şehri tutan başka meslekten
 * bir ilanla yer doldurulmuyor.
 */
import { basvuruKapanisNedeni } from './basvuru-devam.mjs';
import { metindekiBolumler } from './ilan-bolumu.mjs';
import { ilanIli } from './ilan-ili.mjs';
import { istanbulBugun } from './istanbul-bugun.mjs';

export const BENZER_ILAN_SAYISI = 3;

/* Metinden bölüm aramak pahalı; ilan nesnesi değişmedikçe bir kez. */
const bolumBellegi = new WeakMap();
const bolumler = (ilan) => {
  if (!bolumBellegi.has(ilan)) bolumBellegi.set(ilan, metindekiBolumler(ilan));
  return bolumBellegi.get(ilan);
};
const kesisir = (a, b) => a.some((x) => b.includes(x));
const zaman = (ilan) => new Date(ilan.postedAt ?? 0).getTime() || 0;

/**
 * @template {{ id: string, alanIdleri?: string[], countryCode?: string, postedAt?: string }} T
 * @param {T} ilan
 * @param {readonly T[]} adaylar
 * @param {{ adet?: number, bugun?: string }} [secenek]
 * @returns {T[]}
 */
export function benzerIlanlar(ilan, adaylar, { adet = BENZER_ILAN_SAYISI, bugun = istanbulBugun() } = {}) {
  const alanlar = ilan.alanIdleri ?? [];
  const bolum = bolumler(ilan);
  const il = ilanIli(ilan);
  const gorulen = new Set([ilan.id]);
  const uygun = [];
  for (const a of adaylar) {
    if (gorulen.has(a.id)) continue;
    gorulen.add(a.id);
    if (basvuruKapanisNedeni(a, bugun) || a.sourceStatus === 'kapali') continue;
    const ayniIl = il !== null && ilanIli(a) === il;
    const uyuyor =
      alanlar.length || bolum.length
        ? kesisir(alanlar, a.alanIdleri ?? []) || (bolum.length > 0 && kesisir(bolum, bolumler(a)))
        : ayniIl;
    if (!uyuyor) continue;
    const ayniUlke = Boolean(ilan.countryCode) && a.countryCode === ilan.countryCode;
    uygun.push({ a, yer: ayniIl ? 0 : ayniUlke ? 1 : 2 });
  }
  return uygun
    .sort((x, y) => x.yer - y.yer || zaman(y.a) - zaman(x.a) || (x.a.id < y.a.id ? 1 : -1))
    .slice(0, adet)
    .map((x) => x.a);
}
