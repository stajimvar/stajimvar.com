import React from 'react';
import { ChevronRight, Crown, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  kurucuDurumumuGetir,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
} from '../../lib/queries/sosyal';
import { kulupSirala } from '../../lib/kulup-siralama.mjs';
import { KULUP_GORSELI_OLANLAR, ilgiKulubuMu } from '../../lib/kulup-kategorileri.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';

/**
 * TOPLULUK'UN İKİ KULÜP PARÇASI (28 Aralık 2026, kullanıcı tasarımı):
 * solda "Senin kulübün", akışın içinde "Kulüpleri keşfet".
 *
 * İkisi aynı listeden besleniyor; liste sayfada bir kez okunuyor. Üye sayısı
 * yazılmıyor (kullanıcı kararı) ve kulüp gönderisi akışa girmiyor: kulüp
 * yalnız üyelerine açık. Katılma burada değil, kuralların onaylandığı
 * kulüp sayfasında.
 */
export interface KulupVerisi {
  durum: 'yukleniyor' | 'hazir' | 'hata';
  kulupler: AlanToplulugu[];
  kurucuOlunanlar: Set<string>;
}

export function useToplulukKulupleri(etkin: boolean): KulupVerisi {
  const [durum, setDurum] = React.useState<KulupVerisi['durum']>('yukleniyor');
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[]>([]);
  const [kurucuOlunanlar, setKurucuOlunanlar] = React.useState<Set<string>>(new Set());
  React.useEffect(() => {
    if (!etkin) return;
    let iptal = false;
    sosyalTopluluklariGetir()
      .then((l) => {
        if (iptal) return;
        setKulupler(kulupSirala(l) as AlanToplulugu[]);
        setDurum('hazir');
      })
      .catch(() => !iptal && setDurum('hata'));
    /* Rozet ayrı: alınamazsa kart yine çiziliyor, yalnız rozet yok. */
    kurucuDurumumuGetir()
      .then((l) => !iptal && setKurucuOlunanlar(new Set(l.filter((d) => d.kurucuMuyum).map((d) => d.sektorId))))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [etkin]);
  return { durum, kulupler, kurucuOlunanlar };
}

const git = (onNavigate: (yol: string) => void, yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
  if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
  olay.preventDefault();
  onNavigate(yol);
};

/* Kart görselleri 32:17 ve kulübün adı görselin içinde: çerçeve aynı oranda, kenar kesilmiyor. */
const KulupGorseli: React.FC<{ kulup: AlanToplulugu }> = ({ kulup }) => {
  const Ikon = KULUP_IKONLARI[kulup.slug] ?? Users;
  return (
    <span className="block aspect-[32/17] w-full overflow-hidden bg-slate-800">
      {KULUP_GORSELI_OLANLAR.has(kulup.slug) ? (
        <picture>
          <source srcSet={`/kulup-gorselleri/kart-${kulup.slug}.avif`} type="image/avif" />
          <img src={`/kulup-gorselleri/kart-${kulup.slug}.webp`} alt="" loading="lazy" className="h-full w-full" />
        </picture>
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-sm font-bold text-white">
          <Ikon aria-hidden className="h-6 w-6" /> {kulup.ad}
        </span>
      )}
    </span>
  );
};

const MAVI_DUGME = `flex min-h-11 w-full items-center justify-center rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`;

export const SeninKulubun: React.FC<{ veri: KulupVerisi; onNavigate: (yol: string) => void }> = ({ veri, onNavigate }) => {
  /* Liste alınamadıysa "kulübün yok" denmiyor; menüdeki Kulüpler bağlantısı yerinde. */
  if (veri.durum === 'hata') return null;
  if (veri.durum === 'yukleniyor') {
    return <div aria-hidden className="h-64 animate-pulse rounded-2xl bg-gray-100" />;
  }
  /* Birden çok kulüpte üyeyse önce alan kulübü: ilgi kulüpleri herkese açık, "senin" olan alanınki. */
  const uyeOlunan = veri.kulupler.filter((k) => k.uyeMiyim);
  const kulup = uyeOlunan.find((k) => !ilgiKulubuMu(k.slug)) ?? uyeOlunan[0];
  if (!kulup) {
    return (
      <section aria-labelledby="senin-kulubun" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 id="senin-kulubun" className="text-[15px] font-bold text-gray-900">Senin kulübün</h2>
        <p className="mb-3 mt-1 text-sm leading-relaxed text-gray-600">Henüz bir kulübe üye değilsin.</p>
        <a href="/topluluklar" onClick={git(onNavigate, '/topluluklar')} className={MAVI_DUGME}>
          Kulüpleri keşfet
        </a>
      </section>
    );
  }
  const yol = `/topluluklar/${kulup.slug}`;
  return (
    <section aria-labelledby="senin-kulubun" className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <KulupGorseli kulup={kulup} />
      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="senin-kulubun" className="text-[15px] font-bold text-gray-900">
            Senin kulübün<span className="sr-only">: {kulup.ad}</span>
          </h2>
          {veri.kurucuOlunanlar.has(kulup.sektorId) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[13px] font-bold text-amber-800">
              <Crown aria-hidden className="h-3.5 w-3.5" /> Kurucu Üye
            </span>
          )}
        </div>
        <a href={yol} onClick={git(onNavigate, yol)} className={MAVI_DUGME}>
          Kulübe gir
        </a>
      </div>
    </section>
  );
};

const KESFET_ADEDI = 3;

/**
 * Akışın içinde üç kulüp: üye olmadıkların, sana uygun olan önde. Sütun dar
 * olduğunda (xl altı) görselin içindeki ad okunmayacak kadar küçülüyor; orada
 * her kulüp bir satır ve adı yanında yazıyor.
 */
export const KulupleriKesfet: React.FC<{ veri: KulupVerisi; onNavigate: (yol: string) => void }> = ({ veri, onNavigate }) => {
  const kulupler = veri.kulupler.filter((k) => !k.uyeMiyim).slice(0, KESFET_ADEDI);
  if (veri.durum === 'hata' || (veri.durum === 'hazir' && kulupler.length === 0)) return null;
  return (
    <section
      aria-labelledby="kulupleri-kesfet"
      className="rounded-2xl border border-gray-200 bg-white p-4 max-lg:mx-2.5 max-lg:p-3.5"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 id="kulupleri-kesfet" className="text-[17px] font-extrabold text-gray-900">Kulüpleri keşfet</h2>
        <a
          href="/topluluklar"
          onClick={git(onNavigate, '/topluluklar')}
          className={`inline-flex min-h-11 shrink-0 items-center text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          Tüm kulüpler
        </a>
      </div>
      <ul className="grid gap-2 xl:grid-cols-3 xl:gap-3">
        {veri.durum === 'yukleniyor'
          ? Array.from({ length: KESFET_ADEDI }, (_, i) => (
              /* Gerçek satırın ölçüsünde: liste gelince alttaki gönderi kaymıyor. */
              <li key={i} aria-hidden className="h-[68px] animate-pulse rounded-xl bg-gray-100 xl:aspect-[32/17] xl:h-auto" />
            ))
          : kulupler.map((k) => {
              const yol = `/topluluklar/${k.slug}`;
              return (
                <li key={k.sektorId}>
                  <a
                    href={yol}
                    onClick={git(onNavigate, yol)}
                    className={`group flex items-center gap-3 rounded-xl xl:block ${ODAK_HALKASI}`}
                  >
                    <span className="block w-32 shrink-0 overflow-hidden rounded-xl xl:w-full">
                      <KulupGorseli kulup={k} />
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-gray-900 group-hover:text-blue-700 xl:sr-only">
                      {k.ad}
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400 xl:hidden" />
                  </a>
                </li>
              );
            })}
      </ul>
    </section>
  );
};
