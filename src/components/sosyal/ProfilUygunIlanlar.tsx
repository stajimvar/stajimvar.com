import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { listingSlug } from '../../lib/slug';
import { seninIcinSec, uygunlukOlcer } from '../../lib/senin-icin.mjs';
import { sonBasvuruDurumu } from '../../lib/ilan-kart-etiketleri.mjs';
import type { InternshipListing, StudentProfile } from '../../types';
import { CompanyLogo } from '../CompanyLogo';

/**
 * SANA UYGUN İLANLAR — profilin sol sütununda (kendi profilinde tek kutu).
 *
 * Seçim ana sayfadaki "Senin İçin" ile aynı kural ve aynı kayıtlar:
 * App'in her rotada zaten okuduğu katalog sayfası. Yeni istek yok, bu
 * yüzden profil açılışına bir şey eklenmiyor; katalog geç gelirse kutu da
 * geç geliyor ve altında kayacak bir içerik yok.
 *
 * EŞLEŞMEYEN İLAN YOK: ortak kural listeyi en yenilerle doldurabiliyor
 * (kademe 3). Başlık "sana uygun" diyor;
 * bölüme ya da şehre uymayan ilan bu başlığın altına yazılmıyor.
 */
const ADET = 3;
const HEDEF = '/staj-ilanlari';

function uygunIlanlar(ogrenci: StudentProfile, ilanlar: InternshipListing[] | undefined, adet = ADET): InternshipListing[] {
  const olc = uygunlukOlcer(ogrenci);
  const secim = ilanlar && olc ? seninIcinSec(ilanlar, ogrenci, { adet }) : null;
  return ((secim?.kayitlar ?? []) as InternshipListing[]).filter((i) => (olc?.(i)?.kademe ?? 3) < 3);
}

/** Kutu çizilecek mi; katalog inene kadar (`undefined`) "belki" yerine yeri ayrılıyor. */
export function uygunIlanKutusuVar(ogrenci: StudentProfile, ilanlar: InternshipListing[] | undefined): boolean {
  if (!uygunlukOlcer(ogrenci)) return false;
  return ilanlar === undefined || uygunIlanlar(ogrenci, ilanlar).length > 0;
}

export const ProfilUygunIlanlar: React.FC<{
  ogrenci: StudentProfile;
  ilanlar: InternshipListing[] | undefined;
  onNavigate: (yol: string) => void;
  /** Telefonda "Tümünü gör" başlığın sağında: alttaki satır sayfayı bir boy uzatıyordu. */
  ustteTumu?: boolean;
  /** Şu an yazılacak satır; `enCok` seçimin tavanı (sütun dengesi). */
  adet?: number;
  enCok?: number;
}> = ({ ogrenci, ilanlar, onNavigate, ustteTumu = false, adet = ADET, enCok = ADET }) => {
  const uygunlar = React.useMemo(() => uygunIlanlar(ogrenci, ilanlar, enCok), [ilanlar, ogrenci, enCok]);
  const secilenler = uygunlar.slice(0, adet);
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
      <ul data-denge="ilan" data-toplam={uygunlar.length} className="mt-2 divide-y divide-gray-100">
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
