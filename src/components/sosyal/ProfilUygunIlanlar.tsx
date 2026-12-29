import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { listingSlug } from '../../lib/slug';
import { ogrenciIlleri, profilUygunIlanlari } from '../../lib/uygun-ilanlar.mjs';
import { uygunSektorIlanlari, type UygunIlan } from '../../lib/queries/anasayfa';
import { sonBasvuruDurumu } from '../../lib/ilan-kart-etiketleri.mjs';
import type { InternshipListing, StudentProfile } from '../../types';
import { CompanyLogo } from '../CompanyLogo';

/**
 * SANA UYGUN İLANLAR — profilin sol sütununda, telefonda sayfa sonunda.
 *
 * Seçim `lib/uygun-ilanlar` (yalnız öğrencinin alanı). Yüklü katalog sayfası
 * tek başına yetmiyordu: alanın ilanı ilk sayfada olmayabiliyor. Bu yüzden
 * öğrencinin sektörü küçük bir sorguyla soruluyor, sekme başına bir kez.
 */
const ADET = 3;
const HEDEF = '/staj-ilanlari';
/* Katalog hiç gelmezse kutu iskelette kalmasın. */
const KATALOG_BEKLEME_MS = 5000;

/**
 * Kutunun ilanları; `undefined` = daha belli değil, yeri ayrılır.
 * `etkin` yalnız kutu çizilecekken: çizilmeyen kutu için istek atılmıyor.
 */
export function useUygunIlanlar(
  ogrenci: StudentProfile | null,
  katalog: InternshipListing[] | undefined,
  sektorId: string | null,
  etkin = true,
): UygunIlan[] | undefined {
  const iller = ogrenciIlleri(ogrenci).join('|');
  const anahtar = `${sektorId}|${iller}`;
  const [sunucu, setSunucu] = React.useState<{ anahtar: string; ilanlar: UygunIlan[] } | null>(null);
  const [beklemeBitti, setBeklemeBitti] = React.useState(false);

  React.useEffect(() => {
    if (!etkin || !sektorId) return;
    let iptal = false;
    const yaz = (ilanlar: UygunIlan[]) => !iptal && setSunucu({ anahtar, ilanlar });
    uygunSektorIlanlari(sektorId, iller ? iller.split('|') : []).then(yaz, () => yaz([]));
    return () => {
      iptal = true;
    };
  }, [etkin, sektorId, iller, anahtar]);

  const katalogBekliyor = etkin && katalog === undefined && !beklemeBitti;
  React.useEffect(() => {
    if (!katalogBekliyor) return;
    const sayac = setTimeout(() => setBeklemeBitti(true), KATALOG_BEKLEME_MS);
    return () => clearTimeout(sayac);
  }, [katalogBekliyor]);

  return React.useMemo(() => {
    const sektorIlanlari = !sektorId ? [] : sunucu?.anahtar === anahtar ? sunucu.ilanlar : undefined;
    if (!sektorIlanlari || katalogBekliyor) return undefined;
    return profilUygunIlanlari<UygunIlan>({ sektorIlanlari, katalog: katalog ?? [], ogrenci, sektorId });
  }, [sunucu, anahtar, katalogBekliyor, katalog, ogrenci, sektorId]);
}

/** Kutu çizilecek mi; belli olana kadar "belki" yerine yeri ayrılıyor. */
export function uygunIlanKutusuVar(ilanlar: readonly unknown[] | undefined): boolean {
  return ilanlar === undefined || ilanlar.length > 0;
}

/** Başkasının profilinde: istek yalnız sütun çizilip bu öğe kurulunca. */
export const BakaninUygunIlanlari: React.FC<{
  ogrenci: StudentProfile;
  katalog: InternshipListing[] | undefined;
  sektorId: string | null;
  onNavigate: (yol: string) => void;
}> = ({ ogrenci, katalog, sektorId, onNavigate }) => (
  <ProfilUygunIlanlar ilanlar={useUygunIlanlar(ogrenci, katalog, sektorId)} onNavigate={onNavigate} />
);

/* Üç satırlık kutunun yeri; ölçüler gerçek satırlarla aynı. */
const Iskelet: React.FC<{ ustteTumu: boolean }> = ({ ustteTumu }) => (
  <div aria-hidden className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <div className={`flex items-center ${ustteTumu ? 'h-11' : 'h-7'}`}>
      <span className="h-5 w-40 animate-pulse rounded bg-gray-100" />
    </div>
    <div className="mt-2 divide-y divide-gray-100">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <span className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-gray-100" />
          <span className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
        </div>
      ))}
    </div>
    {!ustteTumu && <div className="mt-1 h-11" />}
  </div>
);

export const ProfilUygunIlanlar: React.FC<{
  /** Seçilmiş ilanlar (`useUygunIlanlar`). */
  ilanlar: UygunIlan[] | undefined;
  onNavigate: (yol: string) => void;
  /** Telefonda "Tümünü gör" başlığın sağında: alttaki satır sayfayı bir boy uzatıyordu. */
  ustteTumu?: boolean;
  /** Şu an yazılacak satır (sütun dengesi). */
  adet?: number;
}> = ({ ilanlar, onNavigate, ustteTumu = false, adet = ADET }) => {
  if (!ilanlar) return <Iskelet ustteTumu={ustteTumu} />;
  const secilenler = ilanlar.slice(0, adet);
  if (secilenler.length === 0) return null;

  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
  const tumu = (
    <a
      href={HEDEF}
      onClick={git(HEDEF)}
      className={`${ustteTumu ? '' : 'mt-1 '}inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
    >
      Tümünü gör <ChevronRight aria-hidden className="h-4 w-4" />
    </a>
  );
  return (
    <section aria-labelledby="profil-uygun-ilanlar" className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="profil-uygun-ilanlar" className="text-lg font-extrabold text-gray-900">Sana uygun ilanlar</h2>
        {ustteTumu && tumu}
      </div>
      <ul data-denge="ilan" data-toplam={ilanlar.length} className="mt-2 divide-y divide-gray-100">
        {secilenler.map((ilan) => {
          const yol = `/ilan/${listingSlug(ilan)}`;
          const son = sonBasvuruDurumu(ilan.applicationDeadline);
          return (
            <li key={ilan.id}>
              <a href={yol} onClick={git(yol)} className={`group flex gap-3 rounded-lg py-3 ${ustteTumu ? 'items-center' : 'items-start'} ${ODAK_HALKASI}`}>
                <CompanyLogo name={ilan.companyName} logoUrl={ilan.companyLogo} className="h-12 w-12 shrink-0 rounded-xl p-1 text-sm" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold leading-snug text-gray-900 group-hover:text-blue-700">{ilan.title}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-gray-600">{ilan.companyName}</span>
                  {!ustteTumu && son?.kalanMetni && (
                    <span className={`mt-0.5 block text-[13px] font-bold ${son.yakin ? 'text-rose-700' : 'text-blue-700'}`}>
                      {son.kalanMetni}
                    </span>
                  )}
                </span>
                {ustteTumu &&
                  (son?.kalanMetni ? (
                    <span className={`shrink-0 text-[13px] font-bold ${son.yakin ? 'text-rose-700' : 'text-blue-700'}`}>{son.kalanMetni}</span>
                  ) : (
                    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
                  ))}
              </a>
            </li>
          );
        })}
      </ul>
      {!ustteTumu && tumu}
    </section>
  );
};
