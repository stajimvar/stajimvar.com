import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import React from 'react';
import type { InternshipListing } from '../types';
import type { SadeIlan } from './SadeIlanKarti';
import { IlanYanAyrinti, KompaktIlanKarti } from './IlanYanAyrinti';
import { toInternshipListing, type ListingRowWithCompany } from '../lib/queries/mappers';
import { fetchOnayliIlanlar } from '../lib/queries/anasayfa';
import { useIlanSecimi } from '../lib/ilan-secimi-kancasi';
import { useKayitliIlanlar } from '../lib/kayitli-ilanlar';
import { listingSlug } from '../lib/slug';

/**
 * ŞEHİR, KONU VE BÖLÜM SAYFALARINDA YAN AYRINTI (27 Aralık 2026)
 *
 * /staj-ilanlari'ndaki kart, kutu ve seçim kuralının aynısı; burada yalnız
 * yerleşim var. Çağıran sayfa bunu 1280 px ve üstünde çiziyor, altında kendi
 * kartları duruyor.
 */

/* Bu sayfaların sorgusu dar: eksik alanlar boş sayılıyor, kutu tam satırı kendisi okuyor. */
const satiraCevir = (ilan: SadeIlan): InternshipListing =>
  toInternshipListing({
    required_skills: [],
    preferred_skills: [],
    responsibilities: [],
    perks: [],
    ...ilan,
  } as unknown as ListingRowWithCompany);

/**
 * Şirketi onaylı ilanlar. Yaz stajının satırları `companies.verified`
 * taşıyor, orada istek yok; ötekilerde listenin tamamı için tek istek.
 */
function useOnayliIlanlar(ilanlar: readonly SadeIlan[]): ReadonlySet<string> {
  const [gelen, setGelen] = React.useState<ReadonlySet<string>>(() => new Set());
  const satirda = React.useMemo(() => {
    const onay = (i: SadeIlan) => (i.companies as { verified?: boolean | null } | null)?.verified;
    return ilanlar.some((i) => onay(i) !== undefined) ? new Set(ilanlar.filter((i) => onay(i) === true).map((i) => i.id)) : null;
  }, [ilanlar]);
  /* Anahtar kimliklerden: sayfa yeniden çizilince dizi yenileniyor, aynı liste ikinci kez sorulmasın. */
  const sorulacak = satirda ? '' : ilanlar.map((i) => i.id).join(',');
  React.useEffect(() => {
    if (!sorulacak) return;
    let iptal = false;
    fetchOnayliIlanlar(sorulacak.split(','))
      .then((idler) => !iptal && setGelen(idler))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [sorulacak]);
  return satirda ?? gelen;
}

interface Props {
  ilanlar: readonly SadeIlan[];
  onNavigate: (yol: string) => void;
  kayitlilar: ReadonlySet<string>;
  onKaydet: (id: string) => void;
  girisGerekli: boolean;
  /** Listenin altı (sayfalama, tüm ilanlar bağlantısı): az ilanda kartların altındaki boşluk büyümesin. */
  children?: React.ReactNode;
}

export const YanAyrintiliIlanlar: React.FC<Props> = ({ ilanlar, onNavigate, kayitlilar, onKaydet, girisGerekli, children }) => {
  const satirlar = React.useMemo(() => ilanlar.map(satiraCevir), [ilanlar]);
  const idler = React.useMemo(() => satirlar.map((s) => s.id), [satirlar]);
  const onaylilar = useOnayliIlanlar(ilanlar);
  const { secim, sec, yeriniYaz } = useIlanSecimi(idler, true);
  return (
    <div className="grid grid-cols-[26.875rem_minmax(0,1fr)] gap-4">
      <div className="min-w-0">
        <ul className="space-y-2.5">
          {satirlar.map((ilan) => (
            <li key={ilan.id}>
              <KompaktIlanKarti
                ilan={ilan}
                secim={secim}
                onSec={sec}
                kayitli={kayitlilar.has(ilan.id)}
                onKaydet={onKaydet}
                girisGerekli={girisGerekli}
                basvuruldu={false}
                onayli={onaylilar.has(ilan.id)}
              />
            </li>
          ))}
        </ul>
        {children}
      </div>
      {/*
        KUTU LİSTEDEN UZUN OLMUYOR: `contain: size` kutunun boyunu satır
        hesabından çıkarıyor, satırı liste belirliyor. En az 32rem; tek ilanlı
        sayfada ekran boyu kutu, altında kocaman bir boşluk bırakırdı.
      */}
      <div className="min-h-[32rem] min-w-0 [contain:size]">
        {/*
          `--text-xs` yalnız burada 13 px: aynı ayrıntı paneli ana ilan
          listesinde de çiziliyor ve oradaki yazı boyu değişmiyor.
        */}
        <div className="sticky top-[88px] [--text-xs:0.8125rem] h-[calc(100vh-104px)] max-h-full">
          <IlanYanAyrinti
            secim={secim}
            bul={(id) => satirlar.find((s) => s.id === id)}
            onIlanaGit={(ilan) => {
              yeriniYaz(ilan.id);
              onNavigate(`/ilan/${listingSlug(ilan)}`);
            }}
            kayitlilar={kayitlilar}
            onKaydet={onKaydet}
            girisGerekli={girisGerekli}
            onayliMi={(satir) => onaylilar.has(satir.id)}
            adaylar={satirlar}
            onSec={sec}
          />
        </div>
      </div>
    </div>
  );
};

/** Kendi kaydetme durumu olmayan sayfalar (şehir, bölüm) için. */
export const KaydedilenYanAyrintiliIlanlar: React.FC<
  Pick<Props, 'ilanlar' | 'onNavigate' | 'children'> & { ogrenciId: string | null; onGirisGerekli: () => void }
> = ({ ogrenciId, onGirisGerekli, ...kalan }) => {
  const { kayitlilar, kaydet } = useKayitliIlanlar(ogrenciId, onGirisGerekli);
  return <YanAyrintiliIlanlar {...kalan} kayitlilar={kayitlilar} onKaydet={kaydet} girisGerekli={!(ogrenciId ?? CIHAZ_SAHIBI)} />;
};
