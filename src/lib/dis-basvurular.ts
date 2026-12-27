import * as React from 'react';
import { fetchBasvuruTakibi } from './queries';

const BOS: ReadonlySet<string> = new Set();

/**
 * Öğrencinin "Başvurdum" dediği dış ilanlar. Dış bağlantıya tıklamak kayıt
 * açmıyor; satır yalnız o düğmeyle yazılıyor. "Vazgeçtim" yapılan sayılmıyor.
 * Okunamazsa küme boş: etiket çizilmiyor, yanlış bir şey söylenmiyor.
 */
export function useDisBasvurular(ogrenciId: string | null): ReadonlySet<string> {
  const [kayit, setKayit] = React.useState<{ kim: string; idler: ReadonlySet<string> } | null>(null);
  React.useEffect(() => {
    if (!ogrenciId) return;
    let iptal = false;
    fetchBasvuruTakibi()
      .then((satirlar) => {
        if (iptal) return;
        const idler = satirlar
          .filter((s) => s.channel === 'external' && s.listingId && s.personalStatus !== 'vazgectim')
          .map((s) => s.listingId as string);
        setKayit({ kim: ogrenciId, idler: new Set(idler) });
      })
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [ogrenciId]);
  /* Hesap değişince eskisinin işaretleri bir an bile görünmesin. */
  return kayit && kayit.kim === ogrenciId ? kayit.idler : BOS;
}
