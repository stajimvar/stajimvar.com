import React from 'react';
import { Bookmark, ChevronDown, Eye, LogOut, Settings, TrendingUp } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../lib/renk-token';
import { adYazimi } from '../lib/ad';
import { ProfilFotografi } from './sosyal/ProfilFotografi';

/**
 * HESAP MENÜSÜ — üst çubuktaki profil resminin altında (29 Aralık 2026,
 * kullanıcı isteği). /cv'nin sol sütununda sürekli duran menünün yerine:
 * aynı satırlar artık sitenin her sayfasından açılıyor.
 *
 * YALNIZ `lg` VE ÜSTÜ: altında bu düğme hiç yok, profil alt sekme çubuğunda.
 */
export interface HesapMenusuEylemleri {
  profil: () => void;
  /** Verilmeyen satır çizilmiyor (onay bekleyen işverenin öğrenci ekranı yok). */
  aktivite?: () => void;
  kaydedilenler?: () => void;
  baskasiGibi?: () => void;
  ayarlar?: () => void;
}

const SATIR = `flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15px] font-semibold text-gray-800 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`;

export const HesapMenusu: React.FC<{
  ad: string;
  hesapEtiketi: string;
  avatarYolu?: string | null;
  yedekAdres?: string | null;
  /** Bulunulan ekran profil: düğme sekmeler gibi mavi. */
  profildeMi: boolean;
  /** Değişince menü kapanıyor. */
  bulunulanYol: string;
  eylemler: HesapMenusuEylemleri;
  onCikis?: () => void;
}> = ({ ad, hesapEtiketi, avatarYolu, yedekAdres = null, profildeMi, bulunulanYol, eylemler, onCikis }) => {
  const [acik, setAcik] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);
  const dugme = React.useRef<HTMLButtonElement>(null);
  const menuId = React.useId();

  React.useEffect(() => setAcik(false), [bulunulanYol]);

  React.useEffect(() => {
    if (!acik) return;
    const kapat = () => setAcik(false);
    const disari = (e: MouseEvent) => {
      if (!kap.current?.contains(e.target as Node)) kapat();
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      kapat();
      dugme.current?.focus();
    };
    document.addEventListener('mousedown', disari);
    document.addEventListener('keydown', tus);
    /* Yalnız `#…` değişen geri adımda yol aynı kalıyor. */
    window.addEventListener('popstate', kapat);
    return () => {
      document.removeEventListener('mousedown', disari);
      document.removeEventListener('keydown', tus);
      window.removeEventListener('popstate', kapat);
    };
  }, [acik]);

  const satirlar = () => [...(kap.current?.querySelectorAll<HTMLElement>('[data-hesap-satiri]') ?? [])];

  const okTuslari = (e: React.KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    if (!acik) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      setAcik(true);
      window.requestAnimationFrame(() => satirlar()[0]?.focus({ preventScroll: true }));
      return;
    }
    e.preventDefault();
    const liste = satirlar();
    const yer = liste.indexOf(document.activeElement as HTMLElement);
    const hedef =
      e.key === 'Home' ? 0
      : e.key === 'End' ? liste.length - 1
      : e.key === 'ArrowDown' ? (yer + 1) % liste.length
      : yer <= 0 ? liste.length - 1 : yer - 1;
    liste[hedef]?.focus();
  };

  /* Gerçek bağlantı: orta tuş ve "yeni sekmede aç" tarayıcıya kalıyor. */
  const git = (eylem: () => void) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setAcik(false);
    eylem();
  };
  const yap = (eylem: () => void) => () => {
    setAcik(false);
    eylem();
  };
  const simge = 'h-5 w-5 shrink-0 text-gray-700';

  return (
    <div
      ref={kap}
      className="relative hidden shrink-0 lg:block"
      onKeyDown={okTuslari}
      onBlur={(e) => {
        /* Sekme tuşuyla dışarı çıkınca açık menü arkada kalmasın. */
        if (e.relatedTarget && !kap.current?.contains(e.relatedTarget as Node)) setAcik(false);
      }}
    >
      <button
        ref={dugme}
        type="button"
        id="user-profile-menu-btn"
        data-testid="header-hesap-dugmesi"
        aria-label={`Hesap menüsü — ${adYazimi(ad)}, ${hesapEtiketi}`}
        aria-expanded={acik}
        aria-controls={acik ? menuId : undefined}
        title={`Hesap menüsü · ${hesapEtiketi}`}
        onClick={() => setAcik((a) => !a)}
        className={`flex min-h-11 cursor-pointer select-none items-center gap-2.5 rounded-2xl border px-3 py-1.5 text-left text-gray-800 ${RENK_GECISI} ${ODAK_HALKASI} ${
          profildeMi ? 'border-blue-200 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
        }`}
      >
        <ProfilFotografi
          ad={ad}
          yol={avatarYolu}
          yedekAdres={yedekAdres}
          className="h-9 w-9 shrink-0 rounded-full text-xs ring-1 ring-gray-200"
        />
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="max-w-[7rem] truncate text-sm font-bold text-gray-900">{adYazimi(ad).split(' ')[0]}</span>
          {hesapEtiketi !== 'Öğrenci hesabı' && (
            <>
              <span className="hidden max-w-[13rem] truncate text-[13px] text-gray-600 xl:block">{hesapEtiketi}</span>
              <span className="max-w-[7rem] truncate text-[13px] text-gray-600 xl:hidden">{hesapEtiketi.split(' · ').pop()}</span>
            </>
          )}
        </span>
        <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-gray-600 transition-transform ${acik ? 'rotate-180' : ''}`} />
      </button>

      {acik && (
        /* Kısa pencerede kendi içinde kayıyor; çıkış satırı ekran dışında kalmasın. */
        <nav
          id={menuId}
          aria-label="Hesap menüsü"
          className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-5.5rem)] w-80 overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
        >
          <a data-hesap-satiri href="/cv" onClick={git(eylemler.profil)} className={`${SATIR} py-2`}>
            <ProfilFotografi ad={ad} yol={avatarYolu} yedekAdres={yedekAdres} className="h-12 w-12 shrink-0 rounded-full" />
            <span className="min-w-0">
              <span className="block truncate text-base font-extrabold text-gray-900">{adYazimi(ad)}</span>
              <span className="block text-[15px] font-medium text-gray-600">Profilini gör</span>
            </span>
          </a>
          <div aria-hidden className="mx-3 my-1.5 border-t border-gray-200" />
          {eylemler.aktivite && (
            <button data-hesap-satiri type="button" onClick={yap(eylemler.aktivite)} className={SATIR}>
              <TrendingUp aria-hidden className={simge} /> Aktivite
            </button>
          )}
          {eylemler.kaydedilenler && (
            <button data-hesap-satiri type="button" onClick={yap(eylemler.kaydedilenler)} className={SATIR}>
              <Bookmark aria-hidden className={simge} /> Kaydedilenler
            </button>
          )}
          {eylemler.baskasiGibi && (
            <a data-hesap-satiri href="/cv#disaridan" onClick={git(eylemler.baskasiGibi)} className={SATIR}>
              <Eye aria-hidden className={simge} /> Başkası gibi gör
            </a>
          )}
          {eylemler.ayarlar && (
            <a data-hesap-satiri href="/cv#ayarlar" onClick={git(eylemler.ayarlar)} className={SATIR}>
              <Settings aria-hidden className={simge} /> Ayarlar
            </a>
          )}
          {onCikis && (
            <>
              {eylemler.ayarlar && <div aria-hidden className="mx-3 my-1.5 border-t border-gray-200" />}
              <button data-hesap-satiri type="button" onClick={yap(onCikis)} className={SATIR}>
                <LogOut aria-hidden className={simge} /> Çıkış yap
              </button>
            </>
          )}
        </nav>
      )}
    </div>
  );
};
