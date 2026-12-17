import React from 'react';
import { Bell, Building2, ArrowRight, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ESLESME_RIZA_METNI, ESLESME_RIZA_METNI_SURUMU } from '../lib/eslesme-riza.mjs';
import { takipEttiklerimiGetir, type TakipKisisi } from '../lib/queries/sosyal';
import { profilYolu } from '../lib/sosyal-kullanici-adi.mjs';
import { gecenSure } from '../lib/gecen-sure.mjs';
import { ListingLogo } from './ListingLogo';
import type { InternshipListing } from '../types';

/*
  MASAÜSTÜ İLANLAR SAĞ SÜTUNU (17 Aralık 2026, kullanıcının bilgisayar tasarımı)

  Tasarımdaki üç kart; hepsi GERÇEK veriyle ve yalnız verisi olduğunda:

  - "Takip Ettiğin Şirketler": girişli kullanıcının takip ettiği şirket
    sayfaları (takip_ettiklerim). Ziyaretçide ya da hiç şirket takip
    etmeyende kart çizilmiyor; tasarımdaki logolar örnekti.
  - "Yeni İlanlar": yüklü katalogdaki en yeni üç ilan (yayın tarihine göre).
  - "Yeni İlanlardan Haberdar Ol": var olan bölüme uygun ilan e-postası
    tercihi (eslesme_epostasi_*). Ayarlar'daki anahtarla AYNI kayıt ve AYNI
    rıza metni (lib/eslesme-riza.mjs, KVKK ispatı): metin değiştirilmeden
    anahtarın yanında yazıyor. Ziyaretçide anahtar giriş penceresini açıyor.
*/

const KART = 'rounded-2xl border border-gray-200 bg-white p-4 shadow-xs';

const Baslik: React.FC<{ ikon: React.ReactNode; children: React.ReactNode; sag?: React.ReactNode; id?: string }> = ({
  ikon,
  children,
  sag,
  id,
}) => (
  <div className="flex items-center gap-2">
    <span aria-hidden className="text-blue-600 [&>svg]:h-5 [&>svg]:w-5">
      {ikon}
    </span>
    <h2 id={id} className="min-w-0 flex-1 text-[15px] font-extrabold tracking-tight text-gray-900">
      {children}
    </h2>
    {sag}
  </div>
);

const TumunuGor: React.FC<{ href?: string; onClick: (olay: React.MouseEvent<HTMLElement>) => void; etiket: string }> = ({
  href,
  onClick,
  etiket,
}) =>
  href ? (
    <a
      href={href}
      onClick={onClick}
      aria-label={etiket}
      className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
    >
      Tümünü Gör
      <ArrowRight aria-hidden className="h-3.5 w-3.5" />
    </a>
  ) : (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiket}
      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
    >
      Tümünü Gör
      <ArrowRight aria-hidden className="h-3.5 w-3.5" />
    </button>
  );

/** Yeni sekme ve orta tık tarayıcıda kalsın; düz tıklama uygulama içinde. */
const icGezinme = (yol: string, onNavigate?: (yol: string) => void) => (olay: React.MouseEvent<HTMLElement>) => {
  if (!onNavigate || olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
  olay.preventDefault();
  onNavigate(yol);
};

export const TakipEdilenSirketlerKarti: React.FC<{ kullaniciId: string; onNavigate?: (yol: string) => void }> = ({
  kullaniciId,
  onNavigate,
}) => {
  const [sirketler, setSirketler] = React.useState<TakipKisisi[] | null>(null);
  React.useEffect(() => {
    let iptal = false;
    takipEttiklerimiGetir(0, 24)
      .then((liste) => !iptal && setSirketler(liste.filter((k) => k.sirketId)))
      .catch(() => !iptal && setSirketler(null));
    return () => {
      iptal = true;
    };
  }, [kullaniciId]);
  if (!sirketler || sirketler.length === 0) return null;
  return (
    <section aria-labelledby="takip-edilen-sirketler" className={KART}>
      <Baslik
        id="takip-edilen-sirketler"
        ikon={<Building2 />}
        sag={<TumunuGor href="/takip" onClick={icGezinme('/takip', onNavigate)} etiket="Takip ettiğin tüm şirketleri gör" />}
      >
        Takip Ettiğin Şirketler
      </Baslik>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {sirketler.slice(0, 4).map((s) => {
          const ad = s.gorunenAd || s.kullaniciAdi;
          const yol = profilYolu(s.kullaniciAdi);
          return (
            <li key={s.profilId}>
              <a
                href={yol}
                onClick={icGezinme(yol, onNavigate)}
                aria-label={ad}
                title={ad}
                className="flex aspect-square w-full items-center justify-center rounded-xl border border-gray-100 bg-white p-1 shadow-xs hover:border-gray-300"
              >
                <ListingLogo name={ad} logoUrl={s.logoAdresi || undefined} className="!h-full !w-full !rounded-lg !border-0 !p-1 !text-sm" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export const YeniIlanlarKarti: React.FC<{
  ilanlar: InternshipListing[];
  ilanAdresi: (ilan: InternshipListing) => string;
  onAc: (ilan: InternshipListing) => void;
  onTumunuGor: () => void;
}> = ({ ilanlar, ilanAdresi, onAc, onTumunuGor }) => {
  if (ilanlar.length === 0) return null;
  return (
    <section aria-labelledby="yeni-ilanlar-karti" className={KART}>
      <Baslik
        id="yeni-ilanlar-karti"
        ikon={<Zap />}
        sag={<TumunuGor onClick={onTumunuGor} etiket="Tüm ilanları en yeniye göre gör" />}
      >
        Yeni İlanlar
      </Baslik>
      <ul className="mt-2 space-y-1">
        {ilanlar.map((ilan) => {
          const zaman = ilan.postedAt ? gecenSure(ilan.postedAt) : '';
          return (
            <li key={ilan.id}>
              <a
                href={ilanAdresi(ilan)}
                onClick={(olay) => {
                  if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
                  olay.preventDefault();
                  onAc(ilan);
                }}
                className="flex min-h-12 items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-gray-50"
              >
                <ListingLogo
                  name={ilan.companyName}
                  logoUrl={ilan.companyLogo || undefined}
                  className="!h-10 !w-10 shrink-0 !rounded-lg !p-1 !text-sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-gray-900">{ilan.companyName}</span>
                  <span className="block truncate text-xs text-gray-600">{ilan.title}</span>
                </span>
                {zaman && <span className="shrink-0 text-[11px] text-gray-500">{zaman}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export const HaberdarOlKarti: React.FC<{ girisli: boolean; onGirisGerekli?: () => void }> = ({ girisli, onGirisGerekli }) => {
  const [acik, setAcik] = React.useState<boolean | null>(girisli ? null : false);
  const [durum, setDurum] = React.useState('');

  React.useEffect(() => {
    if (!girisli) {
      setAcik(false);
      return;
    }
    let iptal = false;
    setAcik(null);
    void (supabase.rpc as any)('eslesme_epostasi_durumu').then(
      ({ data, error }: { data: boolean | null; error: unknown }) => {
        if (iptal) return;
        if (error) {
          setDurum('Tercih okunamadı.');
          return;
        }
        setAcik(Boolean(data));
      },
    );
    return () => {
      iptal = true;
    };
  }, [girisli]);

  const degistir = async () => {
    if (!girisli) {
      onGirisGerekli?.();
      return;
    }
    if (acik === null) return;
    const yeni = !acik;
    setAcik(yeni);
    setDurum('');
    const { error } = await (supabase.rpc as any)('eslesme_epostasi_ayarla', {
      p_acik: yeni,
      p_metin_surumu: ESLESME_RIZA_METNI_SURUMU,
    });
    if (error) {
      setAcik(!yeni);
      setDurum('Tercih kaydedilemedi. Yeniden dene.');
    } else {
      setDurum(yeni ? 'Açıldı.' : 'Kapatıldı.');
    }
  };

  return (
    <section aria-labelledby="haberdar-ol" className={KART}>
      <div className="flex items-start gap-3">
        <Bell aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
        <div className="min-w-0 flex-1">
          <h2 id="haberdar-ol" className="text-[15px] font-extrabold tracking-tight text-gray-900">
            Yeni İlanlardan Haberdar Ol
          </h2>
          {/* Rıza metni değiştirilmeden: anahtarın erişilebilir adı da bu cümle. */}
          <p id="haberdar-ol-metni" className="mt-1 text-xs leading-relaxed text-gray-600">
            {ESLESME_RIZA_METNI}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={acik ?? false}
          aria-labelledby="haberdar-ol-metni"
          disabled={girisli && acik === null}
          onClick={() => void degistir()}
          className={`relative mt-1 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-default disabled:opacity-60 ${
            acik ? 'bg-blue-600' : 'bg-gray-300'
          }`}
        >
          <span
            aria-hidden
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${acik ? 'translate-x-6' : 'translate-x-1'}`}
          />
        </button>
      </div>
      {!girisli && <p className="mt-2 text-xs text-gray-500">Açmak için giriş yap.</p>}
      {durum && (
        <p role="status" className="mt-2 text-xs text-gray-600">
          {durum}
        </p>
      )}
    </section>
  );
};
