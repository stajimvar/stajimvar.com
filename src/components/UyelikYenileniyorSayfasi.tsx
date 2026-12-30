import React, { useEffect } from 'react';
import { ILAN_GONDERME_EPOSTASI, UYELIK_YENILENIYOR } from '../lib/acik-site.mjs';

/** Üye girişi kapalıyken profil, mesaj, kulüp gibi hesap isteyen adreslerin yerine çizilen sayfa. */
export const UyelikYenileniyorSayfasi: React.FC<{ onNavigate: (yol: string) => void }> = ({ onNavigate }) => {
  useEffect(() => {
    const eski = document.title;
    document.title = `${UYELIK_YENILENIYOR.baslik} | StajımVar`;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, follow';
    document.head.appendChild(robots);
    return () => {
      document.title = eski;
      robots.remove();
    };
  }, []);
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16 pb-[calc(120px+env(safe-area-inset-bottom))]">
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <h1 className="text-xl font-extrabold text-gray-900">{UYELIK_YENILENIYOR.baslik}</h1>
        <p className="text-sm leading-relaxed text-gray-700">{UYELIK_YENILENIYOR.ogrenci}</p>
        <p className="text-sm leading-relaxed text-gray-700">
          {UYELIK_YENILENIYOR.hesapTalebi}{' '}
          <a className="font-semibold text-blue-700 hover:underline" href={`mailto:${ILAN_GONDERME_EPOSTASI}`}>
            {ILAN_GONDERME_EPOSTASI}
          </a>
        </p>
        <a
          href="/staj-ilanlari"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/staj-ilanlari');
          }}
          className="inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Staj ilanlarına bak
        </a>
      </div>
    </main>
  );
};
