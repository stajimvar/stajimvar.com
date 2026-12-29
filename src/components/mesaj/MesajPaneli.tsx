import React from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { sohbetAra } from '../../lib/mesaj-ekrani.mjs';
import { SohbetSatiri, useSohbetler } from './SohbetListesi';

/**
 * ÜST ÇUBUKTAN AÇILAN MESAJ PANELİ (yalnız lg ve üstü, 28 Aralık 2026)
 *
 * Sayfa değişmiyor: arama, üç sekme, sohbet satırları ve "Tüm mesajları
 * gör". Satır `/mesajlar`daki satırın aynısı ve gerçek bağlantı; sol tık
 * sohbeti sağ alttaki pencerede açıyor (App `navigate`), orta tuş yeni
 * sekmede sayfayı.
 *
 * "Okunmamışlar" ayrı bir sorgu değil: gelen kutusunun okunmamışı olan
 * satırları. Arama yalnız inen sohbetlerin adında; mesaj metninde arama
 * yok, kutu bunu "İsimle ara" diye söylüyor.
 */

type Sekme = 'tumu' | 'okunmamis' | 'istekler';

export const MesajPaneli: React.FC<{
  bekleyenIstek: number | null;
  onNavigate: (yol: string) => void;
  /** `odagiDondur`: Escape, X ve dışarı tıklamada odak düğmeye dönüyor. */
  onKapat: (odagiDondur: boolean) => void;
}> = ({ bekleyenIstek, onNavigate, onKapat }) => {
  const [sekme, setSekme] = React.useState<Sekme>('tumu');
  const [arama, setArama] = React.useState('');
  const { sohbetler, durum, yenidenDene } = useSohbetler(sekme === 'istekler' ? 'istekler' : 'gelen');
  const panelRef = React.useRef<HTMLDivElement>(null);
  const aramaRef = React.useRef<HTMLInputElement>(null);
  const baslikId = React.useId();

  React.useEffect(() => {
    aramaRef.current?.focus();
  }, []);

  const kapatRef = React.useRef(onKapat);
  React.useEffect(() => {
    kapatRef.current = onKapat;
  });
  React.useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        kapatRef.current(true);
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      /* Panel modal: arkası örtülü, Tab da panelin içinde dönüyor. */
      const ogeler = [...panelRef.current.querySelectorAll<HTMLElement>('a[href], button, input')];
      const ilk = ogeler[0];
      const son = ogeler[ogeler.length - 1];
      if (e.shiftKey && document.activeElement === ilk) {
        e.preventDefault();
        son.focus();
      } else if (!e.shiftKey && document.activeElement === son) {
        e.preventDefault();
        ilk.focus();
      }
    };
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, []);

  const git = (yol: string) => {
    onKapat(false);
    onNavigate(yol);
  };

  const gorunen = sohbetAra(sekme === 'okunmamis' ? sohbetler.filter((s) => s.okunmamis > 0) : sohbetler, arama);
  const sekmeler: { id: Sekme; etiket: string }[] = [
    { id: 'tumu', etiket: 'Tümü' },
    { id: 'okunmamis', etiket: 'Okunmamışlar' },
    { id: 'istekler', etiket: bekleyenIstek !== null && bekleyenIstek > 0 ? `İstekler (${bekleyenIstek})` : 'İstekler' },
  ];
  const bosCumle = arama.trim()
    ? 'Bu isimle bir sohbet yok.'
    : sekme === 'okunmamis'
      ? 'Okunmamış mesajın yok.'
      : sekme === 'istekler'
        ? 'Mesaj isteğin yok.'
        : 'Henüz sohbetin yok. Bir profilde "Mesaj"a basarak yazışma başlatabilirsin.';

  return createPortal(
    <>
      {/* Dışarı tıklama; zil panelindeki örtünün aynısı. */}
      <div aria-hidden className="fixed inset-0 z-[190]" onClick={() => onKapat(true)} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        className="fixed right-4 top-16 z-[200] flex max-h-[min(640px,calc(100dvh-80px))] w-[380px] flex-col rounded-2xl border border-gray-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between pl-4 pr-2 pt-2">
          <h2 id={baslikId} className="text-xl font-extrabold tracking-tight text-gray-900">
            Mesajlar
          </h2>
          <button
            type="button"
            onClick={() => onKapat(true)}
            aria-label="Mesajları kapat"
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-2 px-4 pb-2 pt-1">
          <label className="relative block">
            <span className="sr-only">Sohbetlerde isimle ara</span>
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              ref={aramaRef}
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="İsimle ara"
              className={`h-11 w-full rounded-full border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-500 ${ODAK_HALKASI}`}
            />
          </label>
          <div role="group" aria-label="Mesaj kutuları" className="flex gap-1">
            {sekmeler.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === sekme}
                onClick={() => setSekme(s.id)}
                className={`min-h-11 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-sm font-bold ${
                  s.id === sekme ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                } ${RENK_GECISI} ${ODAK_HALKASI}`}
              >
                {s.etiket}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-40 flex-1 overflow-y-auto overscroll-contain">
          {durum === 'yukleniyor' && (
            <ul aria-busy="true">
              {[0, 1, 2].map((i) => (
                <li key={i} aria-hidden className="flex items-center gap-3 px-4 py-3">
                  <span className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-gray-100" />
                  <span className="h-3.5 w-40 animate-pulse rounded bg-gray-100" />
                </li>
              ))}
            </ul>
          )}
          {durum === 'hata' && (
            <div role="alert" className="space-y-2 px-4 py-6">
              <p className="text-sm font-bold text-gray-900">Sohbetler alınamadı.</p>
              <button
                type="button"
                onClick={yenidenDene}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border border-gray-300 px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 ${ODAK_HALKASI}`}
              >
                Yeniden dene
              </button>
            </div>
          )}
          {durum === 'hazir' && gorunen.length === 0 && (
            <p role="status" className="px-4 py-8 text-center text-sm leading-relaxed text-gray-600">
              {bosCumle}
            </p>
          )}
          {durum === 'hazir' && gorunen.length > 0 && (
            <ul>
              {gorunen.map((s) => (
                <SohbetSatiri key={s.sohbetId} sohbet={s} secili={false} onNavigate={git} />
              ))}
            </ul>
          )}
        </div>

        <a
          href="/mesajlar"
          onClick={(olay) => {
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
            olay.preventDefault();
            git('/mesajlar');
          }}
          className={`flex min-h-12 items-center justify-center rounded-b-2xl border-t border-gray-200 text-sm font-bold text-blue-700 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          Tüm mesajları gör
        </a>
      </div>
    </>,
    document.body,
  );
};
