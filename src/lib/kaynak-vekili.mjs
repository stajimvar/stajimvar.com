/**
 * KAYNAK VEKİLİ — İZİN LİSTESİ VE KİMLİK (19 Aralık 2026)
 *
 * Neden var: ilan tarayıcısı GitHub Actions'ta çalışıyor. Workday
 * (*.myworkdayjobs.com), Workable ve Novartis GitHub'ın sunucu
 * adreslerinden gelen isteklere 429/403 veriyor; aynı sayfalar başka
 * adresten 200 dönüyor (18 Aralık'ta ölçüldü). Bu kaynaklara giden
 * istekler sitenin Cloudflare işlevi (functions/api/kaynak-vekili.ts)
 * üzerinden çıkıyor.
 *
 * Açık vekil DEĞİL:
 *   · yalnız aşağıdaki alan adları, yalnız https, yalnız 443;
 *   · yalnız gizli anahtarla (KAYNAK_VEKIL_ANAHTARI, sabit zamanlı karşılaştırma);
 *   · yalnız GET ve POST; gövde ve yanıt boyutu sınırlı.
 * Saf modül: işlev ve testler (tests/kaynak-vekili.test.mjs) aynı kuralı kullanıyor.
 */

/** Vekil üzerinden çağrılabilecek alan adları. */
const IZINLI = [
  /^[a-z0-9-]+\.wd\d+\.myworkdayjobs\.com$/,
  /^jobs\.workable\.com$/,
  /^apply\.workable\.com$/,
  /^www\.novartis\.com$/,
  /^www\.novartis\.com\.tr$/,
];

export const VEKIL_GOVDE_SINIRI = 64 * 1024; // istek gövdesi (Workday arama JSON'u küçük)
export const VEKIL_YANIT_SINIRI = 5 * 1024 * 1024; // yanıt gövdesi
export const VEKIL_ZAMAN_ASIMI_MS = 25_000;

/** Hedef adres vekil üzerinden istenebilir mi? */
export function vekilHedefiIzinli(adres) {
  let u;
  try {
    u = new URL(String(adres));
  } catch {
    return false;
  }
  if (u.protocol !== 'https:') return false;
  if (u.port && u.port !== '443') return false;
  if (u.username || u.password) return false;
  const ana = u.hostname.toLowerCase();
  return IZINLI.some((k) => k.test(ana));
}

/** Sabit zamanlı karşılaştırma: anahtar uzunluğu/öneki zamanlamadan sızmasın. */
export function anahtarEsit(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const kodla = (s) => new TextEncoder().encode(s);
  const x = kodla(a);
  const y = kodla(b);
  let fark = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i += 1) fark |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return fark === 0;
}
