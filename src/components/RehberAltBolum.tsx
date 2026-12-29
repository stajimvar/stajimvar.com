import React from 'react';
import { ArrowRight, Banknote, FileText, ShieldCheck } from 'lucide-react';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { profilMerkezi } from '../lib/rehber-arama.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';
import type { StudentProfile } from '../types';
import { icTiklama } from './RehberYolculugu';
import { ONIZLEME_ISVERENLER, ONIZLEME_UNIVERSITELER } from './YolHaritasi';

/*
  REHBERİN ALT BÖLÜMÜ, YALNIZ BİLGİSAYAR (29 Aralık 2026, kullanıcı onaylı
  görsel). Kullanıcı alt kısmı boş ve cılız buldu: iki küçük kart ve kapalı
  bir not sağ sütunda duruyor, solu boş kalıyordu. Telefon ve tablet
  YolHaritasi'nda; bu dosya orada çizilmediği için görselleri de inmiyor.
*/

/** Adlar sabit yazılıyor; adres kullanıcı girdisinden kurulmuyor. */
const Gorsel: React.FC<{ taban: string; en: number; boy: number; className: string }> = ({ taban, en, boy, className }) => (
  <picture>
    <source srcSet={`${taban}.avif`} type="image/avif" />
    <img src={`${taban}.webp`} alt="" width={en} height={boy} loading="lazy" decoding="async" className={className} />
  </picture>
);

/** Sol sütunun altı. Boyu sağdaki listeye göre ekran veriyor (useSutunDengesi). */
export const IlanKutusu: React.FC<{ onNavigate: (yol: string) => void }> = ({ onNavigate }) => (
  <section
    data-ilan-kutusu
    aria-labelledby="rehber-ilan-kutusu"
    className="relative flex h-50 flex-col justify-end overflow-hidden rounded-2xl bg-blue-700 p-4 pb-3.5"
  >
    <Gorsel
      taban="/anasayfa-gorselleri/vitrin-ogrenciler-512"
      en={512}
      boy={386}
      className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
    />
    <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-blue-900/0 from-30% to-blue-900/95 to-75%" />
    <h2 id="rehber-ilan-kutusu" className="relative text-[17px] font-extrabold leading-[22px] text-white">
      Hazırsan ilanlara bak
    </h2>
    <a
      href="/staj-ilanlari"
      onClick={icTiklama(onNavigate, '/staj-ilanlari')}
      className="relative mt-2 flex min-h-11 items-center justify-center rounded-xl bg-white text-sm font-bold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      Staj ilanlarını gör
    </a>
  </section>
);

const KUTU = 'flex h-12 w-12 items-center justify-center rounded-[13px] border border-gray-200 bg-white p-1.5 shadow-sm';

/** Yüklenemeyen logonun kutusu kalkıyor; boş kare "logo var" izlenimi verirdi. */
const Logolar: React.FC<{ klasor: 'isveren-logolari' | 'universite-logolari'; kodlar: string[] }> = ({ klasor, kodlar }) => (
  <>
    {kodlar.map((kod) => (
      <span key={kod} className={KUTU}>
        <img
          src={`/${klasor}/${kod}.png`}
          alt=""
          width={36}
          height={36}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const kap = e.currentTarget.parentElement;
            if (kap) kap.style.display = 'none';
          }}
          className="h-full w-full object-contain"
        />
      </span>
    ))}
  </>
);

const FotografliKart: React.FC<{
  yol: string;
  /** Verilirse sol tık sayfadan çıkmıyor; `href` yine gerçek adres. */
  sayfaIcindeAc?: () => void;
  onNavigate: (yol: string) => void;
  gorsel: string;
  baslik: string;
  sayi?: string;
  sayiRengi?: string;
  metin: string;
  eylem: string;
  testId: string;
  children: React.ReactNode;
}> = ({ yol, sayfaIcindeAc, onNavigate, gorsel, baslik, sayi, sayiRengi = '', metin, eylem, testId, children }) => (
  <a
    href={yol}
    onClick={icTiklama(sayfaIcindeAc ?? onNavigate, yol)}
    data-testid={testId}
    className={`group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-md ${ODAK_HALKASI}`}
  >
    <span className="block h-42 overflow-hidden bg-gray-100">
      <Gorsel taban={gorsel} en={720} boy={405} className="h-full w-full object-cover object-[50%_30%]" />
    </span>
    <span className="flex flex-1 flex-col px-4.5 pb-4">
      <span aria-hidden className="relative -mt-6 flex h-12 -space-x-1.5">{children}</span>
      <span className="mt-3.5 flex flex-wrap items-baseline justify-between gap-x-3">
        <b className="text-[17px] font-extrabold leading-6 text-gray-900">{baslik}</b>
        {sayi && <span className={`text-sm font-bold ${sayiRengi}`}>{sayi}</span>}
      </span>
      <span className="mb-3 mt-1.5 text-sm leading-5 text-gray-600">{metin}</span>
      <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold text-blue-700 group-hover:underline">
        {eylem}
        <ArrowRight aria-hidden className="h-4 w-4" />
      </span>
    </span>
  </a>
);

export const RehberAltBolum: React.FC<{
  onNavigate: (yol: string) => void;
  ogrenci: StudentProfile | null;
  /** Şirketler konusunu açan kart; `null` ise (zaten açık, kart başta ya da yazı yok) çizilmiyor. */
  sirketKarti: { yol: string; ac: () => void } | null;
}> = ({ onNavigate, ogrenci, sirketKarti }) => {
  const merkez = profilMerkezi(ogrenci?.university, KARIYER_MERKEZLERI) as { universite: string } | null;
  return (
    <div className="mt-7 space-y-4">
      <section aria-labelledby="rehber-baska" className="space-y-3.5">
        <h2 id="rehber-baska" className="text-2xl font-extrabold leading-8 tracking-tight text-gray-950">
          Başka nereye <span className="text-blue-600">bakabilirsin</span>?
        </h2>
        <div className={`grid gap-4 ${sirketKarti ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <FotografliKart
            yol="/staj-programlari"
            onNavigate={onNavigate}
            gorsel="/rehber-gorselleri/stajdan-ise-gecis"
            baslik="Büyük işverenler"
            sayi={`${STAJ_PROGRAMLARI.length} işveren`}
            sayiRengi="text-indigo-700"
            metin="Başvurular şirketin kendi kariyer sayfasından alınıyor, adresleri biz doğruladık."
            eylem="İşverenleri gör"
            testId="rehber-isverenler"
          >
            <Logolar klasor="isveren-logolari" kodlar={ONIZLEME_ISVERENLER.slice(0, 6)} />
          </FotografliKart>
          <FotografliKart
            yol="/universite-kariyer-merkezleri"
            onNavigate={onNavigate}
            gorsel="/kampus-gorselleri/duyurular-genis-720"
            baslik="Kariyer merkezleri"
            sayi={merkez ? merkez.universite : `${KARIYER_MERKEZLERI.length} üniversite`}
            sayiRengi="text-amber-700"
            metin={
              merkez
                ? 'Kariyer merkezine, staj yönergesine ve gerekli belgelere buradan ulaş.'
                : 'Üniversiteni bul: staj formu, sigorta yazısı ve onay imzası oradan geçiyor.'
            }
            eylem="Üniversiteni bul"
            testId="rehber-kariyer-merkezleri"
          >
            <Logolar klasor="universite-logolari" kodlar={ONIZLEME_UNIVERSITELER.map((u) => u[0])} />
          </FotografliKart>
          {sirketKarti && (
            <FotografliKart
              yol={sirketKarti.yol}
              sayfaIcindeAc={sirketKarti.ac}
              onNavigate={onNavigate}
              gorsel="/rehber-gorselleri/staj-basvurularini-degerlendirme"
              baslik="Şirketler için rehber"
              metin="Stajyer nasıl alınır? Sigorta, ücret ve evrak adım adım."
              eylem="Rehberi aç"
              testId="rehber-sirketler-icin"
            >
              {[ShieldCheck, Banknote, FileText].map((Simge, i) => (
                <span key={i} className={KUTU}>
                  <Simge className="h-5.5 w-5.5 text-blue-700" />
                </span>
              ))}
            </FotografliKart>
          )}
        </div>
      </section>

      <section
        aria-labelledby="rehber-hakkinda"
        className="flex items-center gap-5.5 rounded-2xl bg-gradient-to-r from-blue-100 to-blue-50 px-6 py-5"
      >
        <Gorsel taban="/anasayfa-gorselleri/rehber-sigorta-256" en={84} boy={84} className="h-21 w-21 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <h2 id="rehber-hakkinda" className="text-[17px] font-extrabold leading-6 text-gray-900">
            Rehberler nasıl yazılıyor?
          </h2>
          <p className="mt-1 max-w-[820px] text-sm leading-[21px] text-gray-700">
            Rehberlerde yıldan yıla değişen oran ve tutarlar yazılmıyor; mekanizma anlatılıp güncel
            rakam için resmî kaynağa yönlendiriliyor. Eksik veya hatalı gördüğün bir şey olursa bize yaz.
          </p>
        </div>
        <a
          href="/iletisim"
          onClick={icTiklama(onNavigate, '/iletisim')}
          className={`flex min-h-11 shrink-0 items-center rounded-xl bg-white px-4.5 text-sm font-bold text-blue-700 hover:bg-blue-50 ${ODAK_HALKASI}`}
        >
          Eksik ya da hata bildir
        </a>
      </section>
    </div>
  );
};
