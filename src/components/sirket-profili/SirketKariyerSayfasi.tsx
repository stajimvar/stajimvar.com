import { UYE_GIRISI_ACIK } from '../../lib/acik-site.mjs';
import { CIHAZ_SAHIBI } from '../../lib/cihaz-kayitlari.mjs';
import React from 'react';
import { disBasvuruBildir } from '../../lib/izleme.mjs';
import { createPortal } from 'react-dom';
import {
  BadgeCheck, Bookmark, Briefcase, Building2, CalendarDays, ExternalLink,
  Images, Info, MapPin, MessageSquareQuote, RotateCcw, Share2,
  SlidersHorizontal, Users, Wallet, X, ChevronLeft, ChevronRight,
} from 'lucide-react';
import type { SirketFotografi } from '../../lib/sirket-galerisi';
import type { InternshipListing } from '../../types';
import { konumEtiketi } from '../../lib/sehir';
import { listingSlug } from '../../lib/slug';
import { basvuruYolu } from '../../lib/basvuru-yolu.mjs';
import { DIS_BASVURU_UYELIK_ISTER, SITE_ICI_BASVURU_ACIK } from '../../lib/acik-site.mjs';
import { guvenliDisAdres } from '../../lib/guvenli-url.mjs';
import {
  BOS_SECIM, CALISMA_ETIKETI, SIRALAMALAR, ilanlariSirala, ilanlariSuz, secimSayisi, sureEtiketi,
  suzgecSecenekleri, ucretEtiketi,
} from '../../lib/sirket-ilanlari.mjs';
import { INSTAGRAM_DESENI, LINKEDIN_DESENI } from '../../lib/sirket-sayfasi-ek.mjs';
import type { SirketAcikKimlik } from '../../lib/sirket-veri';
import { SirketSayfasiEkleri } from '../../sirket/SirketSayfasiEkleri';
import { KapakFotografi } from '../sosyal/KapakFotografi';
import { DeneyimlerSekmesi } from './DeneyimlerSekmesi';
import { StajyerlerimizBolumu } from './StajyerlerimizBolumu';
import { ListingLogo } from '../ListingLogo';

/**
 * ŞİRKET KARİYER SAYFASI — /sirket/<slug> (5 Aralık 2026)
 *
 * Kullanıcının verdiği tasarım referansı: geniş açık zeminli üst alan
 * (büyük logo, ad, doğrulama rozeti, sektör ve şehir, kısa açıklama,
 * sağda takip/paylaş ve sayaçlar), altında dört sekme, İlanlar
 * sekmesinde solda süzgeç paneli ve sağda ilan satırları.
 *
 * VERİ DÜRÜSTLÜĞÜ
 * - Her sayı ve alan gerçek kayıttan; boş alanın satırı/çipi YOK.
 * - Doğrulama rozeti yalnız `companies.verified` true ise.
 * - Açık ilan sayısı listelenen ilanlarla AYNI diziden (son başvurusu
 *   geçmiş ilan sorguda zaten yok, bkz. fetchCompanyPage).
 * - Deneyim ve fotoğraf sekmesi boşsa yalnız durumu söylüyor; örnek
 *   içerik yok.
 */

type Sekme = 'ilanlar' | 'hakkinda' | 'deneyimler' | 'fotograflar';
const SEKMELER: Sekme[] = ['ilanlar', 'hakkinda', 'deneyimler', 'fotograflar'];

export interface SirketKariyerVerisi {
  kimlik: SirketAcikKimlik;
  ilanlar: InternshipListing[];
  sahiplenilmis: boolean;
  /** Topluluk profilinin kapağı (giriş yapan ziyaretçi); yoksa açık zemin. */
  kapakYolu?: string | null;
}

interface Props extends SirketKariyerVerisi {
  takipEylemi?: React.ReactNode;
  takipciSayisi?: number | null;
  /** Kaydetme için öğrenci kimliği; işveren oturumunda null (düğme yok). */
  ogrenciId: string | null;
  oturumVar: boolean;
  /** Oturumdaki kullanıcı (deneyim ve şikâyet); yoksa null. */
  kullaniciId?: string | null;
  kayitlilar: Set<string>;
  onKaydet: (ilanId: string) => void;
  onGirisGerekli?: (niyet?: { tur: 'dis' | 'ic'; ilanId: string; yol: string; disAdres?: string; baslik?: string }) => void;
  onNavigate: (yol: string) => void;
  /** Hakkında sekmesinin yan blokları (künye, sahiplenme, benzer şirketler, bölümler). */
  yanBloklar?: React.ReactNode;
  /** İlan yokken alternatif (benzer şirketler). */
  ilanYokEki?: React.ReactNode;
  bilgiNotu?: React.ReactNode;
  /** Galeri (20270208010000); null = yükleniyor. */
  fotograflar?: SirketFotografi[] | null;
}

const LACIVERT = 'text-[#0B1B3F]';
const KART = 'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const ODAK = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

const TARIH = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
function tarihMetni(gun: string | undefined): string | null {
  const s = String(gun ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return TARIH.format(new Date(`${s}T12:00:00+03:00`));
}

function ilkSekme(): Sekme {
  if (typeof window === 'undefined') return 'ilanlar';
  const s = new URLSearchParams(window.location.search).get('sekme');
  return SEKMELER.includes(s as Sekme) ? (s as Sekme) : 'ilanlar';
}

/* ------------------------------------------------------------------ üst alan */

const Sayac: React.FC<{ simge: React.ReactNode; deger: string; etiket: string }> = ({ simge, deger, etiket }) => (
  <div className="flex min-w-0 flex-1 flex-col items-center px-3 text-center sm:px-5">
    <span className="text-slate-600">{simge}</span>
    <span className={`mt-1 break-words text-lg font-extrabold leading-tight sm:text-xl ${LACIVERT}`}>{deger}</span>
    <span className="text-xs text-slate-600 sm:text-sm">{etiket}</span>
  </div>
);

const UstAlan: React.FC<{
  kimlik: SirketAcikKimlik;
  acikIlan: number;
  kapakYolu?: string | null;
  takipEylemi?: React.ReactNode;
  takipciSayisi?: number | null;
}> = ({ kimlik, acikIlan, kapakYolu, takipEylemi, takipciSayisi }) => {
  const [acik, setAcik] = React.useState(false);
  const [paylasimNotu, setPaylasimNotu] = React.useState<string | null>(null);
  const [logoBozuk, setLogoBozuk] = React.useState(false);
  const uzun = (kimlik.aciklama ?? '').length > 180;
  const meta = [kimlik.sektor, kimlik.konum].filter(Boolean) as string[];

  const paylas = async () => {
    const url = `${window.location.origin}/sirket/${kimlik.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${kimlik.ad} | StajımVar`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setPaylasimNotu('Bağlantı kopyalandı');
    } catch (e) {
      /* Paylaşım penceresini kapatmak hata değil. */
      if ((e as Error)?.name !== 'AbortError') setPaylasimNotu('Bağlantı kopyalanamadı');
    }
    window.setTimeout(() => setPaylasimNotu(null), 2500);
  };

  const sayaclar = [
    <Sayac key="ilan" simge={<Briefcase aria-hidden className="h-5 w-5" />} deger={String(acikIlan)} etiket="Açık ilan" />,
    kimlik.calisanSayisi && <Sayac key="calisan" simge={<Users aria-hidden className="h-5 w-5" />} deger={kimlik.calisanSayisi} etiket="Çalışan" />,
    kimlik.konum && <Sayac key="merkez" simge={<MapPin aria-hidden className="h-5 w-5" />} deger={kimlik.konum} etiket="Merkez" />,
    typeof takipciSayisi === 'number' && (
      <Sayac key="takipci" simge={<Users aria-hidden className="h-5 w-5" />} deger={String(takipciSayisi)} etiket="Takipçi" />
    ),
  ].filter(Boolean) as React.ReactNode[];

  return (
    <header className="relative overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      {/*
        KAPAK BANDI SABİT YÜKSEKLİKTE (5 Aralık 2026): 3:1 oran geniş ekranda
        ~570 px oluyordu ve ad kapağın üstüne biniyordu (STEMXR, canlı).
        Bant telefonda 128, masaüstünde 224 px; görsel ortadan kırpılıyor.
      */}
      {kapakYolu ? (
        <KapakFotografi ad={kimlik.ad} yol={kapakYolu} className="h-32 w-full !aspect-auto sm:h-56" />
      ) : null}
      <div
        className={`relative px-4 pb-5 sm:px-8 sm:pb-7 ${kapakYolu ? 'pt-4' : 'pt-5 sm:pt-7'}`}
        style={kapakYolu ? undefined : { background: 'linear-gradient(100deg, #EEF4FF 0%, #F4F2FB 45%, #FCE9EF 100%)' }}
      >
        {!kapakYolu && (
          /* Referanstaki sağ alttaki yumuşak dalga; süs, içerik değil. */
          <svg aria-hidden className="pointer-events-none absolute -right-10 bottom-0 h-40 w-[520px] opacity-60" viewBox="0 0 520 160" fill="none">
            <path d="M0 150 C 140 60, 280 170, 520 40 L520 160 L0 160Z" fill="#F9D3DE" fillOpacity="0.55" />
            <path d="M60 160 C 200 90, 330 175, 520 90 L520 160Z" fill="#F6C1D1" fillOpacity="0.45" />
          </svg>
        )}
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
          <div className="flex min-w-0 flex-1 gap-4 sm:gap-6">
            {/* Kapak varsa yalnız LOGO banda biniyor; ad ve rozet beyaz zeminde kalıyor. */}
            <div className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:h-40 sm:w-40 sm:p-5 ${kapakYolu ? '-mt-12 sm:-mt-20' : ''}`}>
              {kimlik.logoUrl && !logoBozuk ? (
                <img src={kimlik.logoUrl} alt={`${kimlik.ad} logosu`} className="h-full w-full object-contain" onError={() => setLogoBozuk(true)} />
              ) : (
                <span aria-hidden className={`text-3xl font-extrabold sm:text-5xl ${LACIVERT}`}>
                  {kimlik.ad.trim().slice(0, 2).toLocaleUpperCase('tr')}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 pt-1 sm:pt-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <h1 className={`break-words text-2xl font-extrabold tracking-tight sm:text-[32px] sm:leading-tight ${LACIVERT}`}>{kimlik.ad}</h1>
                {kimlik.dogrulandi && (
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck aria-hidden className="h-6 w-6 fill-blue-600 text-white" />
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-100">Doğrulanmış Kurum</span>
                  </span>
                )}
              </div>
              {meta.length > 0 && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-slate-700 sm:text-base">
                  {meta.map((m, i) => (
                    <React.Fragment key={m}>
                      {i > 0 && <span aria-hidden className="text-slate-400">•</span>}
                      <span>{m}</span>
                    </React.Fragment>
                  ))}
                </p>
              )}
              {kimlik.aciklama && (
                <div className="mt-3 max-w-3xl">
                  <p id="sirket-kisa-aciklama" className={`whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px] ${acik ? '' : 'line-clamp-2'}`}>
                    {kimlik.aciklama}
                  </p>
                  {uzun && (
                    <button
                      type="button"
                      aria-expanded={acik}
                      aria-controls="sirket-kisa-aciklama"
                      onClick={() => setAcik((x) => !x)}
                      className={`mt-1 inline-flex min-h-10 items-center text-sm font-bold text-blue-700 hover:underline ${ODAK}`}
                    >
                      {acik ? 'Daha az göster' : 'Devamını gör'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:w-[420px] lg:items-end">
            <div className="flex items-center gap-2 lg:justify-end">
              {takipEylemi}
              <button
                type="button"
                onClick={paylas}
                aria-label={`${kimlik.ad} profilini paylaş`}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:text-blue-700 ${ODAK}`}
              >
                <Share2 aria-hidden className="h-5 w-5" />
              </button>
              <span role="status" className="text-xs font-semibold text-emerald-700">{paylasimNotu}</span>
            </div>
            <div className="flex w-full divide-x divide-slate-300/70 rounded-2xl bg-white/60 py-3 backdrop-blur-sm lg:bg-transparent lg:py-0 lg:backdrop-blur-none">
              {sayaclar}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

/* ------------------------------------------------------------- süzgeç paneli */

type Secim = { calisma: string[]; sehir: string[]; sure: string[]; ucret: string[]; bolum: string[] };
type Secenek = { deger: string; etiket: string; adet: number };

const SuzgecGrubu: React.FC<{
  baslik: string; secenekler: Secenek[]; secili: string[]; onDegis: (x: string[]) => void; ad: string;
}> = ({ baslik, secenekler, secili, onDegis, ad }) => {
  if (!secenekler.length) return null;
  return (
    <fieldset className="border-b border-slate-200 py-4 last:border-b-0">
      <legend className={`mb-2 text-[15px] font-bold ${LACIVERT}`}>{baslik}</legend>
      <ul className="space-y-1">
        {secenekler.map((s) => {
          const kimlik = `${ad}-${s.deger}`;
          const isaretli = secili.includes(s.deger);
          return (
            <li key={s.deger}>
              <label htmlFor={kimlik} className="flex min-h-10 cursor-pointer items-center gap-3 text-[15px] text-slate-700">
                <input
                  id={kimlik}
                  type="checkbox"
                  checked={isaretli}
                  onChange={() => onDegis(isaretli ? secili.filter((x) => x !== s.deger) : [...secili, s.deger])}
                  className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span className="min-w-0 flex-1 break-words">{s.etiket}</span>
                <span className="text-slate-500">({s.adet})</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
};

const SuzgecIcerigi: React.FC<{
  secenekler: ReturnType<typeof suzgecSecenekleri>; secim: Secim; setSecim: (s: Secim) => void; ad: string;
}> = ({ secenekler, secim, setSecim, ad }) => (
  <>
    <SuzgecGrubu ad={`${ad}-calisma`} baslik="Çalışma şekli" secenekler={secenekler.calisma} secili={secim.calisma} onDegis={(x) => setSecim({ ...secim, calisma: x })} />
    <SuzgecGrubu ad={`${ad}-sehir`} baslik="Şehir" secenekler={secenekler.sehir} secili={secim.sehir} onDegis={(x) => setSecim({ ...secim, sehir: x })} />
    <SuzgecGrubu ad={`${ad}-sure`} baslik="Staj süresi" secenekler={secenekler.sure} secili={secim.sure} onDegis={(x) => setSecim({ ...secim, sure: x })} />
    <SuzgecGrubu ad={`${ad}-ucret`} baslik="Ücret" secenekler={secenekler.ucret} secili={secim.ucret} onDegis={(x) => setSecim({ ...secim, ucret: x })} />
    <SuzgecGrubu ad={`${ad}-bolum`} baslik="İlgili bölümler" secenekler={secenekler.bolum} secili={secim.bolum} onDegis={(x) => setSecim({ ...secim, bolum: x })} />
  </>
);

/* ----------------------------------------------------------------- ilan satırı */

const IlanSatiri: React.FC<{
  ilan: InternshipListing;
  /** Kartın logosu: şirketin kendisi (herkese açık ilan kartıyla aynı bileşen). */
  sirketAdi: string;
  logoUrl?: string | null;
  kaydetGorunur: boolean;
  kayitli: boolean;
  onKaydet: () => void;
  onBasvur: () => void;
  onNavigate: (yol: string) => void;
}> = ({ ilan, sirketAdi, logoUrl, kaydetGorunur, kayitli, onKaydet, onBasvur, onNavigate }) => {
  const yol = `/ilan/${listingSlug(ilan)}`;
  const basvuru = basvuruYolu(ilan);
  const disMi = basvuru.anaEylem !== 'platform-ici';
  const basvurulabilir = disMi ? Boolean(basvuru.resmiAdres) : SITE_ICI_BASVURU_ACIK;
  const son = tarihMetni(ilan.applicationDeadline);
  const ucret = ucretEtiketi(ilan);
  const calisma = CALISMA_ETIKETI[ilan.workType as keyof typeof CALISMA_ETIKETI];
  const yer = ilan.city ? konumEtiketi(ilan.city) : null;
  const git = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(yol);
  };

  return (
    <li className={`${KART} flex flex-col gap-3 p-4 transition-colors hover:border-blue-300 sm:flex-row sm:items-center sm:gap-5 sm:p-5`}>
      <div className="flex min-w-0 flex-1 items-start gap-4">
        {/*
          ŞİRKET LOGOSU (11 Aralık 2026, kullanıcı isteği): kart her ilanda
          ilanın konusuna göre bir simge (çanta, kod…) çiziyordu. Artık
          herkese açık ilan kartıyla aynı `ListingLogo`: şirket logosu, yoksa
          ya da yüklenemezse adın baş harfleri. Logo standardı tek yerde.
        */}
        <ListingLogo name={sirketAdi} logoUrl={logoUrl ?? undefined} />
        <div className="min-w-0 flex-1">
          <a href={yol} onClick={git} className={`break-words text-base font-extrabold hover:text-blue-700 sm:text-lg ${LACIVERT} ${ODAK}`}>
            {ilan.title}
          </a>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
            {(yer || calisma) && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden className="h-4 w-4 text-slate-500" />
                {[yer, calisma && `(${calisma})`].filter(Boolean).join(' ')}
              </span>
            )}
            {ilan.duration?.trim() && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden className="h-4 w-4 text-slate-500" />
                {sureEtiketi(ilan.duration)}
              </span>
            )}
            {ucret && (
              <span className="inline-flex items-center gap-1.5">
                <Wallet aria-hidden className="h-4 w-4 text-slate-500" />
                {ucret}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
        {son && (
          <div className="text-sm sm:w-40 sm:text-left">
            <span className="block text-slate-500">Son başvuru:</span>
            <span className={`block font-bold ${LACIVERT}`}>{son}</span>
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {basvurulabilir ? (
            <button
              type="button"
              onClick={onBasvur}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-[15px] font-bold text-white shadow-sm hover:bg-blue-700 sm:min-w-36 sm:justify-center ${ODAK}`}
            >
              Başvur
              {disMi && <ExternalLink aria-hidden className="h-4 w-4" />}
              {disMi && <span className="sr-only">(şirketin sitesinde açılır)</span>}
            </button>
          ) : (
            /* Başvuru adresi yok: basılamayan düğme yerine ilan sayfası. */
            <a
              href={yol}
              onClick={git}
              className={`inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:border-blue-400 ${ODAK}`}
              title="Başvuru bağlantısı bu ilanda yok; nasıl başvurulacağı ilan sayfasında."
            >
              Ayrıntılar
            </a>
          )}
          {kaydetGorunur && (
            <button
              type="button"
              onClick={onKaydet}
              aria-pressed={kayitli}
              aria-label={kayitli ? `${ilan.title} kaydedildi, kaldır` : `${ilan.title} ilanını kaydet`}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 hover:text-blue-700 ${ODAK}`}
            >
              <Bookmark aria-hidden className={`h-6 w-6 ${kayitli ? 'fill-blue-600 text-blue-600' : ''}`} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
};

/* ------------------------------------------------------------------ sekmeler */

const BosDurum: React.FC<{ simge: React.ReactNode; baslik: string; metin?: string }> = ({ simge, baslik, metin }) => (
  <div className={`${KART} flex flex-col items-center px-6 py-12 text-center`}>
    <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">{simge}</span>
    <p className={`mt-4 text-base font-bold ${LACIVERT}`}>{baslik}</p>
    {metin && <p className="mt-1 max-w-md text-sm text-slate-600">{metin}</p>}
  </div>
);

/** Tam ekran görüntüleyici: ok tuşları ve Esc; arka sayfa kaymıyor. */
const FotografGoruntuleyici: React.FC<{
  fotolar: SirketFotografi[]; sira: number; sirketAdi: string; onSira: (i: number) => void; onKapat: () => void;
}> = ({ fotolar, sira, sirketAdi, onSira, onKapat }) => {
  const kapat = React.useRef<HTMLButtonElement>(null);
  const n = fotolar.length;
  React.useEffect(() => {
    const onceki = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    kapat.current?.focus();
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onKapat();
      else if (e.key === 'ArrowRight' && n > 1) onSira((sira + 1) % n);
      else if (e.key === 'ArrowLeft' && n > 1) onSira((sira - 1 + n) % n);
    };
    window.addEventListener('keydown', tus);
    return () => { document.body.style.overflow = onceki; window.removeEventListener('keydown', tus); };
  }, [sira, n, onKapat, onSira]);
  const f = fotolar[sira];
  const ok = `absolute top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow hover:bg-white ${ODAK}`;
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950/90" role="dialog" aria-modal="true" aria-label={`${sirketAdi} fotoğrafları`}>
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white">
        <span>{sira + 1} / {n}</span>
        <button ref={kapat} type="button" onClick={onKapat} aria-label="Kapat" className={`inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 ${ODAK}`}>
          <X aria-hidden className="h-6 w-6" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4">
        <img src={f.adres} alt={f.aciklama || `${sirketAdi} fotoğrafı ${sira + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
        {n > 1 && (
          <>
            <button type="button" onClick={() => onSira((sira - 1 + n) % n)} aria-label="Önceki fotoğraf" className={`${ok} left-3`}>
              <ChevronLeft aria-hidden className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => onSira((sira + 1) % n)} aria-label="Sonraki fotoğraf" className={`${ok} right-3`}>
              <ChevronRight aria-hidden className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
      {f.aciklama && <p className="px-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-center text-sm text-white/90">{f.aciklama}</p>}
    </div>
  );
};

export const SirketKariyerSayfasi: React.FC<Props> = ({
  kimlik, ilanlar, kapakYolu, takipEylemi, takipciSayisi, ogrenciId, oturumVar, kayitlilar, onKaydet,
  onGirisGerekli, onNavigate, yanBloklar, ilanYokEki, bilgiNotu, fotograflar = null, kullaniciId = null,
}) => {
  const [buyuk, setBuyuk] = React.useState<number | null>(null);
  const [sekme, setSekme] = React.useState<Sekme>(ilkSekme);
  const [secim, setSecim] = React.useState<Secim>({ ...BOS_SECIM } as unknown as Secim);
  const [siralama, setSiralama] = React.useState('yeni');
  const [panelAcik, setPanelAcik] = React.useState(false);
  const sekmeRefleri = React.useRef<Record<string, HTMLButtonElement | null>>({});

  const sekmeSec = (s: Sekme, odakla = false) => {
    setSekme(s);
    const u = new URL(window.location.href);
    if (s === 'ilanlar') u.searchParams.delete('sekme');
    else u.searchParams.set('sekme', s);
    window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
    if (odakla) sekmeRefleri.current[s]?.focus();
  };
  const sekmeKlavye = (e: React.KeyboardEvent) => {
    const i = SEKMELER.indexOf(sekme);
    if (e.key === 'ArrowRight') sekmeSec(SEKMELER[(i + 1) % SEKMELER.length], true);
    else if (e.key === 'ArrowLeft') sekmeSec(SEKMELER[(i - 1 + SEKMELER.length) % SEKMELER.length], true);
    else return;
    e.preventDefault();
  };

  const secenekler = React.useMemo(() => suzgecSecenekleri(ilanlar, konumEtiketi), [ilanlar]);
  const gorunen = React.useMemo(
    () => ilanlariSirala(ilanlariSuz(ilanlar, secim, konumEtiketi), siralama),
    [ilanlar, secim, siralama],
  );
  const seciliSayi = secimSayisi(secim);
  const temizle = () => setSecim({ ...BOS_SECIM } as unknown as Secim);

  /* Mobil panel açıkken arka sayfa kaymasın; Esc kapatsın. */
  React.useEffect(() => {
    if (!panelAcik) return;
    const onceki = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanelAcik(false); };
    window.addEventListener('keydown', tus);
    return () => { document.body.style.overflow = onceki; window.removeEventListener('keydown', tus); };
  }, [panelAcik]);

  /* İşveren oturumunda kaydet yok; oturumsuz ziyaretçide giriş açıyor. */
  const kaydetGorunur = Boolean(ogrenciId) || !oturumVar;
  const kaydet = (id: string) => {
    if (!(ogrenciId ?? CIHAZ_SAHIBI)) { onGirisGerekli?.(); return; }
    onKaydet(id);
  };

  const basvur = (ilan: InternshipListing) => {
    const yol = basvuruYolu(ilan);
    const ilanYolu = `/ilan/${listingSlug(ilan)}`;
    /* Platform içi başvuru: ilan sayfasındaki mevcut akış (giriş kapısı, profil, gönderim). */
    if (yol.anaEylem === 'platform-ici') { onNavigate(ilanYolu); return; }
    const adres = guvenliDisAdres(yol.resmiAdres);
    if (!adres) { onNavigate(ilanYolu); return; }
    /* MİSAFİR DIŞARI GİTMİYOR, KAYDA GİDİYOR (9 Kasım 2026 kararı, ilan sayfasıyla aynı). */
    if (DIS_BASVURU_UYELIK_ISTER && !oturumVar && onGirisGerekli) {
      onGirisGerekli({ tur: 'dis', ilanId: ilan.id, yol: window.location.pathname, disAdres: adres, baslik: ilan.title });
      return;
    }
    disBasvuruBildir(ilanYolu, ilan.title);
    window.open(adres, '_blank', 'noopener,noreferrer');
  };

  const sekmeEtiketi: Record<Sekme, { ad: string; simge: React.ReactNode }> = {
    ilanlar: { ad: `İlanlar (${ilanlar.length})`, simge: <Briefcase aria-hidden className="h-5 w-5" /> },
    hakkinda: { ad: 'Hakkında', simge: <Info aria-hidden className="h-5 w-5" /> },
    deneyimler: { ad: 'Çalışan Deneyimleri', simge: <MessageSquareQuote aria-hidden className="h-5 w-5" /> },
    fotograflar: { ad: fotograflar?.length ? `Fotoğraflar (${fotograflar.length})` : 'Fotoğraflar', simge: <Images aria-hidden className="h-5 w-5" /> },
  };

  const siralamaKutusu = (kimlikEki: string) => (
    <label className="flex w-full items-center gap-2 text-sm sm:w-auto">
      <span className="sr-only sm:not-sr-only sm:text-slate-600">Sıralama:</span>
      <select
        id={`sirket-siralama-${kimlikEki}`}
        value={siralama}
        onChange={(e) => setSiralama(e.target.value)}
        className={`min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold sm:w-auto ${LACIVERT} ${ODAK}`}
      >
        {SIRALAMALAR.map((s) => <option key={s.deger} value={s.deger}>{s.etiket}</option>)}
      </select>
    </label>
  );

  const linkedin = kimlik.linkedinUrl && LINKEDIN_DESENI.test(kimlik.linkedinUrl) ? kimlik.linkedinUrl : null;
  const instagram = kimlik.instagramUrl && INSTAGRAM_DESENI.test(kimlik.instagramUrl) ? kimlik.instagramUrl : null;
  const site = guvenliDisAdres(kimlik.siteUrl ?? undefined);
  const ilanSehirleri = [...new Set(ilanlar.map((i) => (i.city ? konumEtiketi(i.city) : '')).filter(Boolean))];
  const kunye: Array<[string, React.ReactNode]> = [
    kimlik.sektor && ['Sektör', kimlik.sektor],
    kimlik.kurulusYili && ['Kuruluş yılı', String(kimlik.kurulusYili)],
    kimlik.calisanSayisi && ['Çalışan sayısı', kimlik.calisanSayisi],
    kimlik.konum && ['Merkez', kimlik.konum],
    kimlik.faaliyetSehirleri?.length && ['Faaliyet gösterilen şehirler', kimlik.faaliyetSehirleri.join(', ')],
    ilanSehirleri.length > 0 && ['İlan verilen şehirler', ilanSehirleri.join(', ')],
    site && ['Web sitesi', <a key="s" href={site} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-blue-700 hover:underline">{site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>],
    linkedin && ['LinkedIn', <a key="l" href={linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 hover:underline">Şirket sayfası</a>],
    instagram && ['Instagram', <a key="i" href={instagram} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 hover:underline">@{instagram.replace(/\/$/, '').split('/').pop()}</a>],
  ].filter(Boolean) as Array<[string, React.ReactNode]>;
  /* Ekler bileşeni sosyal bağlantıları künyede tekrar çizmesin: yalnız video ve yan haklar. */
  const ekKimlik: SirketAcikKimlik = { ...kimlik, linkedinUrl: null, instagramUrl: null };

  return (
    <div className="space-y-5 sm:space-y-6">
      <UstAlan kimlik={kimlik} acikIlan={ilanlar.length} kapakYolu={kapakYolu} takipEylemi={takipEylemi} takipciSayisi={takipciSayisi} />

      {bilgiNotu && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{bilgiNotu}</div>}

      <nav aria-label="Şirket profili bölümleri" className="-mx-4 overflow-x-auto overflow-y-hidden border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-2 [&::-webkit-scrollbar]:hidden">
        <div role="tablist" aria-label="Şirket profili" onKeyDown={sekmeKlavye} className="flex min-w-max gap-1 sm:gap-4">
          {SEKMELER.map((s) => {
            const secili = sekme === s;
            return (
              <button
                key={s}
                ref={(el) => { sekmeRefleri.current[s] = el; }}
                id={`sirket-sekme-${s}`}
                role="tab"
                type="button"
                aria-selected={secili}
                aria-controls={`sirket-panel-${s}`}
                tabIndex={secili ? 0 : -1}
                onClick={() => sekmeSec(s)}
                className={`-mb-px inline-flex min-h-12 items-center gap-2 border-b-[3px] px-3 text-[15px] font-semibold transition-colors sm:px-4 ${
                  secili ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'
                } ${ODAK}`}
              >
                {sekmeEtiketi[s].simge}
                {sekmeEtiketi[s].ad}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ------------------------------------------------------- İLANLAR */}
      <section id="sirket-panel-ilanlar" role="tabpanel" aria-labelledby="sirket-sekme-ilanlar" hidden={sekme !== 'ilanlar'}>
        {ilanlar.length === 0 ? (
          <div className="space-y-4">
            <BosDurum
              simge={<Briefcase className="h-7 w-7" />}
              baslik="Şu anda açık ilanı yok"
              metin={`Yeni ilan açıldığında burada görünür.${UYE_GIRISI_ACIK ? ' Şirketi takip edersen bildirim alırsın.' : ''}`}
            />
            {ilanYokEki}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6">
            <aside className={`${KART} hidden self-start p-5 lg:sticky lg:top-24 lg:block`} aria-labelledby="sirket-suzgec-baslik">
              <h2 id="sirket-suzgec-baslik" className={`flex items-center gap-2 border-b border-slate-200 pb-4 text-lg font-extrabold ${LACIVERT}`}>
                <SlidersHorizontal aria-hidden className="h-5 w-5 text-blue-700" />
                İlanları filtrele
              </h2>
              <SuzgecIcerigi secenekler={secenekler} secim={secim} setSecim={setSecim} ad="masa" />
              <button
                type="button"
                onClick={temizle}
                disabled={seciliSayi === 0}
                className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-slate-300 text-sm font-bold text-slate-800 hover:border-blue-400 disabled:cursor-not-allowed disabled:opacity-50 ${ODAK}`}
              >
                <RotateCcw aria-hidden className="h-4 w-4" />
                Filtreleri temizle
              </button>
            </aside>

            <div className={`${KART} min-w-0 p-4 sm:p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <h2 className={`text-lg font-extrabold sm:text-xl ${LACIVERT}`}>
                  {kimlik.ad} ilanları <span className="font-bold text-slate-500">({gorunen.length})</span>
                </h2>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setPanelAcik(true)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold ${LACIVERT} lg:hidden ${ODAK}`}
                  >
                    <SlidersHorizontal aria-hidden className="h-4 w-4" />
                    Filtrele{seciliSayi > 0 ? ` (${seciliSayi})` : ''}
                  </button>
                  <div className="ml-auto min-w-0 flex-1 sm:flex-none">{siralamaKutusu('liste')}</div>
                </div>
              </div>

              {gorunen.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-700">
                  <p className="font-bold">Bu filtrelere uygun ilan yok.</p>
                  <button type="button" onClick={temizle} className={`mt-2 min-h-10 font-bold text-blue-700 hover:underline ${ODAK}`}>
                    Filtreleri temizle
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {gorunen.map((ilan) => (
                    <IlanSatiri
                      key={ilan.id}
                      ilan={ilan}
                      sirketAdi={kimlik.ad}
                      logoUrl={kimlik.logoUrl}
                      kaydetGorunur={kaydetGorunur}
                      kayitli={kayitlilar.has(ilan.id)}
                      onKaydet={() => kaydet(ilan.id)}
                      onBasvur={() => basvur(ilan)}
                      onNavigate={onNavigate}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/*
          Gövdeye portal: sayfa kabuğundaki dönüşümlü (transform) bir ata
          `fixed` konumu kendine bağlıyordu; panel ekranın altından taşıyor
          ve düğmeleri görünmüyordu (canlıda telefonla ölçüldü).
        */}
        {panelAcik && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-labelledby="sirket-suzgec-mobil">
            <button type="button" aria-label="Filtreleri kapat" className="absolute inset-0 bg-slate-900/40" onClick={() => setPanelAcik(false)} />
            <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 id="sirket-suzgec-mobil" className={`text-lg font-extrabold ${LACIVERT}`}>İlanları filtrele</h2>
                <button type="button" onClick={() => setPanelAcik(false)} aria-label="Kapat" className={`inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 ${ODAK}`}>
                  <X aria-hidden className="h-5 w-5" />
                </button>
              </div>
              <div className="overflow-y-auto px-5">
                <SuzgecIcerigi secenekler={secenekler} secim={secim} setSecim={setSecim} ad="mobil" />
              </div>
              <div className="flex gap-3 border-t border-slate-200 px-5 py-4">
                <button type="button" onClick={temizle} disabled={seciliSayi === 0} className={`min-h-12 flex-1 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 disabled:opacity-50 ${ODAK}`}>
                  Temizle
                </button>
                <button type="button" onClick={() => setPanelAcik(false)} className={`min-h-12 flex-[2] rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 ${ODAK}`}>
                  {gorunen.length} ilanı göster
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      </section>

      {/* ------------------------------------------------------ HAKKINDA */}
      <section id="sirket-panel-hakkinda" role="tabpanel" aria-labelledby="sirket-sekme-hakkinda" hidden={sekme !== 'hakkinda'}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
          <div className="space-y-5">
            {kimlik.aciklama || kimlik.kultur || (kimlik.yanHaklar?.length ?? 0) > 0 || kimlik.videoUrl ? (
              <div className={`${KART} space-y-5 p-5 sm:p-6`}>
                {kimlik.aciklama && (
                  <div>
                    <h2 className={`text-lg font-extrabold ${LACIVERT}`}>Şirket hakkında</h2>
                    <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{kimlik.aciklama}</p>
                  </div>
                )}
                {kimlik.kultur && (
                  <div className={kimlik.aciklama ? 'border-t border-slate-100 pt-5' : ''}>
                    <h2 className={`text-lg font-extrabold ${LACIVERT}`}>Şirket kültürü</h2>
                    <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{kimlik.kultur}</p>
                  </div>
                )}
                <SirketSayfasiEkleri kimlik={ekKimlik} />
              </div>
            ) : (
              <BosDurum simge={<Building2 className="h-7 w-7" />} baslik={`${kimlik.ad} henüz tanıtım bilgisi eklemedi`} />
            )}
            {/* Yalnız sekme açıkken yükleniyor; stajyer deneyimi yoksa hiç çizilmiyor. */}
            {sekme === 'hakkinda' && kimlik.id && (
              <StajyerlerimizBolumu companyId={kimlik.id} onTumDeneyimler={() => sekmeSec('deneyimler', true)} />
            )}
          </div>
          <div className="space-y-4">
            {kunye.length > 0 && (
              <section className={`${KART} p-5`} aria-labelledby="sirket-kunye-baslik">
                <h2 id="sirket-kunye-baslik" className={`text-base font-extrabold ${LACIVERT}`}>Künye</h2>
                <dl className="mt-3 space-y-3 text-sm">
                  {kunye.map(([etiket, deger]) => (
                    <div key={etiket}>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{etiket}</dt>
                      <dd className="mt-0.5 break-words text-slate-800">{deger}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {yanBloklar}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------- ÇALIŞAN DENEYİMLERİ */}
      <section id="sirket-panel-deneyimler" role="tabpanel" aria-labelledby="sirket-sekme-deneyimler" hidden={sekme !== 'deneyimler'}>
        {/* Sekme açılınca yükleniyor: her ziyaretçi için istek atılmasın. */}
        {sekme === 'deneyimler' && (
          <DeneyimlerSekmesi
            companyId={kimlik.id}
            sirketAdi={kimlik.ad}
            kullaniciId={kullaniciId}
            ogrenciMi={Boolean(ogrenciId)}
            onGiris={() => onGirisGerekli?.()}
          />
        )}
      </section>

      {/* ---------------------------------------------------- FOTOĞRAFLAR */}
      <section id="sirket-panel-fotograflar" role="tabpanel" aria-labelledby="sirket-sekme-fotograflar" hidden={sekme !== 'fotograflar'}>
        {fotograflar === null ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-100" />)}
          </div>
        ) : fotograflar.length === 0 ? (
          <BosDurum simge={<Images className="h-7 w-7" />} baslik={`${kimlik.ad} henüz fotoğraf eklemedi`} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {fotograflar.map((f, i) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setBuyuk(i)}
                  aria-label={`${f.aciklama || `Fotoğraf ${i + 1}`} — büyüt`}
                  className={`group block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${ODAK}`}
                >
                  <img src={f.adres} alt={f.aciklama || `${kimlik.ad} fotoğrafı ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]" />
                </button>
                {f.aciklama && <p className="mt-1.5 line-clamp-2 text-sm text-slate-700">{f.aciklama}</p>}
              </li>
            ))}
          </ul>
        )}
        {buyuk !== null && fotograflar && fotograflar[buyuk] && typeof document !== 'undefined' && createPortal(
          <FotografGoruntuleyici
            fotolar={fotograflar}
            sira={buyuk}
            sirketAdi={kimlik.ad}
            onSira={setBuyuk}
            onKapat={() => setBuyuk(null)}
          />,
          document.body,
        )}
      </section>
    </div>
  );
};
