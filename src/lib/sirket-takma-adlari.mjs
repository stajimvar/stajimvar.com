/**
 * ŞİRKET KISALTMALARI VE TAKMA ADLARI (6 Aralık 2026)
 *
 * Öğrenci "P&G" yazıyordu, şirket "Procter & Gamble" adıyla kayıtlı
 * olduğu için ne ilan ne şirket çıkıyordu. Aramada şirket adının yanında
 * kısaltması da aranıyor:
 *   - adında "&" olan şirketin baş harfleri: "Procter & Gamble" → "p&g", "pg"
 *   - açık tablo (TAKMA_ADLAR): kısaltmanın adın harflerinden çıkmadığı durumlar
 * Sorguda "&" çevresindeki boşluk yok sayılıyor ("p & g" = "p&g").
 * Harf katlama çağırandan geliyor (Türkçe harf farkı yok sayılıyor).
 */

/*
  Anahtar: katlanmış şirket adı. Değer: ek aranabilir adlar (katlanmış).
  Map, düz nesne değil: şirket adını işveren yazıyor ve "constructor" gibi
  bir ad nesnenin prototipinden işlev döndürüp aramayı çökertirdi.
*/
const TAKMA_ADLAR = new Map([
  ['procter & gamble', ['p&g', 'pg', 'procter and gamble']],
  ['turkiye is bankasi', ['isbank', 'is bankasi']],
  ['turkiye is kurumu (iskur)', ['iskur']],
  /* 10 Aralık 2026 arama testi: "THY", "Turkish Airlines", "Peak Games", "AYM" bulunmuyordu. */
  ['turk hava yollari', ['thy', 'turkish airlines']],
  ['peak', ['peak games']],
  ['anayasa mahkemesi', ['aym']],
]);

/** Sorguyu kısaltma karşılaştırmasına hazırlar: "&" çevresi boşluksuz. */
export function sorguyuSadelestir(katlanmisSorgu) {
  return String(katlanmisSorgu ?? '').replace(/\s*&\s*/g, '&').replace(/\s+/g, ' ').trim();
}

/**
 * Katlanmış şirket adı için aranabilir biçimler (adın kendisi dahil).
 * @param {string} katlanmisAd
 * @returns {string[]}
 */
export function aranabilirAdlar(katlanmisAd) {
  const ad = String(katlanmisAd ?? '').replace(/\s+/g, ' ').trim();
  if (!ad) return [];
  const sonuc = new Set([ad, ad.replace(/\s*&\s*/g, '&')]);
  if (ad.includes('&')) {
    const parcalar = ad.split('&').map((p) => p.trim()).filter(Boolean);
    if (parcalar.length >= 2) {
      /* Her parçanın ilk kelimesinin baş harfi: "procter & gamble" → p, g. */
      const harfler = parcalar.map((p) => p.split(' ')[0][0]).filter(Boolean);
      if (harfler.length === parcalar.length) {
        sonuc.add(harfler.join('&'));
        sonuc.add(harfler.join(''));
      }
    }
  }
  for (const t of TAKMA_ADLAR.get(ad) ?? []) sonuc.add(t);
  return [...sonuc];
}

/** Şirket adı, sorguyu (ya da kısaltmasını) içeriyor mu? İkisi de katlanmış. */
export function sirketAdiEslesiyor(katlanmisAd, katlanmisSorgu) {
  const q = sorguyuSadelestir(katlanmisSorgu);
  if (!q) return false;
  return aranabilirAdlar(katlanmisAd).some((a) => a.includes(q) || a.replace(/\s*&\s*/g, '&').includes(q));
}

/** Kısaltmayla tam eşleşme mi (sıralamada "başlıyor" sayılsın diye). */
export function kisaltmaylaBasliyor(katlanmisAd, katlanmisSorgu) {
  const q = sorguyuSadelestir(katlanmisSorgu);
  return aranabilirAdlar(katlanmisAd).slice(1).some((a) => a.startsWith(q));
}
