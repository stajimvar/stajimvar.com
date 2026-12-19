/**
 * UYGUNSUZ AD SÜZGECİ (19 Aralık 2026)
 *
 * Küfürlü ad/soyad/görünen ad/kullanıcı adıyla kayıt yapılıyordu (yönetim
 * panelinde görüldü). Sunucudaki `public.uygunsuz_ad_mi` aynı kuralı
 * uyguluyor ve son söz sahibi; buradaki kopya yalnız kullanıcıya kaydetmeden
 * önce Türkçe bir sebep göstermek için. İki taraf aynı örneklerle sınanıyor
 * (tests/uygunsuz-ad.test.mjs, supabase/tests/uygunsuz-ad.test.sql).
 *
 * KURAL
 *   · Küçük harfe indirilir (I→ı, İ→i), rakam/simge benzetmeleri harfe
 *     çevrilir (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s), ş ç ğ ü ö → s c g u o.
 *     "ı" bilerek "i"ye çevrilmiyor: "sık", "sıkı" masum, "sik" değil.
 *   · Harf dışı her şeyle kelimelere bölünür; tekrarlanan harf teke iner
 *     ("yaaarrak" → "yarak").
 *   · Kelime bir kök ile BAŞLIYORSA ya da yasak kelimenin kendisiyse
 *     uygunsuz. Birkaç uzun ve masum anlamı olmayan kök kelimenin içinde de
 *     aranıyor ("alisiktir").
 *   · Bilinen masum başlangıçlar dışarıda: "sikke" (→ "sike"), "Sikandar".
 *
 * Canlıdaki bütün adlarla denendi (19 Aralık 2026): yalnız küfürlü test
 * hesabı yakalandı, gerçek kullanıcıda eşleşme yok. Liste 19 Aralık akşamı
 * genişledi ("Pala BABA Domal" geçmişti), sonra çok genişledi ("sakso",
 * cinsel ifadeler, hakaretler, İngilizce küfürler); her seferinde canlıdaki
 * kişi ve şirket adlarıyla denendi, yanlış eşleşme yok.
 */

export const UYGUNSUZ_AD_MESAJI = 'Bu ad kullanılamıyor. Lütfen gerçek adını yaz.';

const ONEK = /^(sik|amcık|amcik|aminak|amınak|orospu|orosbu|oruspu|yarak|dalyarak|yavsak|tasak|kahpe|kaltak|pezevenk|gavat|ibne|gotver|gotlek|surtuk|fahise|fuck|bitch|whore|fagot|porno|domal|kancık|kancik|serefsiz|dangalak|gerizekal|amını|ananı|bacını|kerhane|sapık|yarram|pezeveng|kaltag|gotos|godos|osur|sakso|porn|vajina|vagina|klitoris|dildo|orgazm|mastur|mastır|azgın|azgin|deyus|kevase|yarag|sokarı|sokari|amına|avrad|sulalen|hasik|lavuk|lavug|namussuz|ahlaksız|ahlaksiz|zekal|beyinsiz|idiot|idiyot|pussy|slut|ashole|bastard|retard|penis|terorist|otuzbir)/;
const TAM = new Set(['amk', 'amq', 'pust', 'pic', 'got', 'cunt', 'niga', 'niger', 'nigers', 'oc', 'aq', 'mk', 'sg', 'skm', 'am', 'bok', 'boktan', 'salak', 'aptal', 'ezik', 'sex', 'seks', 'anal', 'meme', 'memeler', 'popo', 'pezo', 'kıc', 'keko', 'zenci', 'embesil', 'moron', 'ahmak', 'enayi', 'hıyar', 'shit', 'shity', 'tits', 'bobs', 'horny', 'milf', 'sexy', 'seksi', 'nazi', 'hitler', 'kasar', 'gotu', 'gotun']);
const ICINDE = /(orospu|orosbu|siktir|amcık|amcik|pezevenk|aminakoy|amınakoy|fuck|dalyarak|yavsak|penis|vajina|domal|porno|pussy|bitch|whore|kerhane|gotveren|serefsiz|pezeveng)/;
const MASUM = /^(sike|sikand|saksofon)/;

const KAYNAK = '013457@$şçğüöâîû';
const HEDEF = 'oieastasscguoaiu';

/** @param {string} metin */
function normalize(metin) {
  let s = String(metin ?? '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr-TR');
  let cikti = '';
  for (const h of s) {
    const i = KAYNAK.indexOf(h);
    cikti += i === -1 ? h : HEDEF[i];
  }
  return cikti;
}

/**
 * @param {unknown} metin
 * @returns {boolean}
 */
export function uygunsuzAdMi(metin) {
  const f = normalize(String(metin ?? ''));
  if (ICINDE.test(f)) return true;
  for (const ham of f.split(/[^a-zıöüçşğ]+/)) {
    if (!ham) continue;
    const kelime = ham.replace(/(.)\1+/g, '$1');
    if (MASUM.test(kelime)) continue;
    if (ONEK.test(kelime) || TAM.has(kelime)) return true;
  }
  return false;
}
