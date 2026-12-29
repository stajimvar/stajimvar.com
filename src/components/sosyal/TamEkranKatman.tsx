import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { useModalErisim } from '../../lib/modal-erisim';

/**
 * Sayfanın üstünde açılan tam ekran (fotoğraf bestecisinin kalıbı): alttaki
 * sayfa sökülmüyor, vazgeçince kaydırma konumu yerinde. Kapak ekranı profil
 * panelinin içinde açılsaydı telefonda uzun başlığın altında kalır, dokunan
 * kişi hiçbir şey olmadığını sanırdı.
 */
export const TamEkranKatman: React.FC<{ ad: string; onKapat: () => void; kilitli?: boolean; children: React.ReactNode }> = ({ ad, onKapat, kilitli = false, children }) => {
  const kutu = useModalErisim<HTMLDivElement>(true, () => {
    if (!kilitli) onKapat();
  });
  return createPortal(
    <div ref={kutu} role="dialog" aria-modal="true" aria-label={ad} className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-white pt-[env(safe-area-inset-top)]">
      <div className="sticky top-0 z-10 flex h-15 items-center border-b border-gray-200 bg-white px-2.5">
        <button
          type="button"
          onClick={onKapat}
          disabled={kilitli}
          aria-label="Kapat"
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 disabled:cursor-default disabled:opacity-40 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <X aria-hidden className="h-6 w-6" />
        </button>
      </div>
      <div className="mx-auto w-full max-w-[600px] px-4 pb-24 pt-4">{children}</div>
    </div>,
    document.body,
  );
};
