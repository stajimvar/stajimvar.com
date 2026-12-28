import React from 'react';
import { hareketDeposu } from '../../lib/kulup-hareketleri.mjs';
import { kulupBakildiBildir, kulupHareketleriGetir } from '../../lib/queries/sosyal';

const depo = hareketDeposu({ getir: kulupHareketleriGetir, bildir: kulupBakildiBildir });

/** Sayılar; sayfa açılınca ve pencere öne gelince tazeleniyor, zamanlayıcı yok. */
export function useKulupHareketleri(kullaniciId: string | null): ReadonlyMap<string, number> {
  React.useEffect(() => {
    if (!kullaniciId) return;
    const tazele = () => {
      if (document.visibilityState === 'visible') void depo.tazele(kullaniciId);
    };
    tazele();
    /* `focus`: yan yana iki pencerede sekme hiç gizlenmiyor. */
    window.addEventListener('focus', tazele);
    document.addEventListener('visibilitychange', tazele);
    return () => {
      window.removeEventListener('focus', tazele);
      document.removeEventListener('visibilitychange', tazele);
    };
  }, [kullaniciId]);
  return React.useSyncExternalStore(depo.abone, depo.oku, depo.oku);
}

/**
 * Açık kulüp "bakıldı" sayılıyor, ama YALNIZ paylaşımları ekrana geldikten
 * sonra: yükleme hata verirse rozet duruyor. Kulüp açıkken yeni bir şey
 * yazıldıysa önce liste tazeleniyor, sonra bakılmış oluyor; yoksa görülmemiş
 * yazının rozeti silinirdi.
 */
export function useKulupBakisi(
  sektorId: string,
  kullaniciId: string | null,
  akis: { okumaNo: number; bastanTazele: () => void },
) {
  const hareketler = useKulupHareketleri(kullaniciId);
  const { okumaNo, bastanTazele } = akis;
  React.useEffect(() => {
    if (!kullaniciId || okumaNo === 0) return;
    const bak = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', bak);
      void depo.bakildi(sektorId);
    };
    /* Arka plan sekmesinde yüklendiyse henüz görülmedi. */
    document.addEventListener('visibilitychange', bak);
    bak();
    return () => document.removeEventListener('visibilitychange', bak);
  }, [sektorId, kullaniciId, okumaNo]);

  /* Yalnız yeni sayı gelince: ilk yükleme kendi yolunda, `okumaNo` onu tetiklemiyor. */
  const okundu = React.useRef(false);
  okundu.current = okumaNo > 0;
  React.useEffect(() => {
    if (okundu.current && (hareketler.get(sektorId) ?? 0) > 0) bastanTazele();
  }, [hareketler, sektorId, bastanTazele]);
}
