import React from 'react';
import { createPortal } from 'react-dom';
import { Archive, Trash2 } from 'lucide-react';
import { paylasimiArsivle, paylasimSil, SosyalHata } from '../../lib/queries/sosyal';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { HAP } from './ProfilKimlikKalibi';

/** ⋯ menülerindeki kırmızı "Sil" satırı. */
export const SilMenuSatiri: React.FC<{ onSec: () => void; autoFocus?: boolean }> = ({ onSec, autoFocus = false }) => (
  <button
    type="button"
    role="menuitem"
    autoFocus={autoFocus}
    onClick={onSec}
    className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50 ${ODAK_HALKASI}`}
  >
    <Trash2 aria-hidden className="h-4 w-4" />
    Sil
  </button>
);

const EYLEMLER = {
  sil: {
    soru: 'Bu paylaşım silinsin mi?',
    metin: 'Fotoğrafları, beğenileri ve yorumlarıyla birlikte kalıcı olarak silinir. Geri alınamaz.',
    dugme: 'Sil',
    surerken: 'Siliniyor…',
    hata: 'Paylaşım silinemedi. Yeniden deneyebilirsin.',
    ikon: Trash2,
    sinif: 'bg-rose-600 hover:bg-rose-700',
    yap: paylasimSil,
  },
  arsivle: {
    soru: 'Bu paylaşım arşivlensin mi?',
    metin: 'Profilinden kalkar ve kimseye görünmez. Arşivinden geri getirebilirsin.',
    dugme: 'Arşivle',
    surerken: 'Arşivleniyor…',
    hata: 'Paylaşım arşivlenemedi. Yeniden deneyebilirsin.',
    ikon: Archive,
    sinif: 'bg-blue-600 hover:bg-blue-700',
    yap: paylasimiArsivle,
  },
} as const;

/**
 * PAYLAŞIMI KALICI SİLME ONAYI (29 Aralık 2026, kullanıcı isteği)
 *
 * Arşivleme gizliyordu, silmiyordu; paylaşımı ortadan kaldırmanın yolu
 * yoktu. Yalnız sahip dallarında çiziliyor; asıl kapı sunucudaki politika.
 *
 * Profil kartında arşivleme de buradan (`eylem`): yazı paylaşımı "Medya"
 * ızgarasından kalkınca arşivlemesine giden tek yol da kalkıyordu.
 *
 * İyimser gizleme yok: `onSilindi` ancak sunucu satırı sildikten sonra.
 *
 * TUŞLAR YAKALAMA AŞAMASINDA: pencere fotoğraf katmanının üstünde de
 * açılıyor ve o katman Escape ile Tab'ı `document`ten dinliyor. Olay ona
 * ulaşsaydı Escape ikisini birden kapatır, Tab odağı alttaki katmana
 * taşırdı.
 */
export const PaylasimSilOnayi: React.FC<{
  postId: string;
  onSilindi: (postId: string) => void;
  onKapat: () => void;
  eylem?: keyof typeof EYLEMLER;
}> = ({ postId, onSilindi, onKapat, eylem = 'sil' }) => {
  const e = EYLEMLER[eylem];
  const Ikon = e.ikon;
  const [siliniyor, setSiliniyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const kilit = React.useRef(false);
  const kutu = React.useRef<HTMLDivElement>(null);
  const vazgecRef = React.useRef<HTMLButtonElement>(null);
  /* Pencereyi açan düğme; vazgeçince odak ona dönüyor. */
  const [acan] = React.useState(() => document.activeElement as HTMLElement | null);
  const baslikId = React.useId();
  const metinId = React.useId();

  const kapat = () => {
    if (kilit.current) return;
    acan?.focus();
    onKapat();
  };
  const kapatRef = React.useRef(kapat);
  kapatRef.current = kapat;

  /* Açılışta ve hatadan sonra odak Vazgeç'te: Enter'a basmak silmesin. */
  React.useLayoutEffect(() => {
    if (siliniyor) kutu.current?.focus();
    else vazgecRef.current?.focus();
  }, [siliniyor]);

  React.useEffect(() => {
    const tusaBas = (olay: KeyboardEvent) => {
      if (olay.key !== 'Escape' && olay.key !== 'Tab') return;
      olay.stopImmediatePropagation();
      olay.preventDefault();
      if (olay.key === 'Escape') {
        kapatRef.current();
        return;
      }
      const dugmeler = Array.from(kutu.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []);
      if (!dugmeler.length) return;
      const sira = dugmeler.indexOf(document.activeElement as HTMLElement);
      dugmeler[(sira + (olay.shiftKey ? -1 : 1) + dugmeler.length) % dugmeler.length].focus();
    };
    document.addEventListener('keydown', tusaBas, true);
    return () => document.removeEventListener('keydown', tusaBas, true);
  }, []);

  const sil = async () => {
    if (kilit.current) return;
    kilit.current = true;
    setSiliniyor(true);
    setHata(null);
    try {
      await e.yap(postId);
    } catch (sorun) {
      kilit.current = false;
      setSiliniyor(false);
      setHata(eylem === 'sil' && sorun instanceof SosyalHata ? sorun.message : e.hata);
      return;
    }
    onSilindi(postId);
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-4">
      <div aria-hidden onClick={kapat} className="absolute inset-0 touch-none bg-slate-950/45" />
      <div
        ref={kutu}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        aria-describedby={metinId}
        aria-busy={siliniyor}
        tabIndex={-1}
        className="relative w-full space-y-3 rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl outline-none sm:max-w-sm sm:rounded-2xl sm:pb-5"
      >
        <h2 id={baslikId} className="text-base font-extrabold text-gray-900">{e.soru}</h2>
        <p id={metinId} className="text-sm leading-relaxed text-gray-600">
          {e.metin}
        </p>
        {hata && <p role="alert" className="text-sm font-semibold text-rose-700">{hata}</p>}
        <div className="flex justify-end gap-2">
          <button ref={vazgecRef} type="button" onClick={kapat} disabled={siliniyor} className={`${HAP} disabled:cursor-default disabled:opacity-50`}>
            Vazgeç
          </button>
          <button
            type="button"
            onClick={() => void sil()}
            disabled={siliniyor}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold text-white ${e.sinif} disabled:cursor-default disabled:opacity-60 ${ODAK_HALKASI}`}
          >
            <Ikon aria-hidden className="h-4 w-4" />
            {siliniyor ? e.surerken : e.dugme}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
