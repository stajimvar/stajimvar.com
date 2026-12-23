import React from 'react';
import { CalendarPlus, Download, ExternalLink } from 'lucide-react';
import type { InternshipListing } from '../types';
import { ODAK_HALKASI, RENK_GECISI } from '../lib/renk-token';
import { googleTakvimAdresi, icsMetni, sonBasvuruEtkinligi } from '../lib/takvim-etkinligi.mjs';

/**
 * İlan detayında "Takvime ekle". Son başvurusu olmayan ya da geçmiş ilanda
 * hiç çizilmiyor.
 *
 * Seçenekler düğmeye değil BAŞLIK SATIRINA göre konumlanıyor (o satır
 * `relative`): 375 px'te düğme sağa düştüğünde kendi solundan açılan kutu
 * ekrandan taşardı.
 */
export const TakvimeEkle: React.FC<{ ilan: InternshipListing }> = ({ ilan }) => {
  const [acik, setAcik] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);
  const dugme = React.useRef<HTMLButtonElement>(null);
  const etkinlik = sonBasvuruEtkinligi(ilan);

  React.useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => {
      if (!kap.current?.contains(e.target as Node)) setAcik(false);
    };
    document.addEventListener('pointerdown', disari);
    return () => document.removeEventListener('pointerdown', disari);
  }, [acik]);

  if (!etkinlik) return null;

  const kapat = () => {
    setAcik(false);
    dugme.current?.focus();
  };
  const indir = () => {
    const adres = URL.createObjectURL(new Blob([icsMetni(etkinlik)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = adres;
    a.download = 'son-basvuru.ics';
    a.click();
    /* Safari indirmeyi tıklamadan sonra okuyor; adres hemen silinmiyor. */
    setTimeout(() => URL.revokeObjectURL(adres), 10000);
    kapat();
  };
  const satir = `flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-gray-800 hover:bg-gray-50 ${ODAK_HALKASI}`;

  return (
    <div
      ref={kap}
      className="shrink-0"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && acik) kapat();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setAcik(false);
      }}
    >
      <button
        ref={dugme}
        type="button"
        aria-expanded={acik}
        aria-controls="takvim-secenekleri"
        onClick={() => setAcik((o) => !o)}
        className={`inline-flex min-h-11 items-center gap-2 px-4 rounded-full text-sm font-semibold border border-gray-200 bg-white text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <CalendarPlus aria-hidden="true" className="w-4 h-4" />
        Takvime ekle
      </button>
      <div
        id="takvim-secenekleri"
        role="group"
        aria-label="Son başvuruyu takvime ekle"
        hidden={!acik}
        className="absolute left-0 top-full z-20 mt-1 w-full max-w-60 rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
      >
        <a href={googleTakvimAdresi(etkinlik)} target="_blank" rel="noopener noreferrer" onClick={() => setAcik(false)} className={satir}>
          <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>Google Takvim<span className="sr-only"> (yeni sekmede açılır)</span></span>
        </a>
        <button type="button" onClick={indir} className={satir}>
          <Download aria-hidden="true" className="h-4 w-4 shrink-0" />
          Apple / diğer (.ics)
        </button>
      </div>
    </div>
  );
};
