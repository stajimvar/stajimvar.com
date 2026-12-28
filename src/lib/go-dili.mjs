/**
 * "GO" SÖZÜ BİR PROGRAMLAMA DİLİ Mİ?
 *
 * "Go", İngilizce gündelik bir fiil: "whatever avenue you go down",
 * "go-to-market", "go the extra mile". 28 Aralık 2026'da yayındaki 19
 * ilanda "Go (Golang)" becerisi vardı; IN-VR'ın iş geliştirme ilanı da
 * bunlardan biriydi. Düz alt dize araması daha da geniş: "Google" ve
 * "kategori" de "go" içeriyor.
 *
 * Bu yüzden tek başına "go" yetmiyor. Kanıt şunlardan biri:
 *   - "Golang" sözü,
 *   - dil olduğunu söyleyen bir komşu ("Go programming", "Go dili"),
 *   - başka programlama dilleriyle aynı sayım ("Java, Go, and Scala"),
 *   - beceri satırı ("Diller: Go", "Go - Beginner level", tek başına "• Go").
 * Sayım ve satırda büyük harfli "Go" aranıyor: dil adı öyle yazılıyor,
 * fiil cümle ortasında küçük.
 */
const DIL =
  '(?:Python|Java|JavaScript|Javascript|TypeScript|Rust|C\\+\\+|C#|C|Kotlin|Ruby|PHP|Scala|Swift|Elixir|Perl|Node(?:\\.js)?)';
/* Sayım ayırıcısı: virgül (Japonca "、" dâhil), eğik çizgi, dik çizgi, "and/or/ve/veya". */
const AYIRICI = '\\s*(?:(?:[,、/|•·]|&)\\s*(?:and|or|ve|veya)?|\\b(?:and|or|ve|veya|ya da)\\b)\\s*';
/* "Go-to-market" ve "Google" değil: sözcük burada bitiyor. */
const GO = '(?<![\\p{L}\\p{N}_-])Go(?![\\p{L}\\p{N}_-])';

const KALIPLAR = [
  /(?<![\p{L}\p{N}])golang(?![\p{L}\p{N}])/iu,
  /(?<![\p{L}\p{N}_-])go[ -]?(?:programming|programlama|language|lang|dili|dilinde|diliyle|developer|geliştirici|backend|microservices?|mikroservis)(?![\p{L}\p{N}])/iu,
  new RegExp(`(?<![\\p{L}\\p{N}])${DIL}${AYIRICI}${GO}`, 'u'),
  new RegExp(`${GO}${AYIRICI}${DIL}(?![\\p{L}\\p{N}])`, 'u'),
  new RegExp(`(?:languages?|diller|dilleri|skills|beceriler|yetenekler)[^:\\n]{0,20}:[^\\n]*${GO}`, 'iu'),
  new RegExp(`${GO}\\s*[-–:(]\\s*(?:beginner|basic|intermediate|advanced|temel|başlangıç|orta|ileri)`, 'iu'),
  /^[ \t]*[-•*▪]?[ \t]*Go[ \t]*$/mu,
];

/** @param {string | null | undefined} metin */
export function goDiliGeciyorMu(metin) {
  const m = metin ?? '';
  return KALIPLAR.some((k) => k.test(m));
}
