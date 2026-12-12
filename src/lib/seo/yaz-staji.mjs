import { stajIlanlariYili } from './staj-ilanlari-basligi.mjs';

/**
 * YAZ STAJI İLANLARI — /staj-ilanlari/yaz-staji (12 Aralık 2026)
 *
 * "yaz stajı ilanları 2027" araması için. Şehir sayfalarının altyapısıyla
 * çiziliyor (sehir-ilanlari.mjs: ön render, kenarda canlı veri, uygulama).
 *
 * SEÇİM YALNIZ İLAN BAŞLIĞINDAN: veritabanındaki `term` alanı 2026
 * değerlerinde kalmış ve ilanların neredeyse hepsinde "All Year". Dönemi
 * söyleyen tek güvenilir yer kaynağın kendi başlığı. Ölçüldü (12 Aralık
 * 2026): başlığında "yaz" ya da "summer" geçen 166 açık Türkiye ilanının
 * 163'ü "2027" diyor (Baykar 141, Fergani 12, P&G 9, DSİ 1).
 *
 *   - "yaz" / "summer" ayrı kelime olmalı: "Yazılım Geliştirme Stajyeri"
 *     yaz stajı değil.
 *   - Başlık bir yıl yazıyorsa o yıl hedef yıl olmalı: bitmiş bir yazın
 *     ilanı ("2026 Yaz Dönemi") bu sayfaya girmiyor. Yıl yazmayan yaz
 *     stajı ilanı giriyor; sayfa metni kaçının yıl yazdığını ayrıca söylüyor.
 *
 * HEDEF YIL: /staj-ilanlari ile aynı kural (stajIlanlariYili): Eylülden
 * itibaren gelecek yaz. Elle güncellenmesi unutulan bir "2027" kalmıyor.
 */

const YAZ_KELIMESI = /(^|[^\p{L}])(yaz|summer)(?![\p{L}])/iu;
const YIL = /(?<!\d)(20\d\d)(?!\d)/g;

export const yazStajiYili = (bugun) => stajIlanlariYili(bugun ? new Date(`${String(bugun).slice(0, 10)}T12:00:00Z`) : new Date());

/** Başlıkta yazan yıllar (tekrarsız). */
export function baslikYillari(baslik) {
  return [...new Set([...String(baslik || '').matchAll(YIL)].map((m) => Number(m[1])))];
}

/** İlan bu yazın (hedef yıl) yaz stajı ilanı mı? */
export function yazStajiIlaniMi(ilan, yil) {
  const baslik = String(ilan?.title || '');
  if (!YAZ_KELIMESI.test(baslik)) return false;
  const yillar = baslikYillari(baslik);
  return yillar.length === 0 || yillar.includes(yil);
}

/** Başlığında hedef yılı açıkça yazan ilan sayısı (metinde "x tanesi 2027 diyor"). */
export function yilYazanSayisi(ilanlar, yil) {
  return (Array.isArray(ilanlar) ? ilanlar : []).filter((i) => baslikYillari(i?.title).includes(yil)).length;
}
