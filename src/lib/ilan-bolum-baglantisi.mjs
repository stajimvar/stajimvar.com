import { metindekiBolumler } from './ilan-bolumu.mjs';
import { BOLUM_ADLARI } from '../data/bolum-adlari.mjs';

/**
 * İLAN SAYFASINDAN BÖLÜM SAYFASINA BAĞLANTI (30 Kasım 2026)
 *
 * Bölüm sayfaları Google'da 50–80. sırada; 334 ilan sayfasının hiçbiri
 * onlara bağlantı vermiyordu. İlan metninde bölüm adı AÇIKÇA geçiyorsa
 * (lib/ilan-bolumu metindekiBolumler — başlıktan alan tahmini değil) o
 * bölümün sayfasına bağlantı veriliyor. Bölüm yazmayan ilanda blok yok.
 * Ön render/kenar (lib/seo/ilan-sayfasi) ve React (ListingPage) aynı
 * işlevi çağırıyor.
 */
const ADLAR = new Map(BOLUM_ADLARI);
export const ILAN_BOLUM_BAGLANTISI_EN_FAZLA = 4;

/**
 * @param {{ title?: string, description?: string, department?: string }} ilan
 * @returns {Array<{ yol: string, ad: string }>}
 */
export function ilanBolumBaglantilari(ilan) {
  return metindekiBolumler(ilan)
    .filter((slug) => ADLAR.has(slug))
    .slice(0, ILAN_BOLUM_BAGLANTISI_EN_FAZLA)
    .map((slug) => ({ yol: `/bolum/${slug}`, ad: ADLAR.get(slug) }));
}
