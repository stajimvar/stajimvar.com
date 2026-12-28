import * as React from 'react';
import { ANASAYFA_PANOSU } from '../../lib/anasayfa-panosu.mjs';
import { PANO_BOYUTLARI, PANO_TEL, PANO_TEL_MEDYA, panoGorseli } from '../../lib/lcp-gorselleri.mjs';
import { PanoTelefonYazisi } from './PanoTelefonYazisi';

/**
 * Vitrin parçası inerken duran yedek (23 Aralık 2026).
 *
 * Panonun ilk görseli ön render'da ekranda; yedek boş olsaydı görsel React
 * bağlanınca kaybolup vitrinle geri gelirdi. Kutu AnaSayfaVitrini'nin
 * ızgarası ve AnaSayfaPanosu'nun oranıyla aynı. Tam ekran boyu, alt bilgi
 * ilk ekrana girip aşağı fırlamasın diye (telefonda CLS 0,295 ölçülmüştü).
 */
export const AnaSayfaYedegi: React.FC = () => {
  const banner = ANASAYFA_PANOSU[0];
  const g = panoGorseli(banner.id);
  return (
    <div className="min-h-screen" aria-busy="true">
      <div className="grid grid-cols-1 gap-3 pt-3 lg:grid-cols-[minmax(0,3fr)_minmax(300px,1fr)] lg:gap-4 lg:pt-0">
        <a href={banner.href} className={`block aspect-[20/7] overflow-hidden rounded-2xl bg-blue-900 shadow-sm lg:aspect-[3/1] ${PANO_TEL.kutu}`}>
          <picture className={PANO_TEL.gorsel}>
            <source media={PANO_TEL_MEDYA} type="image/avif" srcSet={g.telAvif} />
            <source media={PANO_TEL_MEDYA} srcSet={g.telWebp} />
            <source type="image/avif" srcSet={g.avifSrcset} sizes={PANO_BOYUTLARI} />
            <img
              src={g.webpSrc}
              srcSet={g.webpSrcset}
              sizes={PANO_BOYUTLARI}
              alt={banner.alt}
              width={2000}
              height={667}
              fetchPriority="high"
              decoding="sync"
              className={`h-full w-full object-cover ${PANO_TEL.img}`}
            />
          </picture>
          <PanoTelefonYazisi banner={banner} />
        </a>
      </div>
    </div>
  );
};
