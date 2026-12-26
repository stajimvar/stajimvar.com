import { TR_ILLERI } from './il-bul.mjs';

/**
 * ANA SAYFA — ŞİRKET ÇEŞİTLİLİĞİ VE İL SEÇENEKLERİ (30 Kasım 2026)
 *
 * Ana sayfadaki ayrı arama formu kaldırıldı (kullanıcı isteği): bölüm,
 * şehir, zorunlu/gönüllü ve dönem süzgeç panelinde. Adres sözleşmesi
 * (`?city=&bolum=&zorunlu=&gonullu=&donem=`) aynen çalışıyor; sunucu
 * o adreste listeyi süzüyor (lib/seo/kenar-arama).
 *
 * SIRA HİLESİ YOK: kartların sırası katalogun sırası (en yeni). Burada
 * yalnız aynı şirketin üçüncü ve sonraki kartı ana sayfadan çıkıyor;
 * hiçbir ilan öne alınmıyor, hiçbir şirket ayrıcalık görmüyor. Çıkan
 * ilanlar /staj-ilanlari'de ve şirket sayfasında duruyor.
 */

export const ANASAYFA_SIRKET_BASINA_KART = 2;

/** İlanın şirket anahtarı: önce kimlik, yoksa ad (iki yazımda da). */
export function sirketAnahtari(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  const kimlik = i.company_id ?? i.companyId ?? null;
  if (kimlik) return `k:${kimlik}`;
  const ad = String(i.companies?.name ?? i.companyName ?? '').trim().toLocaleLowerCase('tr');
  return ad ? `a:${ad}` : null;
}

/**
 * Sırayı bozmadan şirket başına en fazla `enFazla` kayıt bırakır.
 * Şirketi bilinmeyen kayıt sınıra girmez (kendi başına sayılır).
 * @template T
 * @param {T[]} kayitlar
 * @param {number} enFazla
 * @param {(k: T) => unknown} [ilanOf] kayıt sarmalıysa içindeki ilan
 * @returns {T[]}
 */
export function sirketBasinaSinirla(kayitlar, enFazla = ANASAYFA_SIRKET_BASINA_KART, ilanOf = (k) => k) {
  const sayac = new Map();
  const sonuc = [];
  for (const k of Array.isArray(kayitlar) ? kayitlar : []) {
    const anahtar = sirketAnahtari(ilanOf(k));
    if (anahtar) {
      const n = sayac.get(anahtar) ?? 0;
      if (n >= enFazla) continue;
      sayac.set(anahtar, n + 1);
    }
    sonuc.push(k);
  }
  return sonuc;
}

/**
 * Hiçbir kaydı atmadan şirketleri yayar: her şirketin 1. ve 2. kaydı ilk
 * turda, 3. ve 4. kaydı ikinci turda… Tur içinde sıra korunur. "Senin için
 * seçtiklerimiz" tüm uygun ilanları listeliyor (16 Aralık 2026); aynı
 * şirketin onlarca ilanı ilk sıraları doldurmasın diye.
 * @template T
 * @param {T[]} kayitlar
 * @param {number} [turBasina]
 * @param {(k: T) => unknown} [ilanOf]
 * @returns {T[]}
 */
export function sirketBasinaYay(kayitlar, turBasina = ANASAYFA_SIRKET_BASINA_KART, ilanOf = (k) => k) {
  const sayac = new Map();
  const turlu = (Array.isArray(kayitlar) ? kayitlar : []).map((k, i) => {
    const anahtar = sirketAnahtari(ilanOf(k));
    let tur = 0;
    if (anahtar) {
      const n = sayac.get(anahtar) ?? 0;
      sayac.set(anahtar, n + 1);
      tur = Math.floor(n / turBasina);
    }
    return { k, i, tur };
  });
  turlu.sort((a, b) => a.tur - b.tur || a.i - b.i);
  return turlu.map((x) => x.k);
}

/*
  81 İL (30 Kasım 2026): şehir kutusu yalnız ilanı olan illeri gösteriyordu;
  Konya seçilemiyordu. Artık hepsi duruyor: ilanı olanlar sayısıyla önce,
  olmayanlar ayrı grupta alfabetik. İlanı olmayan il seçilince liste "Bu
  ilde kariyer sayfasında açık ilan yok." diyor — ilan uydurulmuyor.
*/
export const IL_YOK_CUMLESI = 'Bu ilde kariyer sayfasında açık ilan yok.';

/**
 * @param {Array<{ il: string, adet: number }>} sayilar ilanı olan iller
 * @returns {{ ilanli: Array<{ il: string, adet: number }>, ilansiz: string[] }}
 */
export function ilSecenekleri(sayilar) {
  const adet = new Map((Array.isArray(sayilar) ? sayilar : []).filter((x) => x?.adet > 0).map((x) => [x.il, x.adet]));
  const ilanli = [...adet.entries()]
    .filter(([il]) => TR_ILLERI.includes(il))
    .map(([il, n]) => ({ il, adet: n }))
    .sort((a, b) => b.adet - a.adet || a.il.localeCompare(b.il, 'tr'));
  const ilansiz = TR_ILLERI.filter((il) => !adet.has(il)).sort((a, b) => a.localeCompare(b, 'tr'));
  return { ilanli, ilansiz };
}
