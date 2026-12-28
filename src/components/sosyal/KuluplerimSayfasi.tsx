import React from 'react';
import { Crown, MoreHorizontal, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  kurucuRozetleriGetir,
  sosyalTopluluklariGetir,
  sosyalTopluluktanAyril,
  type AlanToplulugu,
} from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR } from '../../lib/kulup-kategorileri.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';

/**
 * AYARLAR → TOPLULUK VE KULÜPLER (19 Aralık 2026, kullanıcı kararı)
 *
 * "Ayrıl" düğmesi kulüp kartından ve kulüp sayfasından kalktı; ayrılmanın tek
 * yeri burası. Her kulübün yanında üç nokta menüsü → "Kulüpten Ayrıl" →
 * onay penceresi. Kurucu Üye rozeti kalıcı (20270321010000): ayrılınca
 * silinmiyor; onay penceresi de bunu söylüyor. "Kazandığın rozetler" bölümü
 * ayrıldığın kulübün rozetini de gösteriyor.
 */
export const KuluplerimSayfasi: React.FC<{ benId: string; onNavigate: (yol: string) => void }> = ({
  benId,
  onNavigate,
}) => {
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[] | null>(null);
  const [rozetler, setRozetler] = React.useState<{ sektorAdi: string; sira: number }[]>([]);
  const [hata, setHata] = React.useState<string | null>(null);
  const [menu, setMenu] = React.useState<string | null>(null);
  const [onay, setOnay] = React.useState<AlanToplulugu | null>(null);
  const [ayriliyor, setAyriliyor] = React.useState(false);
  const [tazele, setTazele] = React.useState(0);

  React.useEffect(() => {
    let iptal = false;
    sosyalTopluluklariGetir()
      .then((l) => !iptal && setKulupler(l.filter((k) => k.uyeMiyim)))
      .catch(() => !iptal && setHata('Kulüplerin alınamadı. Sayfayı yenileyip tekrar dene.'));
    kurucuRozetleriGetir(benId)
      .then((r) => !iptal && setRozetler(r))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [benId, tazele]);

  const kurucuAdlari = new Set(rozetler.map((r) => r.sektorAdi));

  const ayril = async () => {
    if (!onay) return;
    setAyriliyor(true);
    setHata(null);
    try {
      await sosyalTopluluktanAyril(onay.sektorId);
      setOnay(null);
      setTazele((n) => n + 1);
    } catch {
      setHata('Kulüpten ayrılınamadı. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setAyriliyor(false);
    }
  };

  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">Topluluk ve kulüpler</h1>
        <p className="text-sm text-gray-600">Katıldığın kulüpler ve kazandığın rozetler.</p>
      </header>

      {hata && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {hata}
        </p>
      )}

      <section aria-labelledby="katildigim-kulupler" className="space-y-2">
        <h2 id="katildigim-kulupler" className="text-base font-bold text-gray-900">Katıldığım kulüpler</h2>
        {kulupler === null && !hata && <div aria-busy="true" className="h-16 animate-pulse rounded-2xl bg-gray-100" />}
        {kulupler !== null && kulupler.length === 0 && (
          <p className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Henüz bir kulübe katılmadın.{' '}
            <a href="/topluluklar" onClick={git('/topluluklar')} className="font-bold text-blue-700 hover:underline">
              Kulüpleri gör
            </a>
          </p>
        )}
        {kulupler !== null && kulupler.length > 0 && (
          <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
            {kulupler.map((k) => {
              const Ikon = KULUP_IKONLARI[k.slug] ?? Users;
              const yol = `/topluluklar/${k.slug}`;
              const kurucuMu = kurucuAdlari.has(k.ad);
              return (
                <li key={k.sektorId} className="relative flex items-center gap-3 px-4 py-3">
                  <a href={yol} onClick={git(yol)} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl ${ODAK_HALKASI}`}>
                    <span aria-hidden className="block h-11 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-800">
                      {KULUP_GORSELI_OLANLAR.has(k.slug) ? (
                        <img src={`/kulup-gorselleri/kart-${k.slug}.webp`} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-white">
                          <Ikon className="h-5 w-5" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-gray-900">{k.ad}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                        Üye
                        {kurucuMu && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-px font-bold text-amber-800">
                            <Crown aria-hidden className="h-3 w-3" /> Kurucu Üye
                          </span>
                        )}
                      </span>
                    </span>
                  </a>
                  <div className="relative">
                    <button
                      type="button"
                      aria-label={`${k.ad} seçenekleri`}
                      aria-haspopup="menu"
                      aria-expanded={menu === k.sektorId}
                      onClick={() => setMenu((m) => (m === k.sektorId ? null : k.sektorId))}
                      className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
                    >
                      <MoreHorizontal aria-hidden className="h-5 w-5" />
                    </button>
                    {menu === k.sektorId && (
                      <div role="menu" className="absolute right-0 top-11 z-20 w-44 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenu(null);
                            setOnay(k);
                          }}
                          className="flex min-h-10 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Kulüpten Ayrıl
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {rozetler.length > 0 && (
        <section aria-labelledby="kazandigin-rozetler" className="space-y-2">
          <h2 id="kazandigin-rozetler" className="text-base font-bold text-gray-900">Kazandığın rozetler</h2>
          <ul className="flex flex-wrap gap-2">
            {rozetler.map((r) => (
              <li
                key={r.sektorAdi}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
              >
                <Crown aria-hidden className="h-3.5 w-3.5" /> Kurucu Üye · {r.sektorAdi}
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500">Kurucu Üye rozeti kalıcıdır; kulüpten ayrılsan da profilinde kalır.</p>
        </section>
      )}

      {onay && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onClick={() => !ayriliyor && setOnay(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ayril-baslik"
            aria-describedby="ayril-aciklama"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 id="ayril-baslik" className="text-base font-extrabold text-gray-900">Kulüpten ayrılmak istiyor musun?</h2>
            <p id="ayril-aciklama" className="text-sm leading-relaxed text-gray-600">
              <b>{onay.ad}</b> kulübünden ayrılınca kulübün paylaşımlarını göremezsin ve orada paylaşamazsın.
              İstediğin zaman yeniden katılabilirsin.
              {kurucuAdlari.has(onay.ad) && ' Kurucu Üye rozetin profilinde kalır.'}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                autoFocus
                onClick={() => setOnay(null)}
                disabled={ayriliyor}
                className={`min-h-10 cursor-pointer rounded-xl border border-gray-200 px-4 text-sm font-bold text-gray-700 hover:bg-gray-50 ${ODAK_HALKASI}`}
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => void ayril()}
                disabled={ayriliyor}
                className={`min-h-10 cursor-pointer rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60 ${ODAK_HALKASI}`}
              >
                {ayriliyor ? 'Ayrılıyor…' : 'Kulüpten Ayrıl'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
