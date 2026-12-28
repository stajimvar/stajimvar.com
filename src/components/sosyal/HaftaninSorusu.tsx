import React from 'react';
import { CircleHelp } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/**
 * HAFTANIN SORUSU (28 Aralık 2026, kullanıcı tasarımı)
 *
 * Boş kutu yerine cevaplanacak bir şey: düğme, paylaşım kutusunu bu soru
 * yazılı hâlde açıyor. Cevap sıradan bir paylaşım; kart sayı ya da cevap
 * listesi göstermiyor, çünkü böyle bir veri tutulmuyor.
 */
export const HaftaninSorusu: React.FC<{ soru: string; onCevapla: () => void; kisa?: boolean }> = ({
  soru,
  onCevapla,
  kisa = false,
}) => (
  <section
    aria-labelledby="haftanin-sorusu"
    className={`bg-gradient-to-br from-blue-600 to-blue-900 text-white ${
      kisa ? 'mx-2.5 mt-3 flex items-center gap-3 rounded-2xl py-2.5 pl-3.5 pr-3' : 'rounded-2xl p-5 shadow-sm'
    }`}
  >
    <div className="min-w-0 flex-1">
      <h2 id="haftanin-sorusu" className="flex items-center gap-2 text-[13px] font-bold text-blue-100">
        <CircleHelp aria-hidden className="h-[18px] w-[18px]" /> Haftanın sorusu
      </h2>
      <p className={kisa ? 'mt-0.5 text-[15px] font-bold leading-snug' : 'mt-2.5 text-[19px] font-extrabold leading-snug'}>
        {soru}
      </p>
    </div>
    <button
      type="button"
      onClick={onCevapla}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full bg-white px-4 text-sm font-bold text-blue-700 hover:bg-blue-50 ${kisa ? '' : 'mt-4'} ${RENK_GECISI} ${ODAK_HALKASI}`}
    >
      {kisa ? 'Cevapla' : 'Cevabını paylaş'}
    </button>
  </section>
);
