import React from 'react';
import { Archive, MoreHorizontal, Pin } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { SilMenuSatiri } from './PaylasimSil';

/**
 * KENDİ PAYLAŞIMININ ⋯ MENÜSÜ — telefonda "Öne çıkar" burada (29 Aralık
 * 2026, kullanıcı onaylı görsel): kart başlığındaki yazılı düğme ada yer
 * bırakmıyordu. Geniş ekranda o düğme kartta kalıyor, menüde "Arşivle" ve "Sil" var.
 */
export const PaylasimSecenekleri: React.FC<{
  /** Verilmezse "Öne çıkar" satırı yok. */
  oneCikar?: { etiket: string; onSec: () => void };
  /** Öne çıkarınca kart yer değiştiriyor; odak bu düğmeye dönüyor (`useOneCikar`). */
  dugmeRef: React.RefObject<HTMLButtonElement | null>;
  onArsivle: () => void;
  onSil: () => void;
}> = ({ oneCikar, dugmeRef, onArsivle, onSil }) => {
  const [acik, setAcik] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!acik) return;
    const disari = (olay: MouseEvent) => {
      if (!kap.current?.contains(olay.target as Node)) setAcik(false);
    };
    const kacis = (olay: KeyboardEvent) => {
      if (olay.key !== 'Escape') return;
      setAcik(false);
      dugmeRef.current?.focus();
    };
    document.addEventListener('mousedown', disari);
    document.addEventListener('keydown', kacis);
    return () => {
      document.removeEventListener('mousedown', disari);
      document.removeEventListener('keydown', kacis);
    };
  }, [acik, dugmeRef]);

  return (
    <div
      ref={kap}
      className="relative -mr-2 shrink-0"
      onBlur={(olay) => {
        /* Sekme tuşuyla çıkınca açık menü sonraki kartın üstünde kalmasın. */
        if (olay.relatedTarget && !kap.current?.contains(olay.relatedTarget as Node)) setAcik(false);
      }}
    >
      <button
        ref={dugmeRef}
        type="button"
        onClick={() => setAcik((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={acik}
        aria-label="Paylaşım seçenekleri"
        className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <MoreHorizontal aria-hidden className="h-5 w-5" />
      </button>
      {acik && (
        <div role="menu" className="absolute right-0 top-12 z-20 w-56 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
          {oneCikar && <button
            type="button"
            role="menuitem"
            autoFocus
            onClick={() => {
              setAcik(false);
              dugmeRef.current?.focus();
              oneCikar.onSec();
            }}
            className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-gray-800 hover:bg-gray-100 ${ODAK_HALKASI}`}
          >
            <Pin aria-hidden className="h-4 w-4 text-gray-600" />
            {oneCikar.etiket}
          </button>}
          <button
            type="button"
            role="menuitem"
            autoFocus={!oneCikar}
            onClick={() => {
              setAcik(false);
              dugmeRef.current?.focus();
              onArsivle();
            }}
            className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-gray-800 hover:bg-gray-100 ${ODAK_HALKASI}`}
          >
            <Archive aria-hidden className="h-4 w-4 text-gray-600" />
            Arşivle
          </button>
          <SilMenuSatiri
            onSec={() => {
              setAcik(false);
              dugmeRef.current?.focus();
              onSil();
            }}
          />
        </div>
      )}
    </div>
  );
};
