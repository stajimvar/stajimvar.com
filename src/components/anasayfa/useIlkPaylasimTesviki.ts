import React from 'react';
import { profilPaylasimiVarMi } from '../../lib/queries/sosyal';

const anahtar = (id: string) => `stajimvar:paylasimi-var:${id}`;

/**
 * Hiç profil paylaşımı olmayan öğrenci mi?
 *
 * Tek satırlık bir okuma; "var" cevabı bir daha değişmediği için cihazda
 * tutuluyor ve sonraki açılışlarda istek atılmıyor. Cevap gelmediyse ya da
 * okunamadıysa `false`: paylaşımı olana "hiç paylaşmadın" demektense afiş
 * hiç çıkmıyor.
 */
export function useIlkPaylasimTesviki(kullaniciId: string | null): [boolean, () => void] {
  const [yokOlan, setYokOlan] = React.useState<string | null>(null);
  const paylasti = React.useCallback(() => {
    setYokOlan(null);
    try {
      if (kullaniciId) window.localStorage.setItem(anahtar(kullaniciId), '1');
    } catch {
      /* Depolama kapalı: sonraki açılışta yeniden sorulur. */
    }
  }, [kullaniciId]);
  React.useEffect(() => {
    if (!kullaniciId) return;
    try {
      if (window.localStorage.getItem(anahtar(kullaniciId))) return;
    } catch {
      /* Depolama kapalı: soruluyor. */
    }
    let iptal = false;
    profilPaylasimiVarMi(kullaniciId)
      .then((var_) => {
        if (iptal) return;
        if (var_) paylasti();
        else setYokOlan(kullaniciId);
      })
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kullaniciId, paylasti]);
  return [Boolean(kullaniciId) && yokOlan === kullaniciId, paylasti];
}
