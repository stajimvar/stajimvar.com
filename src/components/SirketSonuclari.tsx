import React from 'react';
import { ChevronRight } from 'lucide-react';
import { CompanyLogo } from './CompanyLogo';
import { fetchSirketAdlari } from '../lib/queries';
import { SIRKET_ARAMA_EN_AZ, sirketEslesmeleri } from '../lib/sirket-aramasi.mjs';

type Sirket = { name: string; slug: string; logo_url: string | null; industry: string | null };

/* Şirket listesi oturumda bir kez okunuyor; arama her harfte yeniden istek atmıyor. */
let onbellek: Promise<Sirket[]> | null = null;
const sirketleriGetir = () => (onbellek ??= fetchSirketAdlari());

/**
 * Aranan metinle adı eşleşen şirket profilleri (lib/sirket-aramasi).
 * İlanı olmayan şirket de çıkıyor: profil sayfası açık ilan olmasa da var.
 */
export const SirketSonuclari: React.FC<{
  arama: string;
  onNavigate?: (yol: string) => void;
}> = ({ arama, onNavigate }) => {
  const [sirketler, setSirketler] = React.useState<Sirket[] | null>(null);
  const aramaVar = arama.trim().length >= SIRKET_ARAMA_EN_AZ;

  React.useEffect(() => {
    if (!aramaVar || sirketler) return;
    let iptal = false;
    sirketleriGetir().then((s) => { if (!iptal) setSirketler(s); });
    return () => { iptal = true; };
  }, [aramaVar, sirketler]);

  const eslesen = React.useMemo(
    () => (aramaVar && sirketler ? (sirketEslesmeleri(sirketler, arama) as Sirket[]) : []),
    [arama, aramaVar, sirketler],
  );
  if (!eslesen.length) return null;

  return (
    <section aria-labelledby="sirket-sonuclari" className="mb-3 rounded-2xl border border-gray-200 bg-white p-3" data-sirket-sonuclari>
      <h2 id="sirket-sonuclari" className="px-1 pb-1.5 text-xs font-bold uppercase tracking-wider text-gray-600">
        Şirketler
      </h2>
      <ul className="divide-y divide-gray-100">
        {eslesen.map((s) => {
          const yol = `/sirket/${s.slug}`;
          return (
            <li key={s.slug}>
              <a
                href={yol}
                onClick={(e) => {
                  if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onNavigate(yol);
                }}
                className="flex min-h-11 items-center gap-3 rounded-xl px-1 py-2 hover:bg-gray-50"
              >
                <CompanyLogo name={s.name} logoUrl={s.logo_url ?? undefined} className="h-9 w-9 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-gray-900">{s.name}</span>
                  {s.industry && <span className="block truncate text-xs text-gray-500">{s.industry}</span>}
                </span>
                <span className="shrink-0 text-xs font-semibold text-blue-700">Profili gör</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
