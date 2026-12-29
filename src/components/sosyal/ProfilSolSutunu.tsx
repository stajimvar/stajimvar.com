import React from 'react';
import type { InternshipListing, StudentProfile } from '../../types';
import { ILAN_ARALIGI, ILK_ADET, sutunDengesi } from '../../lib/sutun-dengesi.mjs';
import { ProfilOnerileri } from './ProfilOnerileri';
import { ProfilUygunIlanlar } from './ProfilUygunIlanlar';

/**
 * KENDİ PROFİLİNİN SOL SÜTUNU (29 Aralık 2026, kullanıcı isteği): uygun
 * ilanlar, altında kişi önerileri. Satır sayıları sağ sütunun boyuna göre
 * (`sutunDengesi`) ki iki yan aynı yerde bitsin.
 *
 * Kişiler okunup bitene kadar sayılar oynamıyor: önce ilanla doldurulup
 * kişiler gelince geri kısaltılsaydı satırlar kullanıcının gözü önünde
 * gidip gelirdi.
 */
export const ProfilSolSutunu: React.FC<{
  ogrenci: StudentProfile;
  ilanlar: InternshipListing[] | undefined;
  bolumId: string | null;
  onNavigate: (yol: string) => void;
  /** Ne ilan ne kişi varsa sütunun tek kartı; 330 piksellik yer boş kalmasın. */
  bosKart?: React.ReactNode;
  onKisiler: (kisiVar: boolean) => void;
  /** Boyu ölçülen sağ sütun. */
  sagKutu: HTMLElement | null;
}> = ({ ogrenci, ilanlar, bolumId, onNavigate, bosKart, onKisiler, sagKutu }) => {
  const kutu = React.useRef<HTMLDivElement>(null);
  const [adet, setAdet] = React.useState({ ilan: ILK_ADET, kisi: ILK_ADET });
  const [kisilerBitti, setKisilerBitti] = React.useState(false);
  const bitti = React.useCallback(
    (kisiVar: boolean) => {
      setKisilerBitti(true);
      onKisiler(kisiVar);
    },
    [onKisiler],
  );
  const olculen = React.useRef({ girdi: '', farklar: new Map<string, number>() });

  const hesapla = React.useCallback(() => {
    const sol = kutu.current;
    if (!sol || !sagKutu || !kisilerBitti) return;
    const oku = (ad: string) => {
      const liste = sol.querySelector<HTMLElement>(`[data-denge="${ad}"]`);
      const satirlar = liste ? [...liste.children] : [];
      return {
        adet: satirlar.length,
        toplam: Number(liste?.dataset.toplam ?? 0),
        satir: satirlar.length ? (liste as HTMLElement).offsetHeight / satirlar.length : 0,
      };
    };
    const ilan = oku('ilan');
    const kisi = oku('kisi');
    const girdi = `${sagKutu.offsetHeight}/${ilan.toplam}/${kisi.toplam}`;
    if (olculen.current.girdi !== girdi) olculen.current = { girdi, farklar: new Map() };
    const fark = sagKutu.offsetHeight - sol.offsetHeight;
    olculen.current.farklar.set(`${ilan.adet}-${kisi.adet}`, fark);
    const yeni = sutunDengesi(fark, ilan, kisi, olculen.current.farklar);
    if (yeni.ilan !== ilan.adet || yeni.kisi !== kisi.adet) setAdet(yeni);
  }, [sagKutu, kisilerBitti]);

  /* Boyamadan önce: satırlar ekranda bir kare fazla görünüp kaybolmasın. */
  React.useLayoutEffect(hesapla, [hesapla, adet, ilanlar]);
  React.useEffect(() => {
    if (!sagKutu || typeof ResizeObserver !== 'function') return;
    const gozlemci = new ResizeObserver(hesapla);
    gozlemci.observe(sagKutu);
    return () => gozlemci.disconnect();
  }, [sagKutu, hesapla]);

  return (
    /* Sağ sütunla aynı en küçük yazı. */
    <div ref={kutu} className="space-y-4 [&_.text-xs]:text-[13px]">
      {bosKart}
      <ProfilUygunIlanlar ogrenci={ogrenci} ilanlar={ilanlar} onNavigate={onNavigate} adet={adet.ilan} enCok={ILAN_ARALIGI[1]} />
      {/* Katalog inmeden çizilseydi ilan kutusu gelince aşağı kayardı. */}
      {ilanlar !== undefined && (
        <ProfilOnerileri kullaniciId={ogrenci.id} bolumId={bolumId} onNavigate={onNavigate} adet={adet.kisi} onBitti={bitti} />
      )}
    </div>
  );
};
