import React from 'react';
import { Bookmark, X } from 'lucide-react';
import { CIHAZ_SAHIBI, KAYITLI_ILAN_ANAHTARI, KAYIT_OLAYI, cihazKayitlari, cihazKaydiYaz } from '../lib/cihaz-kayitlari.mjs';
import { fetchKayitliIlanOzetleri, type KayitliIlanOzeti } from '../lib/opportunities';
import { listingSlug } from '../lib/slug';

/**
 * Bu cihazda kaydedilen ilanlar (üyeliksiz). Kayıt yokken hiç çizilmiyor.
 * Yayından kalkan ilan listede görünmüyor.
 */
export const CihazKayitlari: React.FC<{ onNavigate: (yol: string) => void }> = ({ onNavigate }) => {
  const [idler, setIdler] = React.useState<string[]>(() => (CIHAZ_SAHIBI ? cihazKayitlari(KAYITLI_ILAN_ANAHTARI) : []));
  const [ilanlar, setIlanlar] = React.useState<KayitliIlanOzeti[]>([]);
  React.useEffect(() => {
    if (!CIHAZ_SAHIBI) return;
    const oku = () => setIdler(cihazKayitlari(KAYITLI_ILAN_ANAHTARI));
    window.addEventListener(KAYIT_OLAYI, oku);
    return () => window.removeEventListener(KAYIT_OLAYI, oku);
  }, []);
  const anahtar = idler.join(',');
  React.useEffect(() => {
    if (!anahtar) {
      setIlanlar([]);
      return;
    }
    let iptal = false;
    fetchKayitliIlanOzetleri(anahtar.split(','))
      .then((v) => !iptal && setIlanlar(v))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [anahtar]);
  if (ilanlar.length === 0) return null;

  return (
    <details className="mb-4 rounded-2xl border border-gray-200 bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 text-sm font-bold text-gray-900">
        <Bookmark aria-hidden className="h-4 w-4 fill-blue-600 text-blue-600" />
        Kaydettiklerin ({ilanlar.length})
      </summary>
      <ul className="divide-y divide-gray-100 border-t border-gray-100">
        {ilanlar.map((ilan) => {
          const yol = `/ilan/${listingSlug(ilan)}`;
          return (
            <li key={ilan.id} className="flex items-center gap-2 px-4">
              <a
                href={yol}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate(yol);
                }}
                className="min-w-0 flex-1 py-3"
              >
                <span className="block truncate text-sm font-semibold text-gray-900">{ilan.title}</span>
                <span className="block truncate text-xs text-gray-600">{ilan.sirket}</span>
              </a>
              <button
                type="button"
                aria-label={`${ilan.title} kaydını kaldır`}
                onClick={() => {
                  try {
                    cihazKaydiYaz(KAYITLI_ILAN_ANAHTARI, ilan.id, false);
                  } catch {
                    /* Depo kapandıysa satır yerinde kalıyor. */
                  }
                }}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-gray-100 px-4 py-2.5 text-xs text-gray-500">
        Yalnız bu cihazda saklanıyor. Tarayıcı verilerini silersen liste de silinir.
      </p>
    </details>
  );
};
