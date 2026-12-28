import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronDown, ChevronRight, Crown, Home, Users, X } from 'lucide-react';
import { useModalErisim } from '../../lib/modal-erisim';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  kurucuDurumumuGetir,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
  type KurucuDurumu,
} from '../../lib/queries/sosyal';
import { hareketCumlesi, rozetYazisi, toplamHareket } from '../../lib/kulup-hareketleri.mjs';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { kulupSirala } from '../../lib/kulup-siralama.mjs';
import { KULUP_GORSELI_OLANLAR, ilgiKulubuMu } from '../../lib/kulup-kategorileri.mjs';
import { KulupKaresi } from './KulupAkisi';
import { KULUP_IKONLARI } from './SektorKulupleri';

/**
 * TOPLULUK'UN KULÜP PARÇALARI (28 Aralık 2026, kullanıcı isteği): solda
 * "Kulüplerim" (telefonda tek düğme), akışın içinde "Kulüpleri keşfet".
 *
 * Hepsi aynı listeden besleniyor; liste sayfada bir kez okunuyor. Üye sayısı
 * yazılmıyor (kullanıcı kararı) ve kulüp gönderisi akışa karışmıyor: kulüp
 * seçilince orta sütun yalnız onunkini gösteriyor. Katılma burada değil, kuralların onaylandığı
 * kulüp sayfasında.
 */
export interface KulupVerisi {
  durum: 'yukleniyor' | 'hazir' | 'hata';
  kulupler: AlanToplulugu[];
  kurucuOlunanlar: Set<string>;
}

const kurucular = (l: KurucuDurumu[]) => new Set(l.filter((d) => d.kurucuMuyum).map((d) => d.sektorId));

/** Kulüpler sayfasıyla aynı bellek kayıtları (`kulupler`, `kurucu`). */
export function useToplulukKulupleri(kullaniciId: string | null): KulupVerisi {
  const [bellek] = React.useState(() => ({
    liste: bellektenOku(kullaniciId, 'kulupler') as AlanToplulugu[] | undefined,
    kurucu: bellektenOku(kullaniciId, 'kurucu') as KurucuDurumu[] | undefined,
  }));
  const [durum, setDurum] = React.useState<KulupVerisi['durum']>(bellek.liste ? 'hazir' : 'yukleniyor');
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[]>(() => (bellek.liste ? (kulupSirala(bellek.liste) as AlanToplulugu[]) : []));
  const [kurucuOlunanlar, setKurucuOlunanlar] = React.useState<Set<string>>(() => kurucular(bellek.kurucu ?? []));
  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    sosyalTopluluklariGetir()
      .then((l) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, 'kulupler', l);
        setKulupler(kulupSirala(l) as AlanToplulugu[]);
        setDurum('hazir');
      })
      .catch(() => !iptal && setDurum((d) => (d === 'hazir' ? d : 'hata')));
    /* Rozet ayrı: alınamazsa kart yine çiziliyor, yalnız rozet yok. */
    kurucuDurumumuGetir()
      .then((l) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, 'kurucu', l);
        setKurucuOlunanlar(kurucular(l));
      })
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kullaniciId]);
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

/** Üye olduğun kulüpler: kendi alanının kulübü başta, gerisi katalog sırasında. */
export function uyeOlunanKulupler(kulupler: AlanToplulugu[]): AlanToplulugu[] {
  const alaninMi = (k: AlanToplulugu) => k.uygunMu && !ilgiKulubuMu(k.slug);
  const uye = kulupler.filter((k) => k.uyeMiyim);
  return [...uye.filter(alaninMi), ...uye.filter((k) => !alaninMi(k))];
}

export const kulupAkisYolu = (slug: string) => `/agim?kulup=${encodeURIComponent(slug)}`;

/** Yeni hareket sayısı; 0'da hiçbir şey. Anlamı satırın `hareketliAd`ında. */
const HareketRozeti: React.FC<{ adet: number }> = ({ adet }) =>
  adet > 0 ? (
    <span aria-hidden className="grid h-[22px] min-w-[22px] shrink-0 place-items-center rounded-full bg-blue-600 px-1.5 text-[13px] font-bold leading-none tabular-nums text-white">
      {rozetYazisi(adet)}
    </span>
  ) : null;

/** Ekran okuyucuya tek cümle; rozet yokken görünen yazı yetiyor. */
const hareketliAd = (ad: string, adet: number, once = '') => (adet > 0 ? `${ad}, ${once}${hareketCumlesi(adet)}` : undefined);

/* Tek satır: küçük kare, ad, kurucuya taç. Sütunda ve telefondaki listede aynı. */
const KulupSatiri: React.FC<{ kulup: AlanToplulugu; kurucu: boolean; secili: boolean; adet: number; onSec: (olay: React.MouseEvent<HTMLAnchorElement>) => void }> = ({
  kulup,
  kurucu,
  secili,
  adet,
  onSec,
}) => (
  <a
    href={kulupAkisYolu(kulup.slug)}
    onClick={onSec}
    aria-current={secili ? 'true' : undefined}
    title={kulup.ad}
    aria-label={adet > 0 && kurucu ? `${hareketliAd(kulup.ad, adet)}, Kurucu Üye` : hareketliAd(kulup.ad, adet)}
    className={`flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1 text-sm leading-tight ${RENK_GECISI} ${ODAK_HALKASI} ${
      secili ? 'bg-blue-50 font-bold text-blue-700' : `${adet > 0 ? 'font-bold text-gray-950' : 'font-medium text-gray-800'} hover:bg-gray-50`
    }`}
  >
    <KulupKaresi slug={kulup.slug} />
    <span className="min-w-0 flex-1 truncate">{kulup.ad}</span>
    {kurucu && (
      <span className="shrink-0 text-amber-700" title="Kurucu Üye">
        <Crown aria-hidden className="h-4 w-4" />
        <span className="sr-only">Kurucu Üye</span>
      </span>
    )}
    <HareketRozeti adet={adet} />
  </a>
);

/** Menüyle birlikte 695 piksellik görünür alana sığan satır sayısı. */
const ILK_KULUP_ADEDI = 6;
const KULUPLER_BAGLANTISI = `flex min-h-11 items-center rounded-xl px-2 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`;

/** Sol sütunda "Kulüplerim": satır, sayfadan çıkmadan o kulübün paylaşımlarını açıyor. */
export const Kuluplerim: React.FC<{ veri: KulupVerisi; hareketler: ReadonlyMap<string, number>; seciliSlug: string | null; onNavigate: (yol: string) => void }> = ({ veri, hareketler, seciliSlug, onNavigate }) => {
  const [hepsi, setHepsi] = React.useState(false);
  /* Liste alınamadıysa "kulübün yok" denmiyor; menüdeki Kulüpler bağlantısı yerinde. */
  if (veri.durum === 'hata') return null;
  if (veri.durum === 'yukleniyor') {
    return (
      <div aria-hidden className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
        <span className="mx-2 my-1.5 block h-4 w-24 animate-pulse rounded bg-gray-100" />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="flex h-11 items-center gap-2.5 px-2">
            <span className="h-9 w-9 shrink-0 animate-pulse rounded-[10px] bg-gray-100" />
            <span className="h-3.5 w-28 animate-pulse rounded bg-gray-100" />
          </span>
        ))}
      </div>
    );
  }
  const kulupler = uyeOlunanKulupler(veri.kulupler);
  /* Seçili kulüp gizli kalan satırlardaysa liste açık: hangi kulüpte olduğun görünmeli. */
  const acik = hepsi || kulupler.length <= ILK_KULUP_ADEDI || kulupler.findIndex((k) => k.slug === seciliSlug) >= ILK_KULUP_ADEDI;
  const gizliAdet = acik ? 0 : toplamHareket(kulupler.slice(ILK_KULUP_ADEDI), hareketler);
  return (
    <section aria-labelledby="kuluplerim" className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
      <h2 id="kuluplerim" className="px-2 pb-0.5 pt-1 text-[15px] font-bold text-gray-900">Kulüplerim</h2>
      {kulupler.length > 0 && (
        <ul>
          {(acik ? kulupler : kulupler.slice(0, ILK_KULUP_ADEDI)).map((k) => (
            <li key={k.sektorId}>
              <KulupSatiri
                kulup={k}
                kurucu={veri.kurucuOlunanlar.has(k.sektorId)}
                secili={k.slug === seciliSlug}
                adet={hareketler.get(k.sektorId) ?? 0}
                onSec={git(onNavigate, kulupAkisYolu(k.slug))}
              />
            </li>
          ))}
        </ul>
      )}
      {!acik && (
        <button type="button" onClick={() => setHepsi(true)} aria-label={hareketliAd('Tümünü göster', gizliAdet)} className={`${KULUPLER_BAGLANTISI} w-full cursor-pointer justify-between gap-2`}>
          Tümünü göster
          <HareketRozeti adet={gizliAdet} />
        </button>
      )}
      <a href="/topluluklar" onClick={git(onNavigate, '/topluluklar')} className={KULUPLER_BAGLANTISI}>
        {kulupler.length > 0 ? 'Tüm kulüpler' : 'Bir kulübe katıl'}
      </a>
    </section>
  );
};

/**
 * Telefonda aynı seçim tek düğmede (28 Aralık 2026): yana kayan şerit
 * istenmiyor, sayfanın başında zaten menü ve bağlantı küreleri var.
 */
export const KulupSecici: React.FC<{ veri: KulupVerisi; hareketler: ReadonlyMap<string, number>; secili: AlanToplulugu | null; onNavigate: (yol: string) => void }> = ({ veri, hareketler, secili, onNavigate }) => {
  const [acik, setAcik] = React.useState(false);
  const kapat = React.useCallback(() => setAcik(false), []);
  const kutuRef = useModalErisim<HTMLDivElement>(acik, kapat);
  const kulupler = uyeOlunanKulupler(veri.kulupler);
  /*
    Satır hep yerinde (28 Aralık 2026): kulüp listesi gelince ekleniyor ve
    altındaki her şey 49 piksel iniyordu. Kulübü olmayana seçici yerine,
    geniş ekrandaki kutuyla aynı katılma bağlantısı.
  */
  if (veri.durum === 'hata') return null;
  if (kulupler.length === 0) {
    return (
      <div aria-busy={veri.durum === 'yukleniyor'} className="flex min-h-[49px] items-center border-b border-gray-200 bg-white px-2">
        {veri.durum === 'yukleniyor' ? (
          <span aria-hidden className="mx-2 h-4 w-24 animate-pulse rounded bg-gray-100" />
        ) : (
          <a href="/topluluklar" onClick={git(onNavigate, '/topluluklar')} className={KULUPLER_BAGLANTISI}>
            Bir kulübe katıl
          </a>
        )}
      </div>
    );
  }
  const toplam = toplamHareket(kulupler, hareketler);
  const sec = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    git(onNavigate, yol)(olay);
    if (olay.defaultPrevented) setAcik(false);
  };
  return (
    <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-2">
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-haspopup="dialog"
        aria-expanded={acik}
        aria-label={hareketliAd(secili ? secili.ad : 'Akış', toplam, 'kulüplerinde ')}
        className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-gray-900 ${ODAK_HALKASI}`}
      >
        {secili ? <KulupKaresi slug={secili.slug} /> : <Home aria-hidden className="h-5 w-5 shrink-0" />}
        <span className="truncate">{secili ? secili.ad : 'Akış'}</span>
        <HareketRozeti adet={toplam} />
        <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-gray-500" />
      </button>
      {secili && (
        <a
          href={`/topluluklar/${secili.slug}`}
          onClick={git(onNavigate, `/topluluklar/${secili.slug}`)}
          className={`${KULUPLER_BAGLANTISI} shrink-0`}
        >
          Kulübü aç
        </a>
      )}
      {acik &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-end bg-slate-950/45" onClick={(olay) => olay.target === olay.currentTarget && kapat()}>
            <div
              ref={kutuRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="kulup-secici-baslik"
              tabIndex={-1}
              className="flex max-h-[80dvh] w-full flex-col rounded-t-2xl bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <div className="flex shrink-0 items-center justify-between py-1.5 pl-5 pr-2">
                <h2 id="kulup-secici-baslik" className="text-base font-bold text-gray-900">Hangi paylaşımlar?</h2>
                <button
                  type="button"
                  onClick={kapat}
                  aria-label="Kapat"
                  className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full text-gray-700 hover:bg-gray-100 ${ODAK_HALKASI}`}
                >
                  <X aria-hidden className="h-5 w-5" />
                </button>
              </div>
              <ul className="space-y-0.5 overflow-y-auto overscroll-contain px-3">
                <li>
                  <a
                    href="/agim"
                    onClick={sec('/agim')}
                    aria-current={secili ? undefined : 'true'}
                    className={`flex min-h-12 items-center gap-2.5 rounded-xl px-2 text-sm ${ODAK_HALKASI} ${
                      secili ? 'font-medium text-gray-800' : 'bg-blue-50 font-bold text-blue-700'
                    }`}
                  >
                    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-gray-100 text-gray-700">
                      <Home className="h-5 w-5" />
                    </span>
                    Akış
                  </a>
                </li>
                {kulupler.map((k) => (
                  <li key={k.sektorId}>
                    <KulupSatiri
                      kulup={k}
                      kurucu={veri.kurucuOlunanlar.has(k.sektorId)}
                      secili={k.sektorId === secili?.sektorId}
                      adet={hareketler.get(k.sektorId) ?? 0}
                      onSec={sec(kulupAkisYolu(k.slug))}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

/** Geniş ekranda kulübe geçince ortadaki ince başlık. */
export const KulupAkisBasligi: React.FC<{ kulup: AlanToplulugu; onNavigate: (yol: string) => void }> = ({ kulup, onNavigate }) => (
  <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-gray-200 bg-white py-1.5 pl-3 pr-2 shadow-sm">
    <KulupKaresi slug={kulup.slug} />
    <h2 className="line-clamp-2 min-w-0 flex-1 text-[15px] font-bold leading-tight text-gray-900">{kulup.ad}</h2>
    <a href={`/topluluklar/${kulup.slug}`} onClick={git(onNavigate, `/topluluklar/${kulup.slug}`)} className={`${KULUPLER_BAGLANTISI} shrink-0`}>
      Kulübü aç
    </a>
    <a href="/agim" onClick={git(onNavigate, '/agim')} className={`${KULUPLER_BAGLANTISI} shrink-0 gap-1`}>
      <ArrowLeft aria-hidden className="h-4 w-4" /> Akışa dön
    </a>
  </div>
);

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
