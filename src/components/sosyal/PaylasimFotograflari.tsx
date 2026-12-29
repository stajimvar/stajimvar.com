import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaylasimGorseli } from '../../lib/queries/sosyal';
import { cerceveOrani, cerceveyiDolduruyorMu, fotografOrani, genisCerceveOrani } from '../../lib/fotograf-orani.mjs';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { useGenisEkran } from './useGenisEkran';

/** Tailwind `md`: Instagram web ölçeği bu kırılımda başlıyor. */
const MD_SORGUSU = '(min-width: 768px)';

/**
 * AKIŞ KARTININ FOTOĞRAFLARI (29 Aralık 2026, kullanıcı isteği)
 *
 * Çerçeve İLK fotoğrafın oranında ve kartın genişliğinde. SERİDE TEK
 * ÇERÇEVE: kaydırınca kartın yüksekliği değişmesin.
 *
 * GENİŞ EKRAN, INSTAGRAM WEB GİBİ (kullanıcı isteği): oran 3:4 ile 1.91:1
 * arasında, fotoğraf çerçeveyi kaplıyor. Yükseklik sınırı YOK: o sınır dik
 * fotoğrafı daraltıp iki yanda koyu şerit açıyordu. Fotoğrafın boyunu
 * kartın genişliği tutuyor; kartı saran sütun bu yüzden dar.
 *
 * TELEFON: fotoğraf hiç kırpılmıyor. Oranı farklı olan `contain` ile tam
 * görünüyor, kalan yer kendi bulanık kopyası (aynı nesne adresi, ikinci
 * indirme yok).
 *
 * OK DÜĞMELERİ GENİŞ EKRANDA: farede yana kaydırma yok, serinin devamına
 * ulaşan tek görünür yol onlar. Telefonda parmak yetiyor, çizilmiyor.
 *
 * ORAN ÖNCE KAYITTAN: yer fotoğraf inmeden ayrılıyor, kart zıplamıyor.
 * Ölçüsü yazılmamış eski görselde 4:5 ile başlanıp dosyanınkine geçiliyor.
 */
export const PaylasimFotograflari: React.FC<{
  gorseller: PaylasimGorseli[];
  adresler: Map<string, string>;
  className?: string;
  /** Topluluk akışında sayaç bir punto büyük. */
  buyukSayac?: boolean;
}> = ({ gorseller, adresler, className = '', buyukSayac = false }) => {
  const genis = useGenisEkran(MD_SORGUSU);
  const [sira, setSira] = React.useState(0);
  const [olculen, setOlculen] = React.useState<Record<string, number>>({});
  const seri = gorseller.length > 1;
  const orani = (g: PaylasimGorseli): number | null => olculen[g.storageYolu] ?? fotografOrani(g.genislik, g.yukseklik);
  const cerceve = (genis ? genisCerceveOrani : cerceveOrani)(gorseller[0] ? orani(gorseller[0]) : null);

  const serit = React.useRef<HTMLDivElement>(null);
  /* Ok ile gidilen fotoğraf; kayma sürerken sayaç aradaki konumu değil bunu gösteriyor, hızlı tıklama da bundan sayıyor. */
  const hedef = React.useRef<number | null>(null);
  const durma = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(durma.current), []);

  const siraYaz = (yeni: number) => {
    /* Uçta ok sökülüyor: odak ondaysa şeride geçiyor (ok tuşları orada da geziyor), sayfanın başına düşmüyor. */
    const odak = document.activeElement;
    const sokulen = yeni === 0 ? '-1' : yeni === gorseller.length - 1 ? '1' : null;
    if (sokulen && odak instanceof HTMLButtonElement && odak.dataset.yon === sokulen && serit.current?.parentElement?.contains(odak)) {
      serit.current.focus({ preventScroll: true });
    }
    setSira(yeni);
  };

  const kaydir = (yon: -1 | 1) => {
    const k = serit.current;
    const yeni = (hedef.current ?? sira) + yon;
    if (!k || yeni < 0 || yeni >= gorseller.length) return;
    hedef.current = yeni;
    siraYaz(yeni);
    k.scrollTo({ left: yeni * k.clientWidth });
  };

  const okDugmesi = (yon: -1 | 1) => {
    const Ikon = yon < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        data-yon={yon}
        aria-label={yon < 0 ? 'Önceki fotoğraf' : 'Sonraki fotoğraf'}
        onClick={(o) => {
          o.stopPropagation();
          kaydir(yon);
        }}
        className={`group absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full ${yon < 0 ? 'left-1' : 'right-1'} ${ODAK_HALKASI}`}
      >
        <span className={`grid h-7.5 w-7.5 place-items-center rounded-full bg-white/80 text-gray-900 shadow-sm group-hover:bg-white ${RENK_GECISI}`}>
          <Ikon aria-hidden className="h-5 w-5" />
        </span>
      </button>
    );
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/*
        Yatay kaydırma ile geziniyor — telefonda parmak zaten bunu bekliyor.
        `snap` iki fotoğrafın arasında durdurmuyor. Çubuk gizli ama şerit
        odak alıyor: klavyede ok tuşları çalışıyor. Odak halkası
        aşağıdaki ayrı katmanda: şeridin kendi halkası fotoğrafların altında kalıyordu.
      */}
      <div className="relative">
        <div
          ref={serit}
          className="peer flex snap-x snap-mandatory overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden outline-none"
          {...(seri ? { tabIndex: 0, role: 'group', 'aria-label': `${gorseller.length} fotoğraf, yana kaydır` } : {})}
          onScroll={(o) => {
            const k = o.currentTarget;
            const konum = () => Math.round(k.scrollLeft / Math.max(1, k.clientWidth));
            if (hedef.current === null) siraYaz(konum());
            /* Kayma bitince ya da parmak araya girince gerçek konuma dönülüyor. */
            clearTimeout(durma.current);
            durma.current = setTimeout(() => {
              hedef.current = null;
              siraYaz(konum());
            }, 150);
          }}
        >
          {gorseller.map((g) => {
            const adres = adresler.get(g.storageYolu);
            return (
              <div
                key={g.sira}
                className="relative w-full shrink-0 snap-center overflow-hidden bg-gray-100"
                style={{ aspectRatio: String(cerceve) }}
              >
                {adres ? (
                  <>
                    {!genis && !cerceveyiDolduruyorMu(orani(g), cerceve) && (
                      <img
                        src={adres}
                        alt=""
                        aria-hidden
                        loading="lazy"
                        className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-50"
                      />
                    )}
                    <img
                      src={adres}
                      alt={g.alt ?? ''}
                      loading="lazy"
                      onLoad={(o) => {
                        const gercek = fotografOrani(o.currentTarget.naturalWidth, o.currentTarget.naturalHeight);
                        /* Kayıttaki ölçü doğruysa yazılmıyor: yeniden çizim yok. */
                        if (gercek && !cerceveyiDolduruyorMu(orani(g), gercek)) setOlculen((e) => ({ ...e, [g.storageYolu]: gercek }));
                      }}
                      className={`absolute inset-0 h-full w-full ${genis ? 'object-cover' : 'object-contain'}`}
                    />
                  </>
                ) : (
                  <span className="block h-full w-full animate-pulse bg-gray-100" />
                )}
              </div>
            );
          })}
        </div>

        {seri && (
          <span aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden border-2 border-blue-600 peer-focus-visible:block" />
        )}

        {genis && seri && sira > 0 && okDugmesi(-1)}
        {genis && seri && sira < gorseller.length - 1 && okDugmesi(1)}
      </div>

      {/* Sıra göstergesi yalnız seri paylaşımda; tek fotoğrafta anlamsız. */}
      {seri && (
        <>
          <span className={`absolute right-3 top-3 rounded-full bg-slate-950/60 px-2 py-0.5 font-semibold text-white ${buyukSayac ? 'text-[13px]' : 'text-xs'}`}>
            {Math.min(sira + 1, gorseller.length)}/{gorseller.length}
          </span>
          <div className="flex items-center justify-center gap-1.5 py-2">
            {gorseller.map((g, i) => (
              <span key={g.sira} aria-hidden className={`h-1.5 w-1.5 rounded-full ${i === sira ? 'bg-blue-600' : 'bg-gray-300'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
