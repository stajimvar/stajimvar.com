import { ROTA_PARCALARI } from '../rota-parcalari.mjs';

/* Statik içe aktarma; dinamik `import("./x.js")` parantezli olduğu için eşleşmiyor. */
const STATIK = /\b(?:from|import)\s*["']\.\/([^"']+\.js)["']/g;

/**
 * Rota → indirilecek dosyalar; ana pakette zaten olanlar listede yok.
 *
 * @param {string[]} dosyalar  dist/assets içindeki adlar
 * @param {(ad: string) => string} oku
 * @param {string[]} ilkler  HTML'deki giriş dosyası ve önyüklemeleri
 */
export function rotaDosyalari(dosyalar, oku, ilkler) {
  const agac = (ad, gorulen) => {
    if (gorulen.has(ad)) return gorulen;
    gorulen.add(ad);
    for (const [, alt] of oku(ad).matchAll(STATIK)) agac(alt, gorulen);
    return gorulen;
  };
  const giris = new Set();
  for (const ad of ilkler) agac(ad, giris);
  const bul = (modul) => {
    const ad = dosyalar.find((d) => d.startsWith(`${modul}-`) && d.length === modul.length + 12 && d.endsWith('.js'));
    /* Parça ana pakete geri dönmüş ya da adı değişmiş: önyükleme sessizce kaybolmasın. */
    if (!ad) throw new Error(`rota parçası bulunamadı: ${modul}`);
    return ad;
  };
  return ROTA_PARCALARI.map(({ desen, moduller }) => ({
    desen,
    dosyalar: [...new Set(moduller.flatMap((m) => [...agac(bul(m), new Set())]))].filter((d) => !giris.has(d)),
  }));
}

/**
 * Oturumu olan ziyaretçide supabase istemcisi çizimden önce bekleniyor
 * (lib/supabase); o da burada, ana paketle birlikte isteniyor.
 */
export function rotaBetigi(rotalar, istemciDosyalari) {
  const gom = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const veri = gom(rotalar.map((r) => [r.desen, r.dosyalar]));
  return (
    '<script>(function(){var l=[];' +
    `${veri}.forEach(function(r){if(new RegExp(r[0]).test(location.pathname))l=l.concat(r[1])});` +
    `try{if(Object.keys(localStorage).some(function(a){return a.indexOf('sb-')===0}))l=l.concat(${gom(istemciDosyalari)})}catch(e){}` +
    "l.forEach(function(d){var e=document.createElement('link');e.rel='modulepreload';e.crossOrigin='';e.href='/assets/'+d;document.head.appendChild(e)})" +
    '})()</script>'
  );
}
