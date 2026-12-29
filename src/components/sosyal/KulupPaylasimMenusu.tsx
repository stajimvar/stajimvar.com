import React from 'react';
import { Archive, Flag, MoreHorizontal } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { SosyalHata, paylasimiArsivle, paylasimiSikayetEt } from '../../lib/queries/sosyal';
import { SikayetPenceresi } from '../mesaj/MesajSikayet';
import { PaylasimSilOnayi, SilMenuSatiri } from './PaylasimSil';
import { HAP } from './ProfilKimlikKalibi';

/**
 * KULÜP PAYLAŞIMININ ⋯ MENÜSÜ
 *
 * Kendi paylaşımında "Kulüpten kaldır" ve "Sil", başkasınınkinde "Şikâyet et":
 * kulüp kuralı şikâyet edilebileceğini söylüyor, düğmesi olmasaydı boş
 * bir söz olurdu. Kaldırmanın burada olması da şart: kulüp paylaşımı
 * profilde görünmüyor, yani profildeki "Arşivle" ona ulaşamıyor.
 *
 * Kaldırma arşivleme (`archived_at`); arayüzde geri alma yolu yok ve
 * onay cümlesi bunu söylüyor.
 */
export const KulupPaylasimMenusu: React.FC<{
  postId: string;
  kullaniciId: string;
  benimMi: boolean;
  /** Sunucu kaldırmayı ya da silmeyi KABUL ETTİKTEN sonra. */
  onKaldirildi: (postId: string) => void;
}> = ({ postId, kullaniciId, benimMi, onKaldirildi }) => {
  const [menu, setMenu] = React.useState(false);
  const [pencere, setPencere] = React.useState(false);
  const [silAcik, setSilAcik] = React.useState(false);
  const [kaldiriliyor, setKaldiriliyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const kap = React.useRef<HTMLDivElement>(null);
  const tetik = React.useRef<HTMLButtonElement>(null);
  const baslikId = React.useId();

  const kapat = React.useCallback(() => {
    setPencere(false);
    setHata(null);
    requestAnimationFrame(() => tetik.current?.focus());
  }, []);

  React.useEffect(() => {
    if (!menu && !(pencere && benimMi)) return;
    const disari = (olay: MouseEvent) => {
      if (menu && !kap.current?.contains(olay.target as Node)) setMenu(false);
    };
    const kacis = (olay: KeyboardEvent) => {
      if (olay.key !== 'Escape' || kaldiriliyor) return;
      setMenu(false);
      kapat();
    };
    document.addEventListener('mousedown', disari);
    document.addEventListener('keydown', kacis);
    return () => {
      document.removeEventListener('mousedown', disari);
      document.removeEventListener('keydown', kacis);
    };
  }, [menu, pencere, benimMi, kaldiriliyor, kapat]);

  const kaldir = async () => {
    if (kaldiriliyor) return;
    setKaldiriliyor(true);
    setHata(null);
    try {
      await paylasimiArsivle(postId);
      onKaldirildi(postId);
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata && sorun.kod === 'satir-yok' ? 'Paylaşım kaldırılamadı; kulüpte duruyor.' : 'Paylaşım kaldırılamadı. Yeniden deneyebilirsin.');
      setKaldiriliyor(false);
    }
  };

  const Ikon = benimMi ? Archive : Flag;
  return (
    <div ref={kap} className="relative shrink-0">
      <button
        ref={tetik}
        type="button"
        onClick={() => setMenu((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label="Paylaşım seçenekleri"
        className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <MoreHorizontal aria-hidden className="h-5 w-5" />
      </button>
      {menu && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
          <button
            type="button"
            role="menuitem"
            autoFocus
            onClick={() => {
              setMenu(false);
              setPencere(true);
            }}
            className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-gray-800 hover:bg-gray-100 ${ODAK_HALKASI}`}
          >
            <Ikon aria-hidden className="h-4 w-4 text-gray-600" />
            {benimMi ? 'Kulüpten kaldır' : 'Şikâyet et'}
          </button>
          {benimMi && (
            <SilMenuSatiri
              onSec={() => {
                setMenu(false);
                tetik.current?.focus();
                setSilAcik(true);
              }}
            />
          )}
        </div>
      )}
      {silAcik && benimMi && <PaylasimSilOnayi postId={postId} onSilindi={onKaldirildi} onKapat={() => setSilAcik(false)} />}
      {pencere && !benimMi && (
        <SikayetPenceresi
          baslik="Paylaşımı şikâyet et"
          tamamMetni="Şikâyetin iletildi. StajımVar bu paylaşımı inceleyecek."
          gonder={(sebep, aciklama) => paylasimiSikayetEt(kullaniciId, postId, sebep, aciklama)}
          onKapat={kapat}
        />
      )}
      {pencere && benimMi && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby={baslikId} className="w-full max-w-sm space-y-3 rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <h2 id={baslikId} className="text-base font-extrabold text-gray-900">Paylaşımı kulüpten kaldır?</h2>
            <p className="text-sm leading-relaxed text-gray-600">Kulüpte kimse göremez ve geri getiremezsin.</p>
            {hata && <p role="alert" className="text-sm font-semibold text-rose-700">{hata}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" autoFocus onClick={kapat} disabled={kaldiriliyor} className={HAP}>Vazgeç</button>
              <button type="button" onClick={() => void kaldir()} disabled={kaldiriliyor} className={`${HAP} text-rose-700`}>
                {kaldiriliyor ? 'Kaldırılıyor…' : 'Kaldır'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
