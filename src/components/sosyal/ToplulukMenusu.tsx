import React from 'react';
import { ChevronRight, Compass, Home, Layers, Megaphone, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/**
 * TOPLULUK MENÜSÜ — geniş ekranda sol sütun (20 Aralık 2026, kullanıcı tasarımı)
 *
 * Yalnız var olan bölümler: Akış, Sektör Kulüpleri, Üyeler (alanındaki
 * öğrenciler), Keşfet (ilişkili alanlar). Tasarımdaki Etkinlikler /
 * Projeler / Soru & Cevap bağlantıları ayrıca konmadı: aynı süzgeç akışın
 * üstündeki tür seçicisinde var ve bir süzgeç ekranda iki kontrolle
 * tekrarlanmıyor (kullanıcı kuralı). Kurallar kartı /topluluklar'daki
 * gerçek kurallara gidiyor.
 */
export const ToplulukMenusu: React.FC<{
  bolum: string;
  onNavigate: (yol: string) => void;
}> = ({ bolum, onNavigate }) => {
  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
  const ogeler = [
    { yol: '/agim', etiket: 'Akış', ikon: Home, secili: bolum === 'akis' },
    { yol: '/topluluklar', etiket: 'Sektör Kulüpleri', ikon: Layers, secili: false },
    { yol: '/agim/alanim', etiket: 'Üyeler', ikon: Users, secili: bolum === 'alanim' },
    { yol: '/agim/kesfet', etiket: 'Keşfet', ikon: Compass, secili: bolum === 'kesfet' },
  ];
  return (
    <nav aria-label="Topluluk" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">Topluluk</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
        StajımVar’ın öğrenci topluluğu. Kulüpler, deneyimler, projeler ve daha fazlası.
      </p>
      <ul className="mt-4 space-y-1">
        {ogeler.map((o) => {
          const Ikon = o.ikon;
          return (
            <li key={o.yol}>
              <a
                href={o.yol}
                onClick={git(o.yol)}
                aria-current={o.secili ? 'page' : undefined}
                className={`relative flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold ${RENK_GECISI} ${ODAK_HALKASI} ${
                  o.secili ? 'bg-blue-50 text-blue-700' : 'text-gray-800 hover:bg-gray-50'
                }`}
              >
                {o.secili && <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-blue-600" />}
                <Ikon aria-hidden className="h-5 w-5" />
                {o.etiket}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 rounded-xl bg-slate-50 p-4">
        <p className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <Megaphone aria-hidden className="h-5 w-5 text-gray-700" /> Topluluk Kuralları
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
          Daha verimli ve saygılı bir ortam için topluluk kurallarını incele.
        </p>
        <a
          href="/topluluklar#kulup-kurallari"
          onClick={git('/topluluklar#kulup-kurallari')}
          className={`mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          Kuralları Gör <ChevronRight aria-hidden className="h-4 w-4" />
        </a>
      </div>
    </nav>
  );
};
