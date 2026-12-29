import React from 'react';
import { gecikmeli } from '../../lib/gecikmeli';
import { pencereGizliMi } from '../../lib/mesaj-pencereleri.mjs';
import { useGenisEkran } from '../sosyal/useGenisEkran';
import { usePencereDurumu } from '../../lib/mesaj-pencere-deposu';

/* Ekran kodu ilk pencerede iniyor; ilk yük büyümüyor. */
const MesajPencereleri = gecikmeli(() =>
  import('./MesajPencereleri').then((m) => ({ default: m.MesajPencereleri })),
);

/**
 * App kabuğunun kardeşi: adres değişince sökülmüyor. Dar ekranda,
 * /mesajlar'da ve oturumsuzken hiçbir şey çizmiyor (açık pencereler
 * depoda kalıyor, sayfadan çıkınca geri geliyor).
 */
export const MesajPenceresiKatmani: React.FC = () => {
  const { benId, yol, pencereler } = usePencereDurumu();
  const genis = useGenisEkran();
  if (!benId || !genis || pencereler.length === 0 || pencereGizliMi(yol)) return null;
  return (
    <React.Suspense fallback={null}>
      <MesajPencereleri key={benId} benId={benId} pencereler={pencereler} />
    </React.Suspense>
  );
};
