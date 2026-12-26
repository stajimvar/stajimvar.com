import React from 'react';
import { AutocompleteField } from './AutocompleteField';
import { TR_UNIVERSITIES } from '../data/turkeyData';
import { useDunyaOkullari } from '../lib/dunyaOkullari';
import { OKUL_ILETISIM, okulOnerileri } from '../lib/gercek-okul.mjs';

/**
 * OKUL ALANI (26 Aralık 2026) — okulun yazıldığı bütün formlarda aynı alan.
 *
 * Okul yalnız gerçek okul listesinden kabul ediliyor (gercek-okul.mjs);
 * öneriler önce Türkiye, sonra dünya. Sonuç çıkmayınca kişi çıkmazda
 * kalmasın diye nereye yazacağı söyleniyor. Bağlantı e-posta: alan kapatılamayan
 * pencerede ve başvuru penceresinde de duruyor, sayfa bağlantısı formu
 * kaybettirirdi.
 */
export const OkulAlani: React.FC<{
  id: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
  required?: boolean;
  klavyeDuzeni?: boolean;
  /** Ek eğitimin düzeyi; lisede liste yok, "listede yoksa" notu çizilmiyor. */
  duzey?: string;
}> = ({ duzey, value, ...alan }) => {
  const dunya = useDunyaOkullari();
  const eslestir = React.useCallback(
    (aranan: string, _secenekler: string[], enFazla: number) => okulOnerileri(aranan, dunya, enFazla),
    [dunya],
  );
  /* Dünya listesi gelmeden "listede yok" denmiyor: bilinmiyor. */
  const sonucYok =
    duzey !== 'lise' && dunya !== null && value.trim().length >= 3 && okulOnerileri(value, dunya, 1).length === 0;
  return (
    <>
      <AutocompleteField
        {...alan}
        value={value}
        options={TR_UNIVERSITIES}
        eslestir={eslestir}
        placeholder="Yazmaya başla, listeden seç"
      />
      {sonucYok && (
        <p role="status" className="mt-1 text-xs leading-relaxed text-gray-600">
          Okulun listede yoksa{' '}
          <a href={`mailto:${OKUL_ILETISIM}`} className="font-semibold text-blue-700 underline">
            bize yaz
          </a>
          .
        </p>
      )}
    </>
  );
};
