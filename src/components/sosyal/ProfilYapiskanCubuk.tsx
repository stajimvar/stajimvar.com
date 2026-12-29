import React from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/**
 * KAYDIRINCA ÜSTTE KALAN PROFİL ÇUBUĞU — yalnız telefonda, yalnız kendi
 * profilinde (29 Aralık 2026, kullanıcı onaylı görsel).
 *
 * SİTE BAŞLIĞIYLA TEK KARAR: başlığın gizlenip gelmesini Header veriyor
 * (alt menüyle aynı kaydırma kuralı) ve yerini `--site-basligi`ne yazıyor.
 * Çubuk o değer kadar aşağıda duruyor; iki ayrı kaydırma kuralı olsaydı
 * küçük bir farkta üst üste binerlerdi.
 *
 * AKIŞTA YERİ YOK: `body`ye çizilen sabit katman, açılınca sayfa kaymıyor.
 * Sayfadaki sekmeler çubuktaki sekmelerin altına girdiği anda açılıyor.
 */
export const ProfilYapiskanCubuk: React.FC<{
  ad: string;
  avatar: React.ReactNode;
  sekmeler: React.ReactNode;
  /** Sayfadaki sekme satırı: ölçü oradan alınıyor. */
  capa: React.RefObject<HTMLElement | null>;
  onPaylas: () => void;
}> = ({ ad, avatar, sekmeler, capa, onPaylas }) => {
  const [acik, setAcik] = React.useState(false);
  const sekmeRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const olc = () => {
      if (!capa.current || !sekmeRef.current) return;
      const y = capa.current.getBoundingClientRect().top;
      const satir = sekmeRef.current.offsetTop;
      /* Başlık gizliyken de tam boyu: yukarı kayınca geri geliyor, çubuk o anda kapanıp açılmasın. */
      const baslik = parseFloat(document.documentElement.style.getPropertyValue('--site-basligi-boyu')) || 0;
      setAcik((a) => (a ? y < satir + baslik : y <= satir));
    };
    olc();
    window.addEventListener('scroll', olc, { passive: true });
    window.addEventListener('resize', olc);
    return () => {
      window.removeEventListener('scroll', olc);
      window.removeEventListener('resize', olc);
    };
  }, [capa]);

  React.useEffect(() => {
    const bildir = (deger: boolean) => {
      window.dispatchEvent(new CustomEvent('stajimvar:profil-cubugu', { detail: deger }));
    };
    bildir(acik);
    return () => bildir(false);
  }, [acik]);

  return createPortal(
    <div
      data-profil-cubugu
      inert={!acik}
      style={{ transform: 'translateY(var(--site-basligi, 0px))' }}
      className={`fixed inset-x-0 top-0 z-30 border-b border-gray-200 bg-white px-4 transition-transform duration-200 motion-reduce:transition-none [html[data-site-basligi=gizli]_&]:pt-[env(safe-area-inset-top)] ${
        acik ? '' : 'invisible'
      }`}
    >
      <div className="flex h-14 items-center gap-3">
        {avatar}
        <p className="min-w-0 flex-1 truncate text-base font-extrabold text-gray-900">{ad}</p>
        <button
          type="button"
          onClick={onPaylas}
          className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <Plus aria-hidden className="h-4 w-4" /> Paylaş
        </button>
      </div>
      <div ref={sekmeRef}>{sekmeler}</div>
    </div>,
    document.body,
  );
};
