/**
 * WEB ADRESİ → UYGULAMA HEDEFİ (25 Aralık 2026)
 *
 * Pano, banner, duyuru ve takvim satırlarının adresleri web'in ortak
 * modüllerinden geliyor (/staj-ilanlari, /firsatlar?kategori=…). Uygulamada
 * karşılığı olan ekran açılıyor; olmayan (araçlar, bağlantı yönetimi)
 * stajimvar.com'da: yakın duran başka bir listeye götürmek düğmede yazandan
 * farklı bir şey göstermek olurdu.
 */
import { SITE_ADRESI } from './ilan-bicimi';

export type Hedef = { tur: 'ilanlar' } | { tur: 'sekme'; yol: string } | { tur: 'yigin'; yol: string } | { tur: 'web'; adres: string };

export function uygulamaHedefi(href: string): Hedef {
  const [yol, sorgu = ''] = href.split('?');
  /* Rehberlerin "Açık staj ilanlarını gör" adımı web ana sayfasına bağlı; webde liste orada, burada İlanlar'da. */
  if (yol === '/staj-ilanlari' || yol === '/') return { tur: 'ilanlar' };
  if (yol === '/staj-ilanlari/yaz-staji') return { tur: 'yigin', yol: '/yaz-staji' };
  if (yol === '/rehber') return { tur: 'sekme', yol: sorgu ? `/rehber?${sorgu}` : '/rehber' };
  if (yol === '/agim') return { tur: 'sekme', yol: '/topluluk' };
  if (yol === '/topluluklar') return { tur: 'yigin', yol: '/topluluklar' };
  const kulup = /^\/topluluklar\/([^/]+)$/.exec(yol);
  if (kulup) return { tur: 'yigin', yol: `/kulup/${kulup[1]}` };
  if (yol === '/burslar') return { tur: 'yigin', yol: '/firsatlar?kategori=burslar' };
  if (yol === '/yurtdisi-firsatlari') return { tur: 'yigin', yol: '/firsatlar?kategori=yurt-disi' };
  if (yol === '/firsatlar') {
    const kategori = /(?:^|&)kategori=([a-z-]+)/.exec(sorgu)?.[1] ?? '';
    return { tur: 'yigin', yol: kategori ? `/firsatlar?kategori=${kategori}` : '/firsatlar' };
  }
  const firsat = /^\/firsatlar\/([^/]+)$/.exec(yol);
  if (firsat) return { tur: 'yigin', yol: `/firsat/${firsat[1]}` };
  if (/^\/(ilan|rehber)\/[^/]+$/.test(yol)) return { tur: 'yigin', yol };
  return { tur: 'web', adres: `${SITE_ADRESI}${href}` };
}
