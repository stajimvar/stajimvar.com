/**
 * YOL HER ZAMAN BU SİTEDE KALIR (29 Aralık 2026)
 *
 * `stajimvar.com//kotu.com/` adresinde `location.pathname` "//kotu.com/";
 * tarayıcı bunu protokolsüz TAM adres sayıyor. `location.replace` ile başka
 * siteye gidilir, `history.replaceState` hata verip ekranı düşürür. Yol
 * köke eklenerek yazılınca ikisi de olmuyor.
 *
 * @param {string} yol `pathname + search + hash`
 * @param {string} [koken]
 */
export function ayniKokenAdresi(yol, koken = window.location.origin) {
  return koken + yol;
}

/**
 * Taze belge adresi: `sv` damgası yenileniyor, sorgu ve hash duruyor.
 * index.html · kurtar aynı işi yapıyor (o betik modül içe aktaramıyor).
 *
 * @param {string} href
 * @param {number} zaman
 */
export function tazeAdres(href, zaman) {
  const u = new URL(href);
  u.searchParams.set('sv', String(zaman));
  return u.href;
}
