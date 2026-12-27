import * as React from 'react';
import { fetchSavedListingIds, toggleSavedListing } from './opportunities';

/**
 * Şehir, konu ve bölüm sayfalarında kaydetme. `ogrenciId` yoksa düğme
 * girişe götürüyor ve hiçbir istek atılmıyor. `kaydet` sabit başvuru:
 * `memo`lu kartlar her çizimde yenilenmesin.
 */
export function useKayitliIlanlar(ogrenciId: string | null, onGirisGerekli: () => void) {
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(() => new Set());
  React.useEffect(() => {
    setKayitlilar(new Set());
    if (!ogrenciId) return;
    let iptal = false;
    fetchSavedListingIds(ogrenciId)
      .then((idler) => !iptal && setKayitlilar(new Set(idler)))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [ogrenciId]);

  const guncel = React.useRef({ kayitlilar, onGirisGerekli });
  guncel.current = { kayitlilar, onGirisGerekli };
  const kaydet = React.useCallback(
    (ilanId: string) => {
      if (!ogrenciId) return guncel.current.onGirisGerekli();
      const kayitliydi = guncel.current.kayitlilar.has(ilanId);
      const yaz = (ekle: boolean) =>
        setKayitlilar((onceki) => {
          const yeni = new Set(onceki);
          if (ekle) yeni.add(ilanId);
          else yeni.delete(ilanId);
          return yeni;
        });
      yaz(!kayitliydi);
      /* Sunucu kabul etmezse görünüm geri alınıyor (ilan listesiyle aynı). */
      toggleSavedListing(ogrenciId, ilanId, kayitliydi).catch(() => yaz(kayitliydi));
    },
    [ogrenciId],
  );
  return { kayitlilar, kaydet };
}
