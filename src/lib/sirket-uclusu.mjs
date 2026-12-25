/**
 * TELEFONDA ŞİRKET ÜÇLÜSÜ (25 Aralık 2026)
 *
 * /staj-ilanlari telefonunda şirketler yana kaymıyor; aynı anda üç şirket
 * duruyor, ok sıradakileri getiriyor ve sonda başa dönüyor.
 *
 * SEÇİLİ ŞİRKET GÖRÜNÜR KALIYOR: ok ilerleyince liste neden dar belli olsun.
 * Hep bir yer boş bırakılıyor; hepsi sabit olsaydı ok hiçbir şey getirmezdi.
 * Kalan seçimler listenin üstündeki "Etkin filtreler" satırında duruyor.
 */
export const UCLU = 3;

/**
 * Şirket adını en fazla iki satıra, uzun satırı en kısa olacak yerden böler.
 *
 * Hap genişliği bu iki satıra göre: tarayıcının kendi kaydırmasında hap ya
 * bütün adı tek satır sanıp genişliyor ya da kelimeyi ortadan bölüyordu.
 *
 * @param {string} ad
 * @returns {string[]}
 */
export function adSatirlari(ad) {
  const kelimeler = ad.trim().split(/\s+/);
  let secilen = [kelimeler.join(' ')];
  /* 8 harfe kadar bölünmüyor: kazancı olmayan kırılma. */
  if (secilen[0].length <= 8) return secilen;
  for (let i = 1; i < kelimeler.length; i += 1) {
    const aday = [kelimeler.slice(0, i).join(' '), kelimeler.slice(i).join(' ')];
    const uzun = (s) => Math.max(...s.map((x) => x.length));
    if (uzun(aday) < uzun(secilen)) secilen = aday;
  }
  return secilen;
}

/**
 * @template {{ ad: string }} T
 * @param {T[]} sirketler
 * @param {string[]} secili
 * @param {number} baslangic
 * @param {number} [adet] Ekrana sığan hap sayısı; uzun adlarda ikiye iniyor.
 * @returns {{ gorunen: T[], sonraki: number, okVar: boolean }}
 */
export function sirketUclusu(sirketler, secili, baslangic, adet = UCLU) {
  const sabit = sirketler.filter((s) => secili.includes(s.ad)).slice(0, adet - 1);
  const havuz = sirketler.filter((s) => !sabit.includes(s));
  const adim = adet - sabit.length;
  /* Liste daralıp başlangıç boşa düşerse başa dönülüyor. */
  const bas = baslangic < havuz.length ? baslangic : 0;
  const pencere = [...sabit, ...havuz.slice(bas, bas + adim)];
  return {
    /* Listedeki sıra korunuyor: dokunulan hap yerinden oynamıyor. */
    gorunen: sirketler.filter((s) => pencere.includes(s)),
    sonraki: bas + adim < havuz.length ? bas + adim : 0,
    okVar: havuz.length > adim,
  };
}
