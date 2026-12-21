import React from 'react';
import { ChevronRight } from 'lucide-react';
import { CompanyLogo } from './CompanyLogo';
import { fetchOpportunities, type Opportunity } from '../lib/opportunities';
import { FIRSAT_ARAMA_EN_AZ, firsatEslesmeleri, firsatKategoriEtiketi } from '../lib/firsat-aramasi.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';

/* Fırsatlar oturumda bir kez okunuyor; her harfte yeniden istek yok. Hata
   olursa önbellek sıfırlanıyor ki sonraki arama yeniden denesin. */
let onbellek: Promise<Opportunity[]> | null = null;
const firsatlariGetir = () =>
  (onbellek ??= fetchOpportunities().catch((e) => {
    onbellek = null;
    throw e;
  }));

/**
 * Arama teriminin burs ve diğer fırsatlarda eşleşenleri (lib/firsat-aramasi).
 * Ana sayfa arama kutusu "Staj, burs veya şirket ara" dediği için ilan
 * sonuçlarının yanında duruyor (21 Aralık 2026, kullanıcı kararı).
 * Eşleşme yoksa, fırsatlar okunamadıysa ya da henüz gelmediyse hiçbir şey
 * çizilmiyor — boş başlık yok; ilan listesi bu bloğu beklemiyor.
 */
export const FirsatSonuclari: React.FC<{
  arama: string;
  onNavigate?: (yol: string) => void;
}> = ({ arama, onNavigate }) => {
  const [firsatlar, setFirsatlar] = React.useState<Opportunity[] | null>(null);
  const aramaVar = arama.trim().length >= FIRSAT_ARAMA_EN_AZ;

  React.useEffect(() => {
    if (!aramaVar || firsatlar) return;
    let iptal = false;
    firsatlariGetir()
      .then((f) => {
        if (!iptal) setFirsatlar(f);
      })
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [aramaVar, firsatlar]);

  const { ilkler, toplam } = React.useMemo(
    () => (aramaVar && firsatlar ? firsatEslesmeleri(firsatlar, arama) : { ilkler: [], toplam: 0 }),
    [arama, aramaVar, firsatlar],
  );
  if (!toplam) return null;

  const git = (yol: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(yol);
  };
  const tumu = `/firsatlar?q=${encodeURIComponent(arama.trim())}`;

  return (
    <section aria-labelledby="firsat-sonuclari" className="mb-3 rounded-2xl border border-gray-200 bg-white p-3" data-firsat-sonuclari>
      <div className="flex items-center justify-between gap-3 px-1 pb-1.5">
        <h2 id="firsat-sonuclari" className="text-xs font-bold uppercase tracking-wider text-gray-600">
          Burslar ve fırsatlar
        </h2>
        {toplam > ilkler.length && (
          <a href={tumu} onClick={git(tumu)} className={`inline-flex min-h-11 items-center text-xs font-bold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}>
            Tümünü gör ({toplam})
          </a>
        )}
      </div>
      <ul className="divide-y divide-gray-100">
        {(ilkler as Opportunity[]).map((f) => {
          const yol = `/firsatlar/${f.slug}`;
          const etiket = firsatKategoriEtiketi(f);
          return (
            <li key={f.id}>
              <a href={yol} onClick={git(yol)} className={`flex min-h-11 items-center gap-3 rounded-xl px-1 py-2 hover:bg-gray-50 ${ODAK_HALKASI}`}>
                <CompanyLogo name={f.organizationName} logoUrl={f.organizationLogoUrl} className="h-9 w-9 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold leading-snug text-gray-900">{f.title}</span>
                  <span className="block truncate text-xs text-gray-500">
                    {etiket ? `${etiket} · ` : ''}
                    {f.organizationName}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
