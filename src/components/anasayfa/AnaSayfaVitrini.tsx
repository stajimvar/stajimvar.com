import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  CalendarClock,
  Clock,
  Globe2,
  GraduationCap,
  Layers,
  MapPin,
  Megaphone,
  Plane,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { InternshipListing, StudentProfile } from '../../types';
import type { PublishedListingsCatalogPage } from '../../lib/queries';
import { fetchPopulerIlanlar, fetchSonBasvuruIlanlari } from '../../lib/queries/anasayfa';
import { fetchOpportunities, fetchSavedListingIds, toggleSavedListing, type Opportunity } from '../../lib/opportunities';
import { firsatKategorisi } from '../../lib/firsat-kategori.mjs';
import { kariyerTakvimi } from '../../lib/kariyer-takvimi.mjs';
import { istanbulBugun } from '../../lib/istanbul-bugun.mjs';
import { anaSayfaDuyurulari } from '../../lib/anasayfa-takvimi.mjs';
import { anaSayfaBannerlari } from '../../lib/anasayfa-bannerlari.mjs';
import { profilDolulugu } from '../../lib/cv-hazirlik.mjs';
import { seninIcinSec } from '../../lib/senin-icin.mjs';
import { kisaTarihMetni, tarihMetni } from '../../lib/tarih.mjs';
import { listingSlug } from '../../lib/slug';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { ANA_SAYFA_H1 } from '../../lib/seo/staj-ilanlari-basligi.mjs';
import { ListingLogo } from '../ListingLogo';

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

/* Öne Çıkan İlanlar her sekmede 6 kart: iki sütun, üç satır (18 Aralık 2026,
   site sahibinin isteği — alt satırdaki boşluk dolsun). */
const ONE_CIKAN_ADEDI = 6;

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
    fetchPopulerIlanlar(ONE_CIKAN_ADEDI).then((v) => !iptal && setPopuler(v));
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
    <div className="w-full" data-testid="anasayfa-vitrini">
      {/*
        H1 ön render'la AYNI ("Staj İlanları", ekran okuyucuda): arama
        motorunun gördüğü başlık ile tarayıcıdaki başlık ayrışmasın.
      */}
      <h1 className="sr-only">{ANA_SAYFA_H1}</h1>
      {/*
        YERLEŞİM (18 Aralık 2026, site sahibinin istediği görünüm): "ana
        sayfada birçok şeyi görmeli insan, hep aşağı in olmaz." Sol sütunda
        kompakt vitrin, kategoriler, üç banner, altta Öne Çıkan İlanlar ile
        Kariyerini Geliştir yan yana; sağ sütunda karşılama, Duyurular ve
        Kariyer Takvimi alt alta.

        GENİŞLİK (18 Aralık 2026, site sahibinin isteği): içerik kendi
        max-w-7xl sınırını taşımıyor; ana alanla (SAYFA_GENISLIGI + aynı yatay
        boşluk) birlikte üst çubuktaki logo ve profil alanıyla aynı hizada.
        Sağ sütun sabit piksel değil orantılı (3:1, en az 300 px): genişlik
        artınca orta içerik ile sağ sütunun oranı korunuyor.
      */}
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(300px,1fr)] gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <MarkaVitrini sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          <KategoriKartlari sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          <BannerSirasi bannerlar={bannerlar} tik={tik} />
          {/* Alt satır sütunun kalanını doldurur: iki kart sağ sütunla aynı çizgide biter. */}
          <div className="grid flex-1 grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-3">
            <OneCikanIlanlar
              ogrenci={ogrenci}
              katalog={katalog}
              populer={populer}
              sonBasvuru={sonBasvuru}
              tik={tik}
              onGirisYap={onGirisYap}
            />
            <KariyeriniGelistir tik={tik} />
          </div>
        </div>
        <aside className="flex flex-col gap-3" aria-label="Sana özel">
          <KarsilamaKutusu
            ogrenci={ogrenci}
            fotografVar={fotografVar}
            tik={tik}
            onGirisYap={onGirisYap}
            onKayitOl={onKayitOl}
          />
          <Duyurular satirlar={duyurular} tik={tik} />
          {/* Takvim sütunun kalanını doldurur. */}
          <div className="flex flex-1 flex-col [&>section]:flex-1">
            <KariyerTakvimi satirlar={takvim} tik={tik} />
          </div>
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

/*
  MARKA VİTRİNİ (18 Aralık 2026, site sahibinin istediği görünüm): tek ve
  kompakt alan — solda yazı ve iki düğme, ortada öğrenci fotoğrafı, sağda
  beş canlı sayı. Önceki kayan vitrin ilk ekranın tamamını kaplıyordu ve
  dönem slaytında fotoğraf görünmüyordu; dönemin mesajı artık bannerlarda
  ve Duyurular'da. Fotoğraf site sahibinin ana bannerından kırpıldı; o
  görseldeki sayılar kullanılmıyor, sayılar canlı veriden.
*/
const MarkaVitrini: React.FC<{ sayilar: Sayilar; firsatlarHazir: boolean; tik: Tik }> = ({
  sayilar,
  firsatlarHazir,
  tik,
}) => {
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
      aria-label="StajımVar"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-700 to-blue-500 text-white shadow-lg shadow-blue-900/15"
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 right-56 h-48 w-48 rounded-full bg-white/10" />
      <div className="relative grid min-h-[220px] grid-cols-[minmax(0,1fr)_176px] gap-3 px-6 py-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,210px)_176px]">
        <div className="relative z-10 flex min-w-0 flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Türkiye'nin Öğrenci Kariyer Platformu
          </span>
          <h2 className="mt-3 text-[26px] font-extrabold leading-tight drop-shadow-sm 2xl:text-[30px]">
            Öğrencilikten kariyerine,
            <br />
            hep seninle.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-blue-50">
            Staj ilanları, burslar, yurt dışı programlar ve kariyer rehberleri tek yerde. Her gün kontrol edilen
            ilanlarla doğru fırsatı kaçırma.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href="/staj-ilanlari"
              onClick={tik('/staj-ilanlari')}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[13px] font-bold text-blue-800 hover:bg-blue-50 ${ODAK_HALKASI}`}
            >
              Staj İlanlarını Gör <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href="/hakkimizda"
              onClick={tik('/hakkimizda')}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/40 px-3.5 text-[13px] font-bold text-white hover:bg-white/10 ${ODAK_HALKASI}`}
            >
              StajımVar Nasıl Çalışır? <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>

        <picture aria-hidden className="pointer-events-none relative -mb-5 hidden self-end justify-center xl:flex">
          <source type="image/avif" srcSet="/anasayfa-gorselleri/vitrin-ogrenciler-512.avif" />
          <img
            src="/anasayfa-gorselleri/vitrin-ogrenciler-512.webp"
            alt=""
            width={512}
            height={386}
            decoding="async"
            className="h-auto max-h-[220px] w-auto max-w-none object-contain"
          />
        </picture>

        {istatistikler.length > 0 && (
          <ul className="relative z-10 flex flex-col justify-center gap-1" aria-label="Bugün sitede">
            {istatistikler.map(({ etiket, deger, ikon: Ikon }) => (
              <li key={etiket} className="flex items-center gap-2.5 rounded-lg bg-white/[0.12] px-2.5 py-1 backdrop-blur-sm">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/15">
                  <Ikon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-extrabold leading-none">{sayi(deger)}</span>
                  <span className="block text-[11px] leading-tight text-blue-100">{etiket}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Bannerlar                                                           */
/* ------------------------------------------------------------------ */

type Banner = ReturnType<typeof anaSayfaBannerlari>[number];

/**
 * Üçer yan yana (18 Aralık 2026, site sahibinin istediği görünüm): ilk
 * ekranda vitrin, kategoriler ve bannerlar birlikte görünsün.
 */
const BannerSirasi: React.FC<{ bannerlar: Banner[]; tik: Tik }> = ({ bannerlar, tik }) => {
  if (bannerlar.length === 0) return null;
  return (
    <section aria-label="Dönemin fırsatları" data-testid="anasayfa-bannerlari" className="grid grid-cols-3 gap-3">
      {bannerlar.map((b) => {
        const kok = `/anasayfa-gorselleri/${b.dosya}`;
        const boyutlar = '(min-width: 1280px) 300px, 240px';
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
    { etiket: 'Staj İlanları', birim: 'ilan', deger: sayilar.toplam, href: '/staj-ilanlari', ikon: Briefcase, renk: 'bg-blue-50 text-blue-700' },
    { etiket: 'Yurt Dışı', birim: 'ilan', deger: sayilar.yurtDisi, href: '/staj-ilanlari?bolge=yurtdisi', ikon: Globe2, renk: 'bg-sky-50 text-sky-700' },
    ...(firsatlarHazir
      ? [
          { etiket: 'Burslar', birim: 'burs/destek', deger: sayilar.burslar, href: '/firsatlar?kategori=burslar', ikon: GraduationCap, renk: 'bg-emerald-50 text-emerald-700' },
          { etiket: 'Programlar', birim: 'program', deger: sayilar.programlar, href: '/firsatlar?kategori=programlar', ikon: Plane, renk: 'bg-violet-50 text-violet-700' },
          { etiket: 'Yarışmalar', birim: 'yarışma', deger: sayilar.yarismalar, href: '/firsatlar?kategori=yarismalar', ikon: Trophy, renk: 'bg-amber-50 text-amber-700' },
        ]
      : []),
  ].filter((k) => k.deger > 0);

  /* İnce kartlar (18 Aralık 2026): ilk ekranda bannerlara yer kalsın. */
  return (
    <nav aria-label="Kategoriler" className="grid grid-cols-3 gap-3 xl:grid-cols-5">
      {kartlar.map(({ etiket, birim, deger, href, ikon: Ikon, renk }) => (
        <a
          key={href}
          href={href}
          onClick={tik(href)}
          className={`group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 shadow-sm transition hover:border-blue-200 hover:shadow-md ${ODAK_HALKASI}`}
        >
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${renk}`}>
            <Ikon className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold leading-snug text-slate-900">{etiket}</span>
            <span className="flex items-center gap-1 text-[11px] text-slate-500 2xl:text-xs">
              <span className="truncate">
                {sayi(deger)} {birim}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-blue-600 transition group-hover:translate-x-0.5" aria-hidden />
            </span>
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

  /* Yüzde gerçek profil doluluğundan; onay işareti yalnız %100'de. Çizim
     süs (alt boş), yazı ve sayı HTML. */
  const { oran } = profilDolulugu(ogrenci, { fotografVar });
  const tamam = oran >= 100;
  const r = 22;
  const cevre = 2 * Math.PI * r;
  const kok = '/anasayfa-gorselleri/profil-tamam';

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="relative z-10 pr-24">
        <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
          Profilini Tamamla
          {tamam && <CheckCircle2 className="h-4.5 w-4.5 text-green-600" aria-label="tamamlandı" />}
        </h2>
        <p className="mt-1 text-xs leading-snug text-slate-500">
          Şirketler seni %100 tamamlanmış profilde daha kolay keşfeder.
        </p>
      </div>
      <div className="relative z-10 mt-3 flex items-center gap-3">
        <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`Profilin yüzde ${oran} dolu`} className="shrink-0">
          <circle cx="28" cy="28" r={r} fill="#eff6ff" stroke="#dbeafe" strokeWidth="6" />
          <circle
            cx="28"
            cy="28"
            r={r}
            fill="none"
            stroke="#2563eb"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={cevre}
            strokeDashoffset={cevre * (1 - oran / 100)}
            transform="rotate(-90 28 28)"
          />
          <text x="28" y="32" textAnchor="middle" className="fill-slate-900 text-[12px] font-bold">
            %{oran}
          </text>
        </svg>
        <a
          href="/cv"
          onClick={tik('/cv')}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
        >
          {tamam ? 'Profilini Gör' : 'Profilini Tamamla'} <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
      </div>
      <picture aria-hidden className="pointer-events-none absolute bottom-2 right-2">
        <source type="image/avif" srcSet={`${kok}-160.avif 1x, ${kok}-320.avif 2x`} />
        <source type="image/webp" srcSet={`${kok}-160.webp 1x, ${kok}-320.webp 2x`} />
        <img src={`${kok}-160.webp`} alt="" width={104} height={98} loading="lazy" decoding="async" className="h-auto w-[104px]" />
      </picture>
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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

/*
  İlan kartı: sağ üstte kaydet. Düğme bağlantının İÇİNDE değil yanında
  (iç içe etkileşimli öğe olmasın); sitenin saved_listings kaydını kullanır.
*/
const IlanKarti: React.FC<{ ilan: InternshipListing; tik: Tik; kayitli: boolean; onKaydet: () => void }> = ({
  ilan,
  tik,
  kayitli,
  onKaydet,
}) => {
  const href = `/ilan/${listingSlug(ilan)}`;
  const son = ilan.applicationDeadline ? kisaTarihMetni(ilan.applicationDeadline, { yil: false }) : null;
  return (
    <div className="relative h-full">
      <a
        href={href}
        onClick={tik(href)}
        className={`flex h-full flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 pr-10 transition hover:border-blue-200 hover:shadow-md ${ODAK_HALKASI}`}
      >
        <div className="flex items-start gap-3">
          <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo} className="!h-11 !w-11" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">{ilan.title}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{ilan.companyName}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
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
      <button
        type="button"
        onClick={onKaydet}
        aria-pressed={kayitli}
        aria-label={kayitli ? `${ilan.title}: kaydedildi, kayıttan çıkar` : `${ilan.title}: ilanı kaydet`}
        className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-blue-700 ${ODAK_HALKASI}`}
      >
        <Bookmark className={`h-4.5 w-4.5 ${kayitli ? 'fill-blue-600 text-blue-600' : ''}`} aria-hidden />
      </button>
    </div>
  );
};

const OneCikanIlanlar: React.FC<{
  ogrenci: StudentProfile | null;
  katalog: PublishedListingsCatalogPage;
  populer: InternshipListing[] | null;
  sonBasvuru: InternshipListing[] | null;
  tik: Tik;
  onGirisYap: () => void;
}> = ({ ogrenci, katalog, populer, sonBasvuru, tik, onGirisYap }) => {
  /* Kaydedilen ilanlar (saved_listings, yalnız kendi satırları). Misafir kaydet'e basınca giriş açılır. */
  const kullaniciId = ogrenci?.id ?? null;
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(() => new Set());
  React.useEffect(() => {
    if (!kullaniciId) {
      setKayitlilar(new Set());
      return;
    }
    let iptal = false;
    fetchSavedListingIds(kullaniciId)
      .then((idler) => !iptal && setKayitlilar(new Set(idler.map(String))))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kullaniciId]);
  const kaydet = (ilanId: string) => {
    if (!kullaniciId) {
      onGirisYap();
      return;
    }
    const kayitli = kayitlilar.has(ilanId);
    const degistir = (ekle: boolean) =>
      setKayitlilar((onceki) => {
        const yeni = new Set(onceki);
        if (ekle) yeni.add(ilanId);
        else yeni.delete(ilanId);
        return yeni;
      });
    degistir(!kayitli);
    /* Kayıt düşerse görünüm geri alınır. */
    toggleSavedListing(kullaniciId, ilanId, kayitli).catch(() => degistir(kayitli));
  };
  const seninIcin = React.useMemo(() => {
    if (!ogrenci) return null;
    const secim = seninIcinSec(katalog.listings, ogrenci, { adet: ONE_CIKAN_ADEDI });
    return secim ? (secim.kayitlar as InternshipListing[]) : null;
  }, [ogrenci, katalog.listings]);

  const sekmeler = (
    [
      { id: 'senin-icin', etiket: 'Senin İçin', ilanlar: seninIcin },
      { id: 'yeni', etiket: 'Yeni İlanlar', ilanlar: katalog.listings.slice(0, ONE_CIKAN_ADEDI) },
      { id: 'populer', etiket: 'Popüler', ilanlar: populer },
      { id: 'son-basvuru', etiket: 'Son Başvurusu Yaklaşan', ilanlar: sonBasvuru?.slice(0, ONE_CIKAN_ADEDI) ?? null },
    ] as Array<{ id: SekmeId; etiket: string; ilanlar: InternshipListing[] | null }>
  ).filter((s) => s.ilanlar && s.ilanlar.length >= 2);

  const [secili, setSecili] = React.useState<SekmeId | null>(null);
  const aktif = sekmeler.find((s) => s.id === secili) ?? sekmeler[0];
  if (!aktif) return null;

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="one-cikan-baslik">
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
        className="mt-3 grid content-start grid-cols-2 gap-2.5"
      >
        {aktif.ilanlar!.slice(0, ONE_CIKAN_ADEDI).map((ilan) => (
          <IlanKarti
            key={ilan.id}
            ilan={ilan}
            tik={tik}
            kayitli={kayitlilar.has(String(ilan.id))}
            onKaydet={() => kaydet(String(ilan.id))}
          />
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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

/*
  Sitede yayında olan altı rehber; başlıklar rehberlerin kendi konusu.
  Çizimler site sahibinin 18 Aralık 2026'da gönderdiği şeffaf görseller
  (public/anasayfa-gorselleri/kaynak.json); süs, alt metni boş.
*/
const GELISIM_REHBERLERI = [
  { baslik: 'CV Hazırlama', aciklama: "Staj CV'si nasıl yazılır?", href: '/rehber/staj-cv-nasil-yazilir', gorsel: 'rehber-cv' },
  { baslik: 'Mülakat Rehberi', aciklama: 'Staj mülakatına hazırlan.', href: '/rehber/staj-mulakati', gorsel: 'rehber-mulakat' },
  { baslik: 'Staj Başvuru Rehberi', aciklama: 'Staj nasıl bulunur, adım adım.', href: '/rehber/staj-nasil-bulunur', gorsel: 'rehber-basvuru' },
  { baslik: 'Maaş Beklentisi', aciklama: 'Maaş beklentisi nasıl söylenir?', href: '/rehber/maas-beklentisi-nasil-soylenir', gorsel: 'rehber-maas' },
  { baslik: 'Staj Defteri', aciklama: 'Staj defteri nasıl doldurulur?', href: '/rehber/staj-defteri-nasil-doldurulur', gorsel: 'rehber-staj-defteri' },
  { baslik: 'Staj Sigortası', aciklama: 'Staj sigortasını kim yapar?', href: '/rehber/staj-sigortasi-kim-yapar', gorsel: 'rehber-sigorta' },
] as const;

const KariyeriniGelistir: React.FC<{ tik: Tik }> = ({ tik }) => (
  <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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
    <ul className="mt-3 grid flex-1 auto-rows-fr grid-cols-2 gap-2.5">
      {GELISIM_REHBERLERI.map(({ baslik, aciklama, href, gorsel }) => {
        const kok = `/anasayfa-gorselleri/${gorsel}`;
        return (
          <li key={href}>
            <a
              href={href}
              onClick={tik(href)}
              className={`relative flex h-full min-h-[104px] overflow-hidden rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-3.5 transition hover:border-blue-300 hover:shadow-md ${ODAK_HALKASI}`}
            >
              <span className="relative z-10 flex min-w-0 flex-col pr-16">
                <span className="block text-sm font-bold text-slate-900">{baslik}</span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">{aciklama}</span>
              </span>
              <picture aria-hidden className="pointer-events-none absolute bottom-1.5 right-1.5">
                <source type="image/avif" srcSet={`${kok}-128.avif 1x, ${kok}-256.avif 2x`} />
                <img
                  src={`${kok}-128.webp`}
                  srcSet={`${kok}-256.webp 2x`}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                  decoding="async"
                  className="h-[72px] w-[72px] object-contain"
                />
              </picture>
            </a>
          </li>
        );
      })}
    </ul>
  </section>
);
