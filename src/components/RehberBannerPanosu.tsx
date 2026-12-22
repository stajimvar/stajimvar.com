import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { rehberBannerGorseli } from '../lib/lcp-gorselleri.mjs';
import { gosterilecekBannerlar, PANO_ARALIGI } from '../lib/rehber-bannerlari.mjs';
import { icTiklama } from './RehberYolculugu';
import { usePanoKaydirma } from './usePanoKaydirma';

/**
 * Rehber sayfasının üstündeki dönüşümlü pano (19 Aralık 2026).
 *
 * - 6 sn'de bir yumuşak (opaklık) geçiş; fare üstündeyken ya da klavye
 *   odağı içerideyken duruyor; "hareketi azalt" tercihinde hiç dönmüyor.
 * - Noktalar ve önceki/sonraki düğmeleriyle elle değiştirilebiliyor.
 * - İnce şerit (19 Aralık 2026, kullanıcı referansı): sm ve üstünde 4,5:1
 *   (yazı bloğuna göre ortalanmış kırpım), telefonda görselin tamamı 3:1;
 *   altındaki rehberler ilk ekrana giriyor. Metin görselin içinde.
 * - Görünmeyen bannerlar odak sırasından ve ekran okuyucudan çıkıyor.
 * Liste ve kurallar src/lib/rehber-bannerlari.mjs.
 */
export const RehberBannerPanosu: React.FC<{ onNavigate?: (yol: string) => void }> = ({ onNavigate }) => {
  const bannerlar = React.useMemo(() => gosterilecekBannerlar(), []);
  const [sira, setSira] = React.useState(0);
  const [durdu, setDurdu] = React.useState(false);
  /*
    SIRADAKİ BANNERLAR İLKİNDEN SONRA (23 Aralık 2026): beşi birden
    istenince yavaş ağda ilk banner'ın hattını paylaşıyorlardı. İlk görsel
    inince (ya da gelmezse, veya elle geçilince) hepsi isteniyor; ilk
    otomatik geçişe kadar inmeleri için o andan PANO_ARALIGI var.
  */
  const [digerleri, setDigerleri] = React.useState(false);
  const adet = bannerlar.length;

  React.useEffect(() => {
    if (adet < 2 || durdu || !digerleri) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    /* Her değişimde (elle seçim dahil) sayaç baştan: seçilen banner tam süre kalsın. */
    const zamanlayici = window.setTimeout(() => setSira((s) => (s + 1) % adet), PANO_ARALIGI);
    return () => window.clearTimeout(zamanlayici);
  }, [adet, durdu, sira, digerleri]);

  if (adet === 0) return null;
  const git = (yeni: number) => {
    setDigerleri(true);
    setSira(((yeni % adet) + adet) % adet);
  };
  const kaydirma = usePanoKaydirma((yon) => {
    setDigerleri(true);
    setSira((s) => (((s + yon) % adet) + adet) % adet);
  });

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Öne çıkan fırsatlar"
      data-testid="rehber-banner-panosu"
      onMouseEnter={() => setDurdu(true)}
      onMouseLeave={() => setDurdu(false)}
      /* Yalnız klavye odağı durduruyor: fareyle noktaya tıklayınca odak düğmede
         kalıyor ve pano bir daha dönmüyordu. */
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches?.(':focus-visible')) setDurdu(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDurdu(false);
      }}
      {...kaydirma}
      className="relative aspect-[3/1] w-full touch-pan-y overflow-hidden rounded-2xl bg-blue-50 shadow-sm sm:aspect-[9/2]"
    >
      {bannerlar.map((b, i) => {
        const gorunur = i === sira;
        const yol = `/firsatlar/${b.slug}`;
        const g = rehberBannerGorseli(b.dosya);
        return (
          <a
            key={b.id}
            href={yol}
            onClick={icTiklama(onNavigate, yol)}
            aria-hidden={!gorunur}
            tabIndex={gorunur ? 0 : -1}
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${adet}: ${b.alt}`}
            className={`absolute inset-0 block transition-opacity duration-700 ease-out outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
              gorunur ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {(i === 0 || digerleri) && (
            <picture>
              <source media="(min-width: 640px)" type="image/avif" srcSet={g.genisAvif} sizes={g.genisBoyut} />
              <source media="(min-width: 640px)" type="image/webp" srcSet={g.genisWebp} sizes={g.genisBoyut} />
              <source type="image/avif" srcSet={g.darAvif} sizes={g.darBoyut} />
              <img
                /* Katmanlar üst üste ve saydam: tembel yükleme görünmeyen katmanı hiç
                   yüklemiyordu, sıra gelince boş kutu çıkıyordu. O yüzden hepsi eager. */
                loading="eager"
                fetchPriority={i === 0 ? 'high' : 'low'}
                src={g.darSrc}
                srcSet={g.darWebp}
                sizes={g.darBoyut}
                alt={b.alt}
                width={1080}
                height={360}
                decoding="async"
                onLoad={i === 0 ? () => setDigerleri(true) : undefined}
                onError={i === 0 ? () => setDigerleri(true) : undefined}
                className="h-full w-full object-cover"
              />
            </picture>
            )}
          </a>
        );
      })}

      {adet > 1 && (
        <>
          <button
            type="button"
            onClick={() => git(sira - 1)}
            aria-label="Önceki banner"
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-blue-700 shadow-md transition hover:bg-white sm:grid"
          >
            <ChevronLeft aria-hidden className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => git(sira + 1)}
            aria-label="Sonraki banner"
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-blue-700 shadow-md transition hover:bg-white sm:grid"
          >
            <ChevronRight aria-hidden className="h-5 w-5" />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
            {bannerlar.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => git(i)}
                aria-label={`${i + 1}. banner: ${b.alt}`}
                aria-current={i === sira ? 'true' : undefined}
                className="grid h-6 w-6 cursor-pointer place-items-center"
              >
                <span className={`block h-2 rounded-full transition-all ${i === sira ? 'w-5 bg-white' : 'w-2 bg-white/60'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
