import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaylasimGorseli } from '../../lib/queries/sosyal';
import { cerceveOrani, fotografOrani, genisCerceveOrani, seriCerceveOrani } from '../../lib/fotograf-orani.mjs';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { useGenisEkran } from './useGenisEkran';

/** Tailwind `md`: Instagram web ölçeği bu kırılımda başlıyor. */
const MD_SORGUSU = '(min-width: 768px)';

/**
 * AKIŞ KARTININ FOTOĞRAFLARI (29 Aralık 2026, kullanıcı isteği)
 *
 * Fotoğraf çerçeveyi her genişlikte kenardan kenara KAPLIYOR; yanında ya da
 * üstünde şerit yok (kullanıcı isteği). Yükseklik sınırı da yok: o sınır dik
 * fotoğrafı daraltıp iki yanda şerit açıyordu.
 *
 * TEK FOTOĞRAF: geniş ekranda 3:4 ile 1.91:1 arasında (Instagram web),
 * telefonda kendi oranında.
 *
 * SERİDE TEK ÇERÇEVE, ÇOĞUNLUĞA GÖRE: kaydırınca kartın yüksekliği
 * değişmiyor ve toplamda en az kırpan oran seçiliyor (`seriCerceveOrani`).
 *
 * OK DÜĞMELERİ GENİŞ EKRANDA: farede yana kaydırma yok, serinin devamına
 * ulaşan tek görünür yol onlar. Telefonda parmak yetiyor, çizilmiyor.
 *
 * ORAN KAYITTAN: yer fotoğraf inmeden ayrılıyor, dosyalar inerken kart
 * zıplamıyor. Hiçbirinin ölçüsü yazılmamış eski paylaşımda 4:5 ile başlanıp
 * bir kez, ilk fotoğraf inince onun oranına geçiliyor; sonrakiler değiştirmiyor.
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
  const [olculen, setOlculen] = React.useState<{ yol: string; oran: number } | null>(null);
  const seri = gorseller.length > 1;
  const oranlar = gorseller.map((g) => fotografOrani(g.genislik, g.yukseklik));
  const olcusuz = oranlar.every((o) => o === null);
  if (olcusuz && olculen && olculen.yol === gorseller[0]?.storageYolu) oranlar[0] = olculen.oran;
  const cerceve = seri ? seriCerceveOrani(oranlar) : (genis ? genisCerceveOrani : cerceveOrani)(oranlar[0] ?? null);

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
          {gorseller.map((g, i) => {
            const adres = adresler.get(g.storageYolu);
            return (
              <div
                key={g.sira}
                className="relative w-full shrink-0 snap-center overflow-hidden bg-gray-100"
                style={{ aspectRatio: String(cerceve) }}
              >
                {adres ? (
                  <img
                    src={adres}
                    alt={g.alt ?? ''}
                    loading="lazy"
                    onLoad={(o) => {
                      if (i !== 0 || !olcusuz) return;
                      const oran = fotografOrani(o.currentTarget.naturalWidth, o.currentTarget.naturalHeight);
                      if (oran) setOlculen({ yol: g.storageYolu, oran });
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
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
