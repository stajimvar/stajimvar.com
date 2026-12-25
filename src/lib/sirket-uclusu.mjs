/**
 * TELEFONDA ŞİRKET ÜÇLÜSÜ (25 Aralık 2026)
 *
 * /staj-ilanlari telefonunda şirketler yana kaymıyor; aynı anda üç şirket
 * duruyor, ok sıradakileri getiriyor ve sonda başa dönüyor.
 *
 * SEÇİLİ ŞİRKET GÖRÜNÜR KALIYOR: ok ilerleyince liste neden dar belli olsun.
 * En fazla ikisi sabitleniyor; üçü de sabit olsaydı ok hiçbir şey getirmezdi.
 * Kalan seçimler listenin üstündeki "Etkin filtreler" satırında duruyor.
 */
export const UCLU = 3;
const EN_FAZLA_SABIT = UCLU - 1;

/**
 * @template {{ ad: string }} T
 * @param {T[]} sirketler
 * @param {string[]} secili
 * @param {number} baslangic
 * @returns {{ gorunen: T[], sonraki: number, okVar: boolean }}
 */
export function sirketUclusu(sirketler, secili, baslangic) {
  const sabit = sirketler.filter((s) => secili.includes(s.ad)).slice(0, EN_FAZLA_SABIT);
  const havuz = sirketler.filter((s) => !sabit.includes(s));
  const adim = UCLU - sabit.length;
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
