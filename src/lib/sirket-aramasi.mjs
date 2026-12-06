import { katla } from './il-bul.mjs';
import { kisaltmaylaBasliyor, sirketAdiEslesiyor } from './sirket-takma-adlari.mjs';

/**
 * ARAMADA ŞİRKET PROFİLLERİ (30 Kasım 2026)
 *
 * Arama yalnız ilanlarda arıyordu: ilanı olmayan bir şirketin (ör. sitede
 * profil açmış STEMXR) adını yazan öğrenci "Bu filtrelere uygun ilan
 * bulunamadı" görüyor, şirketin profiline ulaşamıyordu. Aranan metin şirket
 * adında geçiyorsa şirket ayrıca listeleniyor. Türkçe harf farkı yok
 * sayılıyor ("yazilim" = "Yazılım"). Adı aramayla başlayan şirketler önce.
 */
export const SIRKET_ARAMA_EN_AZ = 2;
export const SIRKET_ARAMA_EN_FAZLA = 5;

/**
 * @param {Array<{ name: string, slug: string }>} sirketler
 * @param {string} sorgu
 */
export function sirketEslesmeleri(sirketler, sorgu, enFazla = SIRKET_ARAMA_EN_FAZLA) {
  const s = katla(String(sorgu ?? '')).replace(/\s+/g, ' ');
  if (s.length < SIRKET_ARAMA_EN_AZ || !Array.isArray(sirketler)) return [];
  const bulunan = [];
  for (const x of sirketler) {
    if (!x?.slug || !x?.name) continue;
    const ad = katla(x.name).replace(/\s+/g, ' ');
    const yer = ad.indexOf(s);
    if (yer >= 0) bulunan.push({ x, bas: yer === 0 || ad[yer - 1] === ' ' ? 0 : 1 });
    /* Kısaltma ("P&G" → Procter & Gamble), lib/sirket-takma-adlari. */
    else if (sirketAdiEslesiyor(ad, s)) bulunan.push({ x, bas: kisaltmaylaBasliyor(ad, s) ? 0 : 1 });
  }
  return bulunan
    .sort((a, b) => a.bas - b.bas || a.x.name.localeCompare(b.x.name, 'tr'))
    .slice(0, enFazla)
    .map((b) => b.x);
}
