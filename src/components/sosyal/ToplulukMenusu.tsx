import React from 'react';
import { Compass, Home, Layers, Shield, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/**
 * TOPLULUK MENÜSÜ — geniş ekranda sol sütun, telefonda sayfanın başında
 * tek satır (`kisa`)
 *
 * Yalnız var olan bölümler: Akış, Kulüpler, Üyeler (alanındaki öğrenciler),
 * Keşfet (ilişkili alanlar) ve /topluluklar'daki gerçek kurallar. Paylaşım
 * türleri burada yok: aynı süzgeç akışın üstündeki sekmelerde ve bir süzgeç
 * ekranda iki kontrolle tekrarlanmıyor (kullanıcı kuralı).
 *
 * 28 Aralık 2026 (kullanıcı tasarımı): başlık, tanıtım cümlesi ve kurallar
 * kutusu kalktı; kurallar menünün beşinci satırı. Telefonda beş öğe satıra
 * eşit bölünüyor, yana kaydırma yok; "Kurallar" bu yüzden kısa.
 */
export const ToplulukMenusu: React.FC<{
  bolum: string;
  onNavigate: (yol: string) => void;
  kisa?: boolean;
}> = ({ bolum, onNavigate, kisa = false }) => {
  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
  const ogeler = [
    { yol: '/agim', etiket: 'Akış', ikon: Home, secili: bolum === 'akis' },
    { yol: '/topluluklar', etiket: 'Kulüpler', ikon: Layers, secili: false },
    { yol: '/agim/alanim', etiket: 'Üyeler', ikon: Users, secili: bolum === 'alanim' },
    { yol: '/agim/kesfet', etiket: 'Keşfet', ikon: Compass, secili: bolum === 'kesfet' },
    { yol: '/topluluklar#kulup-kurallari', etiket: 'Topluluk kuralları', kisaEtiket: 'Kurallar', ikon: Shield, secili: false },
  ];
  return (
    <nav
      aria-label="Topluluk"
      className={kisa ? 'border-b border-gray-200 bg-white px-1.5 py-1' : 'rounded-2xl border border-gray-200 bg-white p-3 shadow-sm'}
    >
      <ul className={kisa ? 'grid grid-cols-5' : 'space-y-0.5'}>
        {ogeler.map((o) => {
          const Ikon = o.ikon;
          return (
            <li key={o.yol}>
              <a
                href={o.yol}
                onClick={git(o.yol)}
                aria-current={o.secili ? 'page' : undefined}
                className={`flex items-center rounded-xl ${RENK_GECISI} ${ODAK_HALKASI} ${
                  kisa ? 'min-h-13 flex-col justify-center gap-0.5 text-[13px]' : 'min-h-12 gap-3 px-3 text-[15px]'
                } ${o.secili ? 'bg-blue-50 font-bold text-blue-700' : 'font-semibold text-gray-800 hover:bg-gray-50'}`}
              >
                <Ikon aria-hidden className="h-5 w-5 shrink-0" />
                {kisa ? o.kisaEtiket ?? o.etiket : o.etiket}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
