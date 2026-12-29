import React from 'react';
import type { PaylasimGorseli } from '../../lib/queries/sosyal';
import { cerceveOrani, cerceveyiDolduruyorMu, fotografOrani } from '../../lib/fotograf-orani.mjs';
import { useGenisEkran } from './useGenisEkran';

/** Tailwind `md`; çerçevenin yükseklik sınırı da (`md:max-h-…`) bu kırılımda başlıyor. */
const MD_SORGUSU = '(min-width: 768px)';

/**
 * AKIŞ KARTININ FOTOĞRAFLARI (29 Aralık 2026, kullanıcı isteği)
 *
 * Fotoğraf kırpılmıyor: çerçeve İLK fotoğrafın oranında, yani tek fotoğraf
 * kartı boşluksuz dolduruyor. Önceki sürüm dik fotoğrafı kısaltıp üstüne
 * düğme koyuyordu, geniş ekrandaki sabit 4:5 çerçeve de yatay fotoğrafın
 * üstünü ve altını boş bırakıyordu.
 *
 * SERİDE TEK ÇERÇEVE: kaydırınca kartın yüksekliği değişmesin. Oranı farklı
 * fotoğraf `contain` ile tam görünüyor; kalan yer kendi bulanık koyu
 * kopyası. Kopya aynı nesne adresini kullanıyor, ikinci indirme yok.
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
  const cerceve = cerceveOrani(gorseller[0] ? orani(gorseller[0]) : null);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/*
        Yatay kaydırma ile geziniyor — telefonda parmak zaten bunu bekliyor.
        `snap` iki fotoğrafın arasında durdurmuyor. Çubuk gizli ama şerit
        odak alıyor: klavyede ok tuşları çalışıyor. Odak halkası
        aşağıdaki ayrı katmanda: şeridin kendi halkası fotoğrafların altında kalıyordu.
      */}
      <div
        className="peer flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden outline-none"
        {...(seri ? { tabIndex: 0, role: 'group', 'aria-label': `${gorseller.length} fotoğraf, yana kaydır` } : {})}
        onScroll={(o) => {
          const k = o.currentTarget;
          setSira(Math.round(k.scrollLeft / Math.max(1, k.clientWidth)));
        }}
      >
        {gorseller.map((g) => {
          const adres = adresler.get(g.storageYolu);
          return (
            <div
              key={g.sira}
              /* Yükseklik sınırına takılınca genişlik kalıyor; yanları dolgu kapatıyor. */
              className="relative w-full shrink-0 snap-center overflow-hidden bg-gray-100 md:max-h-[min(85vh,820px)]"
              style={{ aspectRatio: String(cerceve) }}
            >
              {adres ? (
                <>
                  {/* Geniş ekranda sınıra takılıp takılmadığı pencereye bağlı; dolgu orada hep hazır. */}
                  {(genis || !cerceveyiDolduruyorMu(orani(g), cerceve)) && (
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
                    className="absolute inset-0 h-full w-full object-contain"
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
