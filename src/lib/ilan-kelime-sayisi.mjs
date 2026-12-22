/**
 * İLAN KELİME SAYISI — TEK KURAL (22 Aralık 2026)
 *
 * İki yerde aynı sayım kullanılıyor:
 *
 *   SEO     50 kelimenin altındaki ilan `noindex` alıyor ve haritaya
 *           girmiyor (lib/seo/ilan-sayfasi → ilanInceMi, 24 Kasım 2026).
 *   Form    Şirket 50 kelimenin altında iş tanımıyla ilan kaydedemiyor
 *           (lib/ilan-formu → ilanSorunlari). Kullanıcı isteği, 22 Aralık
 *           2026: "bundan sonra da ilan girerken 50 harf sınırı koyarız".
 *           HARF değil KELİME seçildi: 50 harf (~7 kelime) ilanı dizine
 *           sokmazdı; sorun ince ilan, ölçüsü de kelime.
 *
 * Sunucudaki yayın kontrolü aynı sayımı yapıyor (göç 20270401010000,
 * `ilan_kelime_sayisi` / `ilan_kelime_en_az`). Eşik değişirse üçü birden
 * değişmeli; tests/ilan-en-az-kelime.test.mjs bunu tarıyor.
 *
 * Sayılan metin: açıklama + sorumluluklar + aranan beceriler; HTML
 * etiketleri ve varlıklar atılıyor, boşlukla ayrılan her parça bir kelime.
 */
import { duzMetin } from './seo/metin.mjs';

export const INCE_ILAN_ESIGI = 50;

const dizi = (d) => (Array.isArray(d) ? d.map((x) => duzMetin(x)).filter(Boolean) : []);

/** Düz bir metnin kelime sayısı (etiket ve varlıklar atılmış). */
export function metinKelimeSayisi(metin) {
  return duzMetin(metin || '').split(/\s+/).filter(Boolean).length;
}

export function ilanKelimeSayisi(ilan) {
  const metin = [ilan?.description, ...dizi(ilan?.responsibilities), ...dizi(ilan?.required_skills)]
    .map((x) => duzMetin(x || ''))
    .join(' ');
  return metin.split(/\s+/).filter(Boolean).length;
}

export const ilanInceMi = (ilan) => ilanKelimeSayisi(ilan) < INCE_ILAN_ESIGI;
