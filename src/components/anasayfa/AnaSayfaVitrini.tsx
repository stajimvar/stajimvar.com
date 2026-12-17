import React from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Globe2,
  GraduationCap,
  Layers,
  MapPin,
  Megaphone,
  Plane,
  Send,
  Sparkles,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import type { InternshipListing, StudentProfile } from '../../types';
import type { PublishedListingsCatalogPage } from '../../lib/queries';
import { fetchPopulerIlanlar, fetchSonBasvuruIlanlari } from '../../lib/queries/anasayfa';
import { fetchOpportunities, type Opportunity } from '../../lib/opportunities';
import { firsatKategorisi } from '../../lib/firsat-kategori.mjs';
import { kariyerTakvimi } from '../../lib/kariyer-takvimi.mjs';
import { istanbulBugun } from '../../lib/istanbul-bugun.mjs';
import { anaSayfaDuyurulari, donemSlaytlari } from '../../lib/anasayfa-takvimi.mjs';
import { anaSayfaBannerlari } from '../../lib/anasayfa-bannerlari.mjs';
import { profilDolulugu } from '../../lib/cv-hazirlik.mjs';
import { seninIcinSec } from '../../lib/senin-icin.mjs';
import { kisaTarihMetni, tarihMetni } from '../../lib/tarih.mjs';
import { listingSlug } from '../../lib/slug';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { ANA_SAYFA_H1 } from '../../lib/seo/staj-ilanlari-basligi.mjs';
import { ListingLogo } from '../ListingLogo';
import { EslesmeEpostasiAnahtari } from '../EslesmeEpostasiAnahtari';

/**
 * MASAÜSTÜ ANA SAYFA VİTRİNİ (17 Aralık 2026, kullanıcı kararı)
 *
 * "Mevsime, akademik takvime ve öğrencilerin ihtiyaçlarına göre değişen
 * dinamik ana sayfa" — yalnız geniş ekranda (lg+). Telefon ana sayfası
 * olduğu gibi kaldı.
 *
 * Neyin nereden geldiği:
 *   · Dönem slaytları ve Duyurular → lib/anasayfa-takvimi.mjs (ay
 *     tablosu; Istanbul saatiyle). Kesin tarih yalnız canlı veriden.
 *   · Sayılar → katalog (ilanlar) ve fırsatlar tablosu. Sıfır olan kart
 *     çizilmiyor; tasarımdaki Part-time / MT / Tam zamanlı kartları bu
 *     yüzden yok (veride bu türde ilan yok).
 *   · Kariyer Takvimi (18 Aralık 2026) → lib/kariyer-takvimi.mjs: son
 *     başvurusu yaklaşan staj ilanları, burslar, yarışmalar, programlar;
 *     kariyer etkinliği kaydı gelince başlangıç günüyle o da giriyor.
 *   · Kariyerini Geliştir → sitedeki dört rehber (sabit bağlantılar).
 *
 * Bannerlar (17 Aralık 2026, site sahibinin gönderdiği görseller) →
 *     lib/anasayfa-bannerlari.mjs: her banner yalnız görseldeki yazı
 *     doğruyken çiziliyor (Erasmus+ ve yarışma veri gelene kadar gizli).
 *     Hero'daki öğrenci fotoğrafı ana bannerdan kırpıldı; o görseldeki
 *     sayı kutuları kullanılmıyor, sayılar canlı veriden HTML.
 *
 * Uydurma yok: sahte sayı, "Erasmus+ semineri" gibi
 * verisi olmayan öğe çizilmiyor.
 */

interface AnaSayfaVitriniProps {
  ogrenci: StudentProfile | null;
  fotografVar: boolean;
  katalog: PublishedListingsCatalogPage;
  onNavigate: (to: string) => void;
  onGirisYap: () => void;
  onKayitOl: () => void;
}

type SekmeId = 'senin-icin' | 'yeni' | 'populer' | 'son-basvuru';

const SLAYT_SURESI_MS = 7000;

/* Sol tık uygulama içinde, orta tık / Ctrl+tık yeni sekmede (gerçek <a>). */
function useBaglanti(onNavigate: (to: string) => void) {
  return React.useCallback(
    (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onNavigate(href);
    },
    [onNavigate],
  );
}

const sayi = (n: number) => new Intl.NumberFormat('tr-TR').format(n);

/* ------------------------------------------------------------------ */
/* Sayılar                                                             */
/* ------------------------------------------------------------------ */

function katalogSayilari(katalog: PublishedListingsCatalogPage) {
  const ulkeler = katalog.facets?.countries ?? [];
  const yurtDisi = ulkeler
    .filter((u) => u.code && u.code.toUpperCase() !== 'TR' && u.code !== 'remote')
    .reduce((t, u) => t + (u.count || 0), 0);
  const tumu = ulkeler.reduce((t, u) => t + (u.count || 0), 0);
  return { toplam: Math.max(tumu, katalog.total), yurtDisi };
}

function firsatSayilari(firsatlar: Opportunity[]) {
  let burslar = 0;
  let programlar = 0;
  let yarismalar = 0;
  for (const f of firsatlar) {
    const k = firsatKategorisi(f.opportunityType);
    if (k === 'burslar') burslar += 1;
    if (k === 'programlar') programlar += 1;
    if (k === 'yarismalar') yarismalar += 1;
  }
  return { burslar, programlar, yarismalar };
}

/* ------------------------------------------------------------------ */
/* Ana bileşen                                                         */
/* ------------------------------------------------------------------ */

export const AnaSayfaVitrini: React.FC<AnaSayfaVitriniProps> = ({
  ogrenci,
  fotografVar,
  katalog,
  onNavigate,
  onGirisYap,
  onKayitOl,
}) => {
  const tik = useBaglanti(onNavigate);
  const [firsatlar, setFirsatlar] = React.useState<Opportunity[] | null>(null);
  const [populer, setPopuler] = React.useState<InternshipListing[] | null>(null);
  const [sonBasvuru, setSonBasvuru] = React.useState<InternshipListing[] | null>(null);

  React.useEffect(() => {
    let iptal = false;
    fetchOpportunities()
      .then((v) => !iptal && setFirsatlar(v))
      .catch(() => !iptal && setFirsatlar([]));
    fetchPopulerIlanlar(4).then((v) => !iptal && setPopuler(v));
    fetchSonBasvuruIlanlari(6).then((v) => !iptal && setSonBasvuru(v));
    return () => {
      iptal = true;
    };
  }, []);

  const simdi = React.useMemo(() => new Date(), []);
  const ks = katalogSayilari(katalog);
  const fs = firsatSayilari(firsatlar ?? []);
  const bannerlar = React.useMemo(() => anaSayfaBannerlari({ simdi, firsatlar }), [simdi, firsatlar]);

  /* En yakın gerçek son başvuru: ilan ya da fırsat, hangisi önceyse. */
  const enYakinSonTarih = React.useMemo(() => {
    const adaylar: Array<{ baslik: string; tarih: string; href: string }> = [];
    const ilan = sonBasvuru?.[0];
    if (ilan?.applicationDeadline) {
      adaylar.push({
        baslik: `${ilan.companyName}: ${ilan.title}`,
        tarih: ilan.applicationDeadline,
        href: `/ilan/${listingSlug(ilan)}`,
      });
    }
    const firsat = (firsatlar ?? []).find((f) => f.applicationDeadline);
    if (firsat?.applicationDeadline) {
      adaylar.push({ baslik: firsat.title, tarih: firsat.applicationDeadline, href: `/firsatlar/${firsat.slug}` });
    }
    adaylar.sort((a, b) => Date.parse(a.tarih) - Date.parse(b.tarih));
    const ilk = adaylar[0];
    return ilk ? { ...ilk, tarih: tarihMetni(ilk.tarih, { yil: false }) ?? ilk.tarih } : null;
  }, [sonBasvuru, firsatlar]);

  const duyurular = React.useMemo(
    () => anaSayfaDuyurulari({ simdi, sonTarih: enYakinSonTarih, enFazla: 3 }),
    [simdi, enYakinSonTarih],
  );

  const takvim = React.useMemo(
    () =>
      kariyerTakvimi({
        ilanlar: (sonBasvuru ?? []).map((ilan) => ({
          id: String(ilan.id),
          title: ilan.title,
          companyName: ilan.companyName,
          applicationDeadline: ilan.applicationDeadline,
          href: `/ilan/${listingSlug(ilan)}`,
        })),
        firsatlar: firsatlar ?? [],
        bugun: istanbulBugun(simdi),
        enFazla: 6,
      }),
    [sonBasvuru, firsatlar, simdi],
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12" data-testid="anasayfa-vitrini">
      {/*
        H1 ön render'la AYNI ("Staj İlanları", ekran okuyucuda): arama
        motorunun gördüğü başlık ile tarayıcıdaki başlık ayrışmasın.
        Kaydırıcının başlıkları h2.
      */}
      <h1 className="sr-only">{ANA_SAYFA_H1}</h1>
      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Kaydirici simdi={simdi} sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          <KategoriKartlari sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          <BannerSirasi bannerlar={bannerlar} tik={tik} />
        </div>
        <aside className="space-y-6" aria-label="Sana özel">
          <KarsilamaKutusu
            ogrenci={ogrenci}
            fotografVar={fotografVar}
            tik={tik}
            onGirisYap={onGirisYap}
            onKayitOl={onKayitOl}
          />
          <Duyurular satirlar={duyurular} tik={tik} />
        </aside>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <OneCikanIlanlar
            ogrenci={ogrenci}
            katalog={katalog}
            populer={populer}
            sonBasvuru={sonBasvuru}
            tik={tik}
          />
          <KariyeriniGelistir tik={tik} />
        </div>
        <aside className="space-y-6" aria-label="Takvim">
          <KariyerTakvimi satirlar={takvim} tik={tik} />
          <BultenKutusu girisli={Boolean(ogrenci)} onKayitOl={onKayitOl} />
        </aside>
      </div>
    </div>
  );
};

type Tik = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => void;

/* ------------------------------------------------------------------ */
/* Hero kaydırıcı                                                      */
/* ------------------------------------------------------------------ */

interface Sayilar {
  toplam: number;
  yurtDisi: number;
  burslar: number;
  programlar: number;
  yarismalar: number;
}

const Kaydirici: React.FC<{ simdi: Date; sayilar: Sayilar; firsatlarHazir: boolean; tik: Tik }> = ({
  simdi,
  sayilar,
  firsatlarHazir,
  tik,
}) => {
  const donemler = React.useMemo(() => donemSlaytlari(simdi, 2), [simdi]);
  const slaytSayisi = 1 + donemler.length;
  const [aktif, setAktif] = React.useState(0);
  const [duraklat, setDuraklat] = React.useState(false);
  const azHareket = React.useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  React.useEffect(() => {
    if (duraklat || azHareket || slaytSayisi < 2) return;
    const z = window.setTimeout(() => setAktif((a) => (a + 1) % slaytSayisi), SLAYT_SURESI_MS);
    return () => window.clearTimeout(z);
  }, [aktif, duraklat, azHareket, slaytSayisi]);

  const git = (i: number) => setAktif((i + slaytSayisi) % slaytSayisi);

  const istatistikler = [
    { etiket: 'Açık ilan', deger: sayilar.toplam, ikon: Briefcase },
    { etiket: 'Yurt dışı ilan', deger: sayilar.yurtDisi, ikon: Globe2 },
    ...(firsatlarHazir
      ? [
          { etiket: 'Burs ve destek', deger: sayilar.burslar, ikon: GraduationCap },
          { etiket: 'Program', deger: sayilar.programlar, ikon: Layers },
          { etiket: 'Yarışma', deger: sayilar.yarismalar, ikon: Trophy },
        ]
      : []),
  ].filter((s) => s.deger > 0);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Öne çıkanlar"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-700 to-blue-500 text-white shadow-lg shadow-blue-900/15"
      onMouseEnter={() => setDuraklat(true)}
      onMouseLeave={() => setDuraklat(false)}
      onFocus={() => setDuraklat(true)}
      onBlur={() => setDuraklat(false)}
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/10" />

      {aktif === 0 && (
        /*
          Site sahibinin ana bannerından kırpılan öğrenci fotoğrafı. Yalnız
          fotoğraf: görseldeki yazılar ve sayı kutuları kullanılmıyor.
          Yalnız xl'de ve yalnız marka slaytında: fotoğraf sağda, sayı
          sütununun yerinde; canlı sayılar bu slaytta düğmelerin altına
          iniyor. Sol kenarı maskeyle mavi zemine eriyor, yazı üstte (z-10).
        */
        <picture aria-hidden className="pointer-events-none absolute bottom-0 right-0 hidden h-[92%] xl:block">
          <source type="image/avif" srcSet="/anasayfa-gorselleri/vitrin-ogrenciler-512.avif" />
          <img
            src="/anasayfa-gorselleri/vitrin-ogrenciler-512.webp"
            alt=""
            width={512}
            height={386}
            decoding="async"
            className="h-full w-auto object-contain [mask-image:linear-gradient(to_right,transparent,black_35%)]"
          />
        </picture>
      )}

      <div className="relative grid min-h-[300px] grid-cols-[minmax(0,1fr)_auto] gap-8 px-8 py-8 xl:min-h-[336px] xl:px-10">
        <div className="relative z-10 flex min-w-0 flex-col justify-center" aria-live={duraklat ? 'polite' : 'off'}>
          {aktif === 0 ? (
            <div key="marka" role="group" aria-roledescription="slide" aria-label={`1 / ${slaytSayisi}`}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Türkiye'nin Öğrenci Kariyer Platformu
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight drop-shadow-sm xl:text-4xl">
                Öğrencilikten kariyerine,
                <br />
                hep seninle.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-50">
                Staj ilanları, burslar, yurt dışı programlar ve kariyer rehberleri tek yerde. Her gün kontrol
                edilen ilanlarla doğru fırsatı kaçırma.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="/staj-ilanlari"
                  onClick={tik('/staj-ilanlari')}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-blue-800 hover:bg-blue-50 ${ODAK_HALKASI}`}
                >
                  Staj İlanlarını Gör <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
                <a
                  href="/hakkimizda"
                  onClick={tik('/hakkimizda')}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/40 px-5 text-sm font-bold text-white hover:bg-white/10 ${ODAK_HALKASI}`}
                >
                  StajımVar Nasıl Çalışır? <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
              {istatistikler.length > 0 && (
                <ul className="mt-5 hidden flex-wrap gap-2 xl:flex" aria-label="Bugün sitede">
                  {istatistikler.map(({ etiket, deger, ikon: Ikon }) => (
                    <li key={etiket} className="inline-flex items-center gap-1.5 rounded-full bg-blue-950/35 px-3 py-1.5 text-xs text-blue-50 backdrop-blur-sm">
                      <Ikon className="h-3.5 w-3.5" aria-hidden />
                      <span className="font-extrabold text-white">{sayi(deger)}</span> {etiket.toLocaleLowerCase('tr')}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            (() => {
              const s = donemler[aktif - 1];
              return (
                <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${aktif + 1} / ${slaytSayisi}`}>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden /> {s.rozet}
                    {s.yeni && <span className="ml-1 rounded-full bg-amber-300 px-1.5 text-[10px] font-bold text-amber-950">Yeni</span>}
                  </span>
                  <h2 className="mt-4 text-3xl font-extrabold leading-tight xl:text-4xl">{s.baslik}</h2>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-50">{s.metin}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a
                      href={s.dugme.href}
                      onClick={tik(s.dugme.href)}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-blue-800 hover:bg-blue-50 ${ODAK_HALKASI}`}
                    >
                      {s.dugme.etiket} <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                    {s.ikinci && (
                      <a
                        href={s.ikinci.href}
                        onClick={tik(s.ikinci.href)}
                        className={`inline-flex min-h-11 items-center rounded-xl border border-white/40 px-5 text-sm font-bold text-white hover:bg-white/10 ${ODAK_HALKASI}`}
                      >
                        {s.ikinci.etiket}
                      </a>
                    )}
                  </div>
                </div>
              );
            })()
          )}
        </div>

        {aktif !== 0 && istatistikler.length > 0 && (
          <ul className="relative z-10 hidden w-56 flex-col justify-center gap-2.5 xl:flex" aria-label="Bugün sitede">
            {istatistikler.map(({ etiket, deger, ikon: Ikon }) => (
              <li key={etiket} className="flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15">
                  <Ikon className="h-4.5 w-4.5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-extrabold leading-none">{sayi(deger)}</span>
                  <span className="mt-1 block text-xs text-blue-100">{etiket}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {slaytSayisi > 1 && (
        <div className="relative flex items-center justify-between px-8 pb-5 xl:px-10">
          <div className="flex items-center gap-2" role="tablist" aria-label="Slaytlar">
            {Array.from({ length: slaytSayisi }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === aktif}
                aria-label={`${i + 1}. slayt`}
                onClick={() => git(i)}
                className={`h-2 rounded-full transition-all ${i === aktif ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/70'} ${ODAK_HALKASI}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Önceki"
              onClick={() => git(aktif - 1)}
              className={`grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25 ${ODAK_HALKASI}`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Sonraki"
              onClick={() => git(aktif + 1)}
              className={`grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25 ${ODAK_HALKASI}`}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Bannerlar                                                           */
/* ------------------------------------------------------------------ */

type Banner = ReturnType<typeof anaSayfaBannerlari>[number];

/**
 * İkişer yan yana: görseller ~790 px, tam genişlikte (~900 px) büyütülürse
 * bulanıklaşır. Tek banner kalsa da yarım genişlikte durur.
 */
const BannerSirasi: React.FC<{ bannerlar: Banner[]; tik: Tik }> = ({ bannerlar, tik }) => {
  if (bannerlar.length === 0) return null;
  return (
    <section aria-label="Dönemin fırsatları" data-testid="anasayfa-bannerlari" className="grid grid-cols-2 gap-4">
      {bannerlar.map((b) => {
        const kok = `/anasayfa-gorselleri/${b.dosya}`;
        const boyutlar = '(min-width: 1280px) 460px, 360px';
        return (
          <a
            key={b.id}
            href={b.href}
            onClick={tik(b.href)}
            data-banner={b.id}
            className={`block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md ${ODAK_HALKASI}`}
          >
            <picture>
              <source type="image/avif" srcSet={`${kok}-400.avif 400w, ${kok}-${b.genislik}.avif ${b.genislik}w`} sizes={boyutlar} />
              <source type="image/webp" srcSet={`${kok}-400.webp 400w, ${kok}-${b.genislik}.webp ${b.genislik}w`} sizes={boyutlar} />
              <img
                src={`${kok}-${b.genislik}.webp`}
                alt={b.alt}
                width={b.genislik}
                height={b.yukseklik}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </picture>
          </a>
        );
      })}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Kategori kartları                                                   */
/* ------------------------------------------------------------------ */

const KategoriKartlari: React.FC<{ sayilar: Sayilar; firsatlarHazir: boolean; tik: Tik }> = ({
  sayilar,
  firsatlarHazir,
  tik,
}) => {
  const kartlar = [
    { etiket: 'Staj İlanları', alt: 'Türkiye ve yurt dışı', deger: sayilar.toplam, href: '/staj-ilanlari', ikon: Briefcase, renk: 'bg-blue-50 text-blue-700' },
    { etiket: 'Yurt Dışı İlanlar', alt: 'Başka ülkelerdeki stajlar', deger: sayilar.yurtDisi, href: '/staj-ilanlari?bolge=yurtdisi', ikon: Globe2, renk: 'bg-sky-50 text-sky-700' },
    ...(firsatlarHazir
      ? [
          { etiket: 'Burslar', alt: 'Burs, KYK ve destekler', deger: sayilar.burslar, href: '/firsatlar?kategori=burslar', ikon: GraduationCap, renk: 'bg-emerald-50 text-emerald-700' },
          { etiket: 'Programlar', alt: 'Değişim ve gençlik programları', deger: sayilar.programlar, href: '/firsatlar?kategori=programlar', ikon: Plane, renk: 'bg-violet-50 text-violet-700' },
          { etiket: 'Yarışmalar', alt: 'Yarışma ve hackathonlar', deger: sayilar.yarismalar, href: '/firsatlar?kategori=yarismalar', ikon: Trophy, renk: 'bg-amber-50 text-amber-700' },
        ]
      : []),
  ].filter((k) => k.deger > 0);

  return (
    <nav aria-label="Kategoriler" className="grid grid-cols-3 gap-3 xl:grid-cols-5">
      {kartlar.map(({ etiket, alt, deger, href, ikon: Ikon, renk }) => (
        <a
          key={href}
          href={href}
          onClick={tik(href)}
          className={`group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md ${ODAK_HALKASI}`}
        >
          <span className={`grid h-10 w-10 place-items-center rounded-xl ${renk}`}>
            <Ikon className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-bold text-slate-900">{etiket}</span>
            <span className="mt-0.5 block text-xs text-slate-500">{alt}</span>
          </span>
          <span className="mt-auto flex items-center justify-between text-xs font-semibold text-blue-700">
            {sayi(deger)} açık
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
          </span>
        </a>
      ))}
    </nav>
  );
};

/* ------------------------------------------------------------------ */
/* Sağ sütun: karşılama, profil doluluğu                                */
/* ------------------------------------------------------------------ */

const KarsilamaKutusu: React.FC<{
  ogrenci: StudentProfile | null;
  fotografVar: boolean;
  tik: Tik;
  onGirisYap: () => void;
  onKayitOl: () => void;
}> = ({ ogrenci, fotografVar, tik, onGirisYap, onKayitOl }) => {
  if (!ogrenci) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">StajımVar'a hoş geldin</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Ücretsiz hesap aç; bölümüne ve şehrine uyan ilanları ve yeni bursları sana önce gösterelim.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onKayitOl}
            className={`min-h-11 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
          >
            Kayıt Ol
          </button>
          <button
            type="button"
            onClick={onGirisYap}
            className={`min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50 ${ODAK_HALKASI}`}
          >
            Giriş Yap
          </button>
        </div>
      </section>
    );
  }

  const { oran } = profilDolulugu(ogrenci, { fotografVar });
  const ad = (ogrenci.fullName ?? '').trim().split(/\s+/)[0];
  const r = 26;
  const cevre = 2 * Math.PI * r;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">{ad ? `Merhaba ${ad}` : 'Merhaba'}</h2>
      <div className="mt-4 flex items-center gap-4">
        <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`Profilin yüzde ${oran} dolu`}>
          <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke="#2563eb"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={cevre}
            strokeDashoffset={cevre * (1 - oran / 100)}
            transform="rotate(-90 32 32)"
          />
          <text x="32" y="36" textAnchor="middle" className="fill-slate-900 text-[13px] font-bold">
            %{oran}
          </text>
        </svg>
        <p className="text-sm leading-relaxed text-slate-600">
          {oran >= 100
            ? 'Profilin tamam. Şirketler seni bölümünle birlikte görüyor.'
            : 'Profilin doldukça sana uyan ilanlar daha isabetli sıralanıyor.'}
        </p>
      </div>
      {oran < 100 && (
        <a
          href="/cv"
          onClick={tik('/cv')}
          className={`mt-4 flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
        >
          Profilini Tamamla
        </a>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Duyurular                                                            */
/* ------------------------------------------------------------------ */

const DUYURU_IKONU = { takvim: CalendarClock, rehber: BookOpen, 'son-tarih': Clock } as const;

const Duyurular: React.FC<{
  satirlar: Array<{ baslik: string; alt: string; href: string; tur: string; yeni: boolean }>;
  tik: Tik;
}> = ({ satirlar, tik }) => {
  if (!satirlar.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <Megaphone className="h-4.5 w-4.5 text-blue-600" aria-hidden /> Duyurular
      </h2>
      <ul className="mt-3 divide-y divide-slate-100">
        {satirlar.map((s) => {
          const Ikon = DUYURU_IKONU[s.tur as keyof typeof DUYURU_IKONU] ?? Bell;
          return (
            <li key={s.href}>
              <a
                href={s.href}
                onClick={tik(s.href)}
                className={`flex gap-3 rounded-lg py-3 hover:bg-slate-50 ${ODAK_HALKASI}`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    s.tur === 'son-tarih' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                  }`}
                >
                  <Ikon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <span className="line-clamp-2">{s.baslik}</span>
                    {s.yeni && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800">Yeni</span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{s.alt}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Öne çıkan ilanlar                                                    */
/* ------------------------------------------------------------------ */

const CALISMA_SEKLI: Record<string, string> = { Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'Ofiste' };

const IlanKarti: React.FC<{ ilan: InternshipListing; tik: Tik }> = ({ ilan, tik }) => {
  const href = `/ilan/${listingSlug(ilan)}`;
  const son = ilan.applicationDeadline ? kisaTarihMetni(ilan.applicationDeadline, { yil: false }) : null;
  return (
    <a
      href={href}
      onClick={tik(href)}
      className={`flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-md ${ODAK_HALKASI}`}
    >
      <div className="flex items-start gap-3">
        <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo} className="!h-11 !w-11" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">{ilan.title}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{ilan.companyName}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
        {ilan.city && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
            <MapPin className="h-3 w-3" aria-hidden /> {ilan.city}
          </span>
        )}
        {CALISMA_SEKLI[ilan.workType] && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{CALISMA_SEKLI[ilan.workType]}</span>
        )}
        {son && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
            <Clock className="h-3 w-3" aria-hidden /> {son}
          </span>
        )}
      </div>
    </a>
  );
};

const OneCikanIlanlar: React.FC<{
  ogrenci: StudentProfile | null;
  katalog: PublishedListingsCatalogPage;
  populer: InternshipListing[] | null;
  sonBasvuru: InternshipListing[] | null;
  tik: Tik;
}> = ({ ogrenci, katalog, populer, sonBasvuru, tik }) => {
  const seninIcin = React.useMemo(() => {
    if (!ogrenci) return null;
    const secim = seninIcinSec(katalog.listings, ogrenci, { adet: 4 });
    return secim ? (secim.kayitlar as InternshipListing[]) : null;
  }, [ogrenci, katalog.listings]);

  const sekmeler = (
    [
      { id: 'senin-icin', etiket: 'Senin İçin', ilanlar: seninIcin },
      { id: 'yeni', etiket: 'Yeni İlanlar', ilanlar: katalog.listings.slice(0, 4) },
      { id: 'populer', etiket: 'Popüler', ilanlar: populer },
      { id: 'son-basvuru', etiket: 'Son Başvurusu Yaklaşan', ilanlar: sonBasvuru?.slice(0, 4) ?? null },
    ] as Array<{ id: SekmeId; etiket: string; ilanlar: InternshipListing[] | null }>
  ).filter((s) => s.ilanlar && s.ilanlar.length >= 2);

  const [secili, setSecili] = React.useState<SekmeId | null>(null);
  const aktif = sekmeler.find((s) => s.id === secili) ?? sekmeler[0];
  if (!aktif) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="one-cikan-baslik">
      <div className="flex items-center justify-between gap-4">
        <h2 id="one-cikan-baslik" className="text-lg font-bold text-slate-900">
          Öne Çıkan İlanlar
        </h2>
        <a
          href="/staj-ilanlari"
          onClick={tik('/staj-ilanlari')}
          className={`inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}
        >
          Tüm İlanları Gör <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
      </div>
      <div className="mt-3 flex gap-1 border-b border-slate-200" role="tablist" aria-label="İlan listeleri">
        {sekmeler.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            id={`sekme-${s.id}`}
            aria-selected={s.id === aktif.id}
            aria-controls="one-cikan-panel"
            onClick={() => setSecili(s.id)}
            className={`-mb-px min-h-10 border-b-2 px-3 text-sm font-semibold transition ${
              s.id === aktif.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            } ${ODAK_HALKASI}`}
          >
            {s.etiket}
          </button>
        ))}
      </div>
      <div
        id="one-cikan-panel"
        role="tabpanel"
        aria-labelledby={`sekme-${aktif.id}`}
        className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {aktif.ilanlar!.slice(0, 4).map((ilan) => (
          <IlanKarti key={ilan.id} ilan={ilan} tik={tik} />
        ))}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Kariyer takvimi                                                     */
/* ------------------------------------------------------------------ */

function tarihParcalari(deger: string) {
  const t = new Date(`${deger.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t.getTime())) return null;
  return {
    gun: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', timeZone: 'UTC' }).format(t),
    ay: new Intl.DateTimeFormat('tr-TR', { month: 'short', timeZone: 'UTC' }).format(t),
  };
}

const TUR_RENGI: Record<string, string> = {
  Staj: 'bg-blue-50 text-blue-700',
  Burs: 'bg-emerald-50 text-emerald-700',
  Program: 'bg-violet-50 text-violet-700',
  Yarışma: 'bg-amber-50 text-amber-800',
  Etkinlik: 'bg-sky-50 text-sky-700',
};

/*
  KARİYER TAKVİMİ: son başvurusu yaklaşan ilan, burs, yarışma ve program;
  kariyer etkinliği varsa başlangıç günüyle. Satır yoksa bölüm çizilmiyor.
*/
const KariyerTakvimi: React.FC<{
  satirlar: Array<{ anahtar: string; tarih: string; baslik: string; alt: string; tur: string; href: string }>;
  tik: Tik;
}> = ({ satirlar, tik }) => {
  if (satirlar.length === 0) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CalendarClock className="h-4.5 w-4.5 text-rose-600" aria-hidden /> Kariyer Takvimi
        </h2>
        <a href="/firsatlar" onClick={tik('/firsatlar')} className={`text-xs font-bold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}>
          Tümünü Gör
        </a>
      </div>
      <ul className="mt-3 space-y-1">
        {satirlar.map((s) => {
          const p = tarihParcalari(s.tarih);
          return (
            <li key={s.anahtar}>
              <a href={s.href} onClick={tik(s.href)} className={`flex items-center gap-3 rounded-lg py-2 hover:bg-slate-50 ${ODAK_HALKASI}`}>
                {p && (
                  <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <span className="text-base font-extrabold leading-none">{p.gun}</span>
                    <span className="mt-0.5 text-[10px] font-semibold uppercase">{p.ay}</span>
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{s.baslik}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${TUR_RENGI[s.tur] ?? 'bg-slate-100 text-slate-700'}`}>
                      {s.tur}
                    </span>
                    {s.alt && <span className="truncate">{s.alt}</span>}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Kariyerini Geliştir ve bülten                                       */
/* ------------------------------------------------------------------ */

/* Sitede yayında olan dört rehber; başlıklar rehberlerin kendi konusu. */
const GELISIM_REHBERLERI = [
  { baslik: 'CV Hazırlama', aciklama: "Staj CV'si nasıl yazılır?", href: '/rehber/staj-cv-nasil-yazilir', ikon: FileText },
  { baslik: 'Mülakat Rehberi', aciklama: 'Staj mülakatına hazırlan.', href: '/rehber/staj-mulakati', ikon: Users },
  { baslik: 'Staj Başvuru Rehberi', aciklama: 'Staj nasıl bulunur, adım adım.', href: '/rehber/staj-nasil-bulunur', ikon: Send },
  { baslik: 'Maaş Beklentisi', aciklama: 'Maaş beklentisi nasıl söylenir?', href: '/rehber/maas-beklentisi-nasil-soylenir', ikon: Wallet },
] as const;

const KariyeriniGelistir: React.FC<{ tik: Tik }> = ({ tik }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="h-4.5 w-4.5 text-blue-600" aria-hidden /> Kariyerini Geliştir
        </h2>
        <p className="mt-1 text-sm text-slate-500">Staj, CV, mülakat ve kariyer planlaması için rehber içerikler.</p>
      </div>
      <a href="/rehber" onClick={tik('/rehber')} className={`shrink-0 text-xs font-bold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}>
        Tüm Rehberleri Gör
      </a>
    </div>
    <ul className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {GELISIM_REHBERLERI.map(({ baslik, aciklama, href, ikon: Ikon }) => (
        <li key={href}>
          <a
            href={href}
            onClick={tik(href)}
            className={`flex h-full items-start gap-3 rounded-xl border border-slate-200 p-3 hover:border-blue-200 hover:bg-blue-50/40 ${ODAK_HALKASI}`}
          >
            <Ikon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-900">{baslik}</span>
              <span className="mt-0.5 block text-xs leading-snug text-slate-500">{aciklama}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  </section>
);

const BultenKutusu: React.FC<{ girisli: boolean; onKayitOl: () => void }> = ({ girisli, onKayitOl }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
      <Bell className="h-4.5 w-4.5 text-blue-600" aria-hidden /> Fırsatları kaçırma
    </h2>
    {girisli ? (
      <div className="mt-3">
        <EslesmeEpostasiAnahtari />
      </div>
    ) : (
      <>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Bölümüne uyan yeni ilanlar ve burslar e-postana gelsin. Hesap açarken izin kutusunu işaretlemen yeterli.
        </p>
        <button
          type="button"
          onClick={onKayitOl}
          className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
        >
          Ücretsiz Kayıt Ol
        </button>
      </>
    )}
  </section>
);
