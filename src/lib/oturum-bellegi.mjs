/**
 * OTURUM BELLEĞİ — Topluluk'un son yüklenen hâli (28 Aralık 2026)
 *
 * Sekmeye her basışta sayfa baştan kuruluyor ve her seferinde iskelete
 * dönüyordu. Son görülen veri burada duruyor: sayfa onunla açılıyor,
 * istekler arkada yine gidiyor ve gelen cevap üzerine yazıyor.
 *
 * YALNIZ BELLEKTE. localStorage'a yazılsaydı ortak bilgisayarda çıkış
 * yapan birinin akışı diskte kalırdı. Kayıtların bir sahibi var: başka
 * kullanıcı okuyunca ya da yazınca hepsi siliniyor, çıkışta da
 * (`auth.ts`) siliniyor.
 *
 * BAYAT VERİ: paylaşım, silme, kulüp, bağlantı ve engel işlemleri kendi
 * kayıtlarını `bellektenSil` ile düşürüyor (`queries/sosyal.ts`,
 * `queries/engel.ts`, `queries/mesleki-alan.ts`).
 */
let sahip = null;
const kayitlar = new Map();

export function bellekTemizle() {
  sahip = null;
  kayitlar.clear();
}

function sahibiAyarla(kullaniciId) {
  if (sahip === kullaniciId) return;
  kayitlar.clear();
  sahip = kullaniciId;
}

/** Kayıt yoksa ya da oturum yoksa `undefined`. */
export function bellektenOku(kullaniciId, anahtar) {
  if (!kullaniciId) return undefined;
  sahibiAyarla(kullaniciId);
  return kayitlar.get(anahtar);
}

export function bellegeYaz(kullaniciId, anahtar, deger) {
  if (!kullaniciId) return;
  sahibiAyarla(kullaniciId);
  kayitlar.set(anahtar, deger);
}

/** Verilen önekle başlayan kayıtlar; önek verilmezse hepsi. */
export function bellektenSil(...onekler) {
  if (onekler.length === 0) return kayitlar.clear();
  for (const anahtar of [...kayitlar.keys()]) {
    if (onekler.some((o) => anahtar.startsWith(o))) kayitlar.delete(anahtar);
  }
}
