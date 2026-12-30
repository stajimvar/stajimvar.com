import { CIHAZ_SAHIBI } from '../../lib/cihaz-kayitlari.mjs';
import { UYE_GIRISI_ACIK, YENI_UYELIK_ACIK } from '../../lib/acik-site.mjs';
import React from 'react';
import { AnaSayfaPanosu } from './AnaSayfaPanosu';
import { useIlkPaylasimTesviki } from './useIlkPaylasimTesviki';
import { PaylasimEkrani } from '../sosyal/FotografPaylasGirisi';
import { kendiSosyalProfiliGetir } from '../../lib/queries/sosyal';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe2,
  GraduationCap,
  Laptop,
  LayoutGrid,
  MapPin,
  Megaphone,
  Plane,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import type { ApplicationRecord, InternshipListing, StudentProfile } from '../../types';
import type { PublishedListingsCatalogPage } from '../../lib/queries';
import { fetchOnayliSirketler, fetchPopulerIlanlar, fetchSeninIcinIlanlari, fetchSonBasvuruIlanlari } from '../../lib/queries/anasayfa';
import { ilanBellegi } from '../../lib/ilan-ayrinti';
import { fetchOpportunities, fetchSavedListingIds, toggleSavedListing, type Opportunity } from '../../lib/opportunities';
import { firsatKategorisi } from '../../lib/firsat-kategori.mjs';
import { kariyerTakvimi, siganSatirSayisi, sonGunUyarisi } from '../../lib/kariyer-takvimi.mjs';
import { istanbulBugun } from '../../lib/istanbul-bugun.mjs';
import { anaSayfaDuyurulari } from '../../lib/anasayfa-takvimi.mjs';
import { anaSayfaBannerlari } from '../../lib/anasayfa-bannerlari.mjs';
import { profilDolulugu } from '../../lib/cv-hazirlik.mjs';
import { seninIcinSec } from '../../lib/senin-icin.mjs';
import { seninIcinSatirlari, sonSiteIciBasvuru } from '../../lib/senin-icin-kutusu.mjs';
import { tarihMetni } from '../../lib/tarih.mjs';
import { basvurulduMu, gosterilecekBasvuru, gosterilecekUyum, ilanEtiketleri, sonBasvuruDurumu } from '../../lib/ilan-kart-etiketleri.mjs';
import { ilanIli } from '../../lib/ilan-ili.mjs';
import { konumEtiketi } from '../../lib/sehir';
import { calculateInternshipMatch } from '../../utils/matchingEngine';
import { listingSlug } from '../../lib/slug';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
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
  /*
    null = fotoğraf yolu henüz okunmadı. O sürede doluluk bilinmiyor;
    `false` saymak %100 profile kartı bir an gösterip kaldırıyordu.
  */
  fotografVar: boolean | null;
  katalog: PublishedListingsCatalogPage;
  /** App'in başvuru listesi; ilan detayındaki "Başvurdun" ile aynı kaynak. */
  basvurular: ApplicationRecord[];
  /** "Senin için" kutusu: null = misafir / işveren (Duyurular), 'bekliyor' = oturum henüz okunmadı. */
  seninIcin: SeninIcinGirdisi;
  /** Öğrenci oturumunun kimliği; misafir, şirket ve yöneticide `null` (ilk paylaşım afişi). */
  ogrenciOturumu: string | null;
  /** Başvurularım ekranının kendi adresi yok; App sekmeyi açıyor. */
  onBasvurulariAc: () => void;
  /** İlan listesinin "Kaydettiklerim" görünümü; onun da kendi adresi yok. */
  onKaydedilenleriAc: () => void;
  onNavigate: (to: string) => void;
  onGirisYap: () => void;
  onKayitOl: () => void;
  /*
    Arama kutusu (telefon): terimi App'in ilan araması durumuna yazıp
    /staj-ilanlari'na gider. Yalnız adres vermek yetmiyor — App terimi
    `?q=`'dan yalnız ilk yüklemede okuyor; uygulama içi geçişte liste
    süzülmeden açılırdı.
  */
  onAra: (terim: string) => void;
}

type SeninIcinGirdisi = 'bekliyor' | { kullaniciId: string; basvurularHazir: boolean } | null;

type SekmeId = 'senin-icin' | 'yeni' | 'populer' | 'son-basvuru';

const SLAYT_SURESI_MS = 7000;

/* Öne Çıkan İlanlar her sekmede 6 kart: iki sütun, üç satır (18 Aralık 2026,
   site sahibinin isteği — alt satırdaki boşluk dolsun). */
const ONE_CIKAN_ADEDI = 6;

/*
  Kariyer Takvimi'nin havuzu ve garanti satırı. Telefonda (lg altı) hep ilk
  6; geniş ekranda kutuya sığan kadarı. Orada da en az 6: kutunun en az
  yüksekliği (35rem) iki satır başlıklı altı satırı alıyor.
*/
const TAKVIM_HAVUZU = 16;
const TAKVIM_TEMEL_SATIR = 6;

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
  let etkinlikler = 0;
  for (const f of firsatlar) {
    const k = firsatKategorisi(f.opportunityType);
    if (k === 'burslar') burslar += 1;
    if (k === 'programlar') programlar += 1;
    if (k === 'yarismalar') yarismalar += 1;
    if (k === 'kariyer-etkinlikleri') etkinlikler += 1;
  }
  return { burslar, programlar, yarismalar, etkinlikler };
}

/* ------------------------------------------------------------------ */
/* Ana bileşen                                                         */
/* ------------------------------------------------------------------ */

export const AnaSayfaVitrini: React.FC<AnaSayfaVitriniProps> = ({
  ogrenci,
  fotografVar,
  katalog,
  basvurular,
  seninIcin,
  ogrenciOturumu,
  onBasvurulariAc,
  onKaydedilenleriAc,
  onNavigate,
  onGirisYap,
  onKayitOl,
  onAra,
}) => {
  const tik = useBaglanti(onNavigate);
  const [tesvikVar, paylasti] = useIlkPaylasimTesviki(ogrenciOturumu);
  const [paylasimAcik, setPaylasimAcik] = React.useState(false);
  const aciliyor = React.useRef(false);
  /*
    Ön koşul öteki paylaşım girişleriyle aynı: profil yayında ve alan seçili.
    Eksikse ekran açılmıyor, profile gidiliyor; yoksa kişi fotoğrafını
    hazırladıktan sonra sunucudan ret alırdı.
  */
  const yaptiginiPaylas = async () => {
    if (!ogrenciOturumu || aciliyor.current) return;
    aciliyor.current = true;
    const benim = await kendiSosyalProfiliGetir(ogrenciOturumu).catch(() => null);
    aciliyor.current = false;
    if (benim?.yayindaMi && benim.sektorId) setPaylasimAcik(true);
    else onNavigate('/cv');
  };
  const [firsatlar, setFirsatlar] = React.useState<Opportunity[] | null>(null);
  const [populer, setPopuler] = React.useState<InternshipListing[] | null>(null);
  const [sonBasvuru, setSonBasvuru] = React.useState<InternshipListing[] | null>(null);

  React.useEffect(() => {
    let iptal = false;
    fetchOpportunities()
      .then((v) => !iptal && setFirsatlar(v))
      .catch(() => !iptal && setFirsatlar([]));
    fetchPopulerIlanlar(ONE_CIKAN_ADEDI).then((v) => !iptal && setPopuler(v));
    fetchSonBasvuruIlanlari(TAKVIM_HAVUZU).then((v) => !iptal && setSonBasvuru(v));
    return () => {
      iptal = true;
    };
  }, []);

  const simdi = React.useMemo(() => new Date(), []);
  /* Bu iki listenin ilanları katalog sayfasında olmayabiliyor; ilan sayfası onlarda da beklemeden açılsın. */
  React.useEffect(() => {
    ilanBellegi.onBilgiYaz([...(populer ?? []), ...(sonBasvuru ?? [])]);
  }, [populer, sonBasvuru]);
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
        enFazla: TAKVIM_HAVUZU,
      }),
    [sonBasvuru, firsatlar, simdi],
  );

  /* Yalnız her ekranda görünen satırlarla eşleniyor: sığmayıp gizlenen kayıt iki kutudan da düşmesin. */
  const duyurular = React.useMemo(
    () =>
      anaSayfaDuyurulari({
        simdi,
        sonTarih: enYakinSonTarih,
        takvim: takvim.filter((s) => s.oncelik < TAKVIM_TEMEL_SATIR),
        enFazla: 3,
      }),
    [simdi, enYakinSonTarih, takvim],
  );

  /*
    KAYDEDİLENLER TEK OKUMA: kartlardaki yer imi ve "Senin için" kutusu
    aynı listeyi kullanıyor. Misafirde istek yok.
  */
  const kayitSahibi = ogrenci?.id ?? (seninIcin && seninIcin !== 'bekliyor' ? seninIcin.kullaniciId : null) ?? CIHAZ_SAHIBI;
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(() => new Set());
  const [kayitDurumu, setKayitDurumu] = React.useState<{ sahibi: string; durum: 'hazir' | 'hata' } | null>(null);
  React.useEffect(() => {
    setKayitlilar(new Set());
    if (!kayitSahibi) return;
    let iptal = false;
    fetchSavedListingIds(kayitSahibi)
      .then((idler) => {
        if (iptal) return;
        setKayitlilar(new Set(idler.map(String)));
        setKayitDurumu({ sahibi: kayitSahibi, durum: 'hazir' });
      })
      .catch(() => !iptal && setKayitDurumu({ sahibi: kayitSahibi, durum: 'hata' }));
    return () => {
      iptal = true;
    };
  }, [kayitSahibi]);
  const kisisel = useSeninIcin({
    girdi: seninIcin,
    kayitlilar,
    kayitDurumu: kayitDurumu && kayitDurumu.sahibi === kayitSahibi ? kayitDurumu.durum : 'bekliyor',
    basvurular,
    simdi,
  });

  return (
    <div className="w-full" data-testid="anasayfa-vitrini">
      {/*
        H1 ön render'la AYNI ("Staj İlanları", ekran okuyucuda): arama
        motorunun gördüğü başlık ile tarayıcıdaki başlık ayrışmasın.
      */}
      <h1 className="sr-only">{ANA_SAYFA_H1}</h1>
      {paylasimAcik && (
        <PaylasimEkrani
          okulIsi
          onKapat={() => setPaylasimAcik(false)}
          onTamamlandi={() => {
            paylasti();
            /* Ana sayfada paylaşımlar yok; yaptığını gördüğü yere gidiyor. */
            onNavigate('/cv');
          }}
        />
      )}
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
      {/*
        TELEFONDA DA AYNI VİTRİN (21 Aralık 2026, kullanıcı isteği): geniş
        ekranda iki sütun; dar ekranda tek sütun ve sütun sarmalayıcıları
        `contents` olup öğeler `order` ile diziliyor: pano (1), arama (2),
        kategori ızgarası (3), öne çıkan ilanlar (4), karşılama / profil
        kartı (5), dönem banner'ları (6), kariyerini geliştir (7),
        duyurular (8), kariyer takvimi (9). 21 Aralık 2026 revizyonu
        (kullanıcı isteği): ilanlar kategorilerin hemen altında başlasın,
        profil kartı ilk ekranı ilanlardan önce kapatmasın. Arama ve üç sütunlu ızgara
        yalnız lg altında (kullanıcının telefon görseli); geniş ekranda
        sayılı kategori kartları ve üst çubuktaki arama duruyor — ikisi
        aynı anda görünmüyor.

        `sm` ALTINDA (28 Aralık 2026, kullanıcı onaylı görsel) iki kutu daha
        dağılıyor: "Takip ettiklerin" kategorilerin altına (3), üç dönem
        banner'ı ilanların (6), rehberin (8) ve takvimin (10) altına.
        Tek kopya, yalnız `order`: ikinci bir <img> aynı görseli iki kez
        indirtebilirdi. Eşit sıradakiler DOM sırasıyla diziliyor.
      */}
      <div className="grid grid-cols-1 gap-3 pt-3 lg:grid-cols-[minmax(0,3fr)_minmax(300px,1fr)] lg:gap-4 lg:pt-0">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-3">
          {/* 19 Aralık 2026 (kullanıcı isteği): vitrin yerine koyu/açık dönüşümlü banner panosu. */}
          <div className="order-1 min-w-0 lg:order-none">
            <AnaSayfaPanosu tik={tik} onYaptiginiPaylas={tesvikVar ? yaptiginiPaylas : undefined} beklet={paylasimAcik} />
          </div>
          <div className="order-2 min-w-0 lg:hidden">
            <AramaKutusu onAra={onAra} tik={tik} />
          </div>
          <div className="order-3 -mt-1 min-w-0 lg:hidden">
            <KategoriIzgarasi sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          </div>
          <div className="hidden min-w-0 lg:block">
            <KategoriKartlari sayilar={{ ...ks, ...fs }} firsatlarHazir={firsatlar !== null} tik={tik} />
          </div>
          <div className="order-6 min-w-0 max-sm:contents lg:order-none">
            <BannerSirasi bannerlar={bannerlar} tik={tik} />
          </div>
          {/* Alt satır sütunun kalanını doldurur: iki kart sağ sütunla aynı çizgide biter. */}
          {/*
            Telefonda (md altı) satır `contents`: öne çıkan ilanlar (4) → dönem
            banner'ları (6) → kariyerini geliştir (7) — 21 Aralık 2026,
            kullanıcı işaretli ekranla banner'ları kartların önüne aldı.
          */}
          <div className="contents md:order-4 md:-mt-1 md:grid md:min-w-0 md:flex-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-3 lg:order-none">
            <div className="order-4 -mt-1 flex min-w-0 flex-col md:order-none md:mt-0 [&>section]:flex-1">
              <OneCikanIlanlar
                ogrenci={ogrenci}
                katalog={katalog}
                populer={populer}
                sonBasvuru={sonBasvuru}
                basvurular={basvurular}
                kayitlilar={kayitlilar}
                setKayitlilar={setKayitlilar}
                tik={tik}
                onGirisYap={onGirisYap}
              />
            </div>
            <div className="order-7 flex min-w-0 flex-col md:order-none [&>section]:flex-1">
              <KariyeriniGelistir tik={tik} />
            </div>
          </div>
        </div>
        <aside className="contents lg:flex lg:flex-col lg:gap-3" aria-label="Sana özel">
          {/*
            Sarmalayıcı kutunun içinde: kart çizilmediğinde boş bir
            `order-5` kalsaydı aside'ın lg:gap-3 aralığı yine sayılırdı.
          */}
          <KarsilamaKutusu
            ogrenci={ogrenci}
            fotografVar={fotografVar}
            tik={tik}
            onGirisYap={onGirisYap}
            onKayitOl={onKayitOl}
          />
          <div className="order-8 min-w-0 max-sm:contents lg:order-none">
            <Duyurular satirlar={duyurular} tik={tik} kisisel={kisisel} onBasvurulariAc={onBasvurulariAc} onKaydedilenleriAc={onKaydedilenleriAc} />
          </div>
          {/*
            Takvim sütunun kalanını doldurur ama UZATMAZ: geniş ekranda kart
            bu kutuya `absolute` oturuyor, yüksekliği sol sütun belirliyor.
          */}
          <div className={`order-9 flex min-w-0 flex-1 flex-col lg:order-none [&>section]:flex-1 ${takvim.length ? 'lg:relative lg:min-h-[35rem]' : ''}`}>
            <KariyerTakvimi satirlar={takvim} bugun={istanbulBugun(simdi)} tik={tik} />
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
  etkinlikler: number;
}

/* ------------------------------------------------------------------ */
/* Bannerlar                                                           */
/* ------------------------------------------------------------------ */

type Banner = ReturnType<typeof anaSayfaBannerlari>[number];

/**
 * Üçer yan yana (18 Aralık 2026, site sahibinin istediği görünüm): ilk
 * ekranda vitrin, kategoriler ve bannerlar birlikte görünsün. Telefonda
 * bölümlerin arasına dağılıyorlar (yerleşim notu ana ızgarada).
 */
const BANNER_TELEFON_SIRASI = ['max-sm:order-6', 'max-sm:order-8', 'max-sm:order-10'];

const BannerSirasi: React.FC<{ bannerlar: Banner[]; tik: Tik }> = ({ bannerlar, tik }) => {
  if (bannerlar.length === 0) return null;
  return (
    <section aria-label="Dönemin fırsatları" data-testid="anasayfa-bannerlari" className="grid grid-cols-1 gap-3 max-sm:contents sm:grid-cols-3">
      {bannerlar.map((b, i) => {
        const kok = `/anasayfa-gorselleri/${b.dosya}`;
        const boyutlar = '(min-width: 1280px) 300px, 240px';
        return (
          <a
            key={b.id}
            href={b.href}
            onClick={tik(b.href)}
            data-banner={b.id}
            className={`${BANNER_TELEFON_SIRASI[i]} block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md ${ODAK_HALKASI}`}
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
    { etiket: 'Staj İlanları', birim: 'ilan', deger: sayilar.toplam, href: '/staj-ilanlari', ikon: Briefcase, kutu: 'border-blue-200 bg-blue-50 hover:border-blue-300', renk: 'text-blue-700' },
    { etiket: 'Yurt Dışı', birim: 'ilan', deger: sayilar.yurtDisi, href: '/staj-ilanlari?bolge=yurtdisi', ikon: Globe2, kutu: 'border-cyan-200 bg-cyan-50 hover:border-cyan-300', renk: 'text-cyan-700' },
    ...(firsatlarHazir
      ? [
          { etiket: 'Burslar', birim: 'burs/destek', deger: sayilar.burslar, href: '/firsatlar?kategori=burslar', ikon: GraduationCap, kutu: 'border-emerald-200 bg-emerald-50 hover:border-emerald-300', renk: 'text-emerald-700' },
          { etiket: 'Programlar', birim: 'program', deger: sayilar.programlar, href: '/firsatlar?kategori=programlar', ikon: Plane, kutu: 'border-violet-200 bg-violet-50 hover:border-violet-300', renk: 'text-violet-700' },
          { etiket: 'Yarışmalar', birim: 'yarışma', deger: sayilar.yarismalar, href: '/firsatlar?kategori=yarismalar', ikon: Trophy, kutu: 'border-amber-200 bg-amber-50 hover:border-amber-300', renk: 'text-amber-700' },
        ]
      : []),
  ].filter((k) => k.deger > 0);

  /* Fırsat kartları sonradan ikinci satırı açıyor (lg–xl arası üç sütun); yeri baştan ayrılıyor. */
  /* İnce kartlar (18 Aralık 2026): ilk ekranda bannerlara yer kalsın. */
  return (
    <nav aria-label="Kategoriler" className={`grid content-start grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 ${firsatlarHazir ? '' : 'lg:max-xl:min-h-32'}`}>
      {kartlar.map(({ etiket, birim, deger, href, ikon: Ikon, kutu, renk }) => (
        <a
          key={href}
          href={href}
          onClick={tik(href)}
          className={`group flex items-center gap-2.5 rounded-xl border px-2.5 py-2.5 shadow-sm transition hover:shadow-md ${kutu} ${ODAK_HALKASI}`}
        >
          <span className={`grid h-[42px] w-[42px] shrink-0 place-items-center rounded-lg bg-white ${renk}`}>
            <Ikon className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold leading-snug text-slate-900">{etiket}</span>
            <span className="flex items-baseline gap-1 whitespace-nowrap text-[11px] text-slate-600">
              <span className={`text-lg font-extrabold leading-6 ${renk}`}>{sayi(deger)}</span> {birim}
              {/* Beş sütunun en dar hâlinde (xl) "burs/destek" kesilmesin diye ok yalnız 2xl'de. */}
              <ArrowRight className={`hidden h-3.5 w-3.5 shrink-0 self-center transition group-hover:translate-x-0.5 2xl:block ${renk}`} aria-hidden />
            </span>
          </span>
        </a>
      ))}
    </nav>
  );
};

/* ------------------------------------------------------------------ */
/* Telefon: arama kutusu ve kategori ızgarası                          */
/* ------------------------------------------------------------------ */

/*
  ARAMA (21 Aralık 2026, kullanıcının telefon görseli ve kararı):
  /staj-ilanlari?q=. Orada ilanlar (başlık, şirket, şehir, beceri ·
  lib/kayitli-arama), adı eşleşen şirket profilleri (SirketSonuclari) ve
  aynı terimin burs/fırsat eşleşmeleri (FirsatSonuclari) çıkıyor — yer
  tutucunun üç sözü de gerçek bir sonuca karşılık geliyor. Gerçek
  <form action>: betik yüklenmeden de aynı adrese gider.
*/
const AramaKutusu: React.FC<{ onAra: (terim: string) => void; tik: Tik }> = ({ onAra, tik }) => {
  const [terim, setTerim] = React.useState('');
  return (
    <form
      role="search"
      action="/staj-ilanlari"
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        onAra(terim.trim());
      }}
      className="relative"
    >
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        type="search"
        name="q"
        value={terim}
        onChange={(e) => setTerim(e.target.value)}
        placeholder="Staj, burs veya şirket ara"
        aria-label="Staj, burs veya şirket ara"
        enterKeyHint="search"
        className={`block min-h-11 w-full rounded-full border border-slate-200 bg-white pl-12 pr-16 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 ${ODAK_HALKASI}`}
      />
      {/*
        SÜZGEÇ DÜĞMESİ: `?suzgec=1` ile gidiyor; MatchedInternshipsView bu
        parametreyi görünce paneli açık başlatıyor. Parametresiz gitseydi
        telefonda panel kapalı açılır, kullanıcı süzgeç düğmesine ikinci
        kez basmak zorunda kalırdı.
      */}
      <span aria-hidden className="pointer-events-none absolute right-14 top-1/2 h-6 w-px -translate-y-1/2 bg-slate-200" />
      <a
        href="/staj-ilanlari?suzgec=1"
        onClick={tik('/staj-ilanlari?suzgec=1')}
        aria-label="Süzgeçler"
        className={`absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-blue-700 hover:bg-slate-50 ${ODAK_HALKASI}`}
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden />
      </a>
    </form>
  );
};

/*
  KATEGORİ IZGARASI (telefon, 21 Aralık 2026): üç sütun x iki satır, sayı
  yok. Etkinlikler kutucuğu kullanıcının hedef görünümünde yok; etkinlikler
  "Tüm Fırsatlar" listesinde duruyor (o kutucuğun varlık koşulu onları da
  sayıyor).
  Kutucuk yalnız kendi gerçek sayfası/süzgeci olan ve içinde kayıt bulunan
  kategoride çiziliyor (sayılı kartlarla aynı kural; sayı gösterilmese de
  boş listeye götüren kutucuk yok). "İş İlanları" yok: katalogda iş
  (tam zamanlı) ilanı ve onun süzgeci yok. Fırsat kutucukları fırsatlar
  okunana kadar bekliyor — sayı bilinmeden çizip sonra kaldırmamak için.
*/
const KategoriIzgarasi: React.FC<{ sayilar: Sayilar; firsatlarHazir: boolean; tik: Tik }> = ({
  sayilar,
  firsatlarHazir,
  tik,
}) => {
  const kutucuklar = [
    { etiket: 'Staj İlanları', var: sayilar.toplam > 0, href: '/staj-ilanlari', ikon: Briefcase, ikonRengi: 'text-white', zemin: 'border-blue-600 bg-blue-600 text-white' },
    { etiket: 'Yurt Dışı', var: sayilar.yurtDisi > 0, href: '/staj-ilanlari?bolge=yurtdisi', ikon: Globe2, ikonRengi: 'text-sky-600', zemin: '' },
    ...(firsatlarHazir
      ? [
          { etiket: 'Burslar', var: sayilar.burslar > 0, href: '/firsatlar?kategori=burslar', ikon: GraduationCap, ikonRengi: 'text-emerald-600', zemin: '' },
          { etiket: 'Programlar', var: sayilar.programlar > 0, href: '/firsatlar?kategori=programlar', ikon: Plane, ikonRengi: 'text-violet-600', zemin: '' },
          { etiket: 'Yarışmalar', var: sayilar.yarismalar > 0, href: '/firsatlar?kategori=yarismalar', ikon: Trophy, ikonRengi: 'text-amber-600', zemin: '' },
          /* /firsatlar "Tümü": bütün fırsat kategorileri tek listede. */
          { etiket: 'Tüm Fırsatlar', var: sayilar.burslar + sayilar.programlar + sayilar.yarismalar + sayilar.etkinlikler > 0, href: '/firsatlar', ikon: LayoutGrid, ikonRengi: 'text-slate-600', zemin: '' },
        ]
      : []),
  ].filter((k) => k.var);

  if (kutucuklar.length === 0) return null;
  /*
    YER BAŞTAN İKİ SATIR (22 Aralık 2026): fırsatlar gelince ikinci satır
    açılıyor ve altındaki ilanlar 52 px iniyordu (CLS 0,035 ölçüldü).
    2 × 44 px kutucuk + 8 px aralık = 96 px (`min-h-24`).
  */
  /*
    TEK KAP, ÜÇ SÜTUN (23 Aralık 2026, kullanıcı maketi): altı hap açık mavi
    tek kabın içinde, yükseklik 44 px. Üçüncü sütun biraz geniş: en uzun
    etiket "Tüm Fırsatlar" orada ve 320 px'te eşit sütuna sığmıyor. Oran
    sabit (içeriğe göre değil), yoksa fırsatlar gelince sütunlar kayardı.
  */
  return (
    <nav aria-label="Kategoriler" data-testid="kategori-izgarasi" className="rounded-3xl border border-blue-100 bg-blue-50/70 p-1.5 min-[360px]:p-2">
      <div className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-x-1.5 gap-y-2 content-start ${firsatlarHazir ? '' : 'min-h-24'}`}>
        {kutucuklar.map(({ etiket, href, ikon: Ikon, ikonRengi, zemin }) => (
          <a
            key={href}
            href={href}
            onClick={tik(href)}
            className={`flex min-h-11 items-center justify-center gap-0.5 rounded-full border text-center shadow-sm transition min-[360px]:gap-1 min-[390px]:gap-1.5 ${
              zemin || 'border-slate-200 bg-white text-slate-800 hover:border-blue-200'
            } ${ODAK_HALKASI}`}
          >
            {/* 340 px'ten dar ekranda 13 px yazıyla ikon yan yana sığmıyor (kenara 1 px kalıyordu). */}
            <Ikon className={`h-3.5 w-3.5 shrink-0 max-[339px]:hidden min-[360px]:h-4 min-[360px]:w-4 ${ikonRengi}`} aria-hidden />
            <span className="whitespace-nowrap text-[13px] font-semibold leading-tight">{etiket}</span>
          </a>
        ))}
      </div>
    </nav>
  );
};

/* ------------------------------------------------------------------ */
/* Sağ sütun: karşılama, profil doluluğu                                */
/* ------------------------------------------------------------------ */

/** Dışa açık yalnız test çizebilsin diye (tests/anasayfa-profil-karti.test.mjs). */
export const KarsilamaKutusu: React.FC<{
  ogrenci: StudentProfile | null;
  fotografVar: boolean | null;
  tik: Tik;
  onGirisYap: () => void;
  onKayitOl: () => void;
}> = ({ ogrenci, fotografVar, tik, onGirisYap, onKayitOl }) => {
  if (!ogrenci) {
    return (
      <div className="order-5 min-w-0 lg:order-none">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">StajımVar'a hoş geldin</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {YENI_UYELIK_ACIK
              ? 'Ücretsiz hesap aç; bölümüne ve şehrine uyan ilanları ve yeni bursları sana önce gösterelim.'
              : 'İlanlara ve burslara üye olmadan bakabilirsin.'}
          </p>
          {(YENI_UYELIK_ACIK || UYE_GIRISI_ACIK) && <div className={`mt-4 grid gap-2 ${YENI_UYELIK_ACIK && UYE_GIRISI_ACIK ? 'grid-cols-2' : ''}`}>
            {YENI_UYELIK_ACIK && <button
              type="button"
              onClick={onKayitOl}
              className={`min-h-11 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
            >
              Kayıt Ol
            </button>}
            {UYE_GIRISI_ACIK && <button
              type="button"
              onClick={onGirisYap}
              className={`min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50 ${ODAK_HALKASI}`}
            >
              Giriş Yap
            </button>}
          </div>}
        </section>
      </div>
    );
  }

  /*
    Yüzde gerçek profil doluluğundan, her çizimde yeniden: bilgi silinip
    oran düşerse kart geri gelir, "kapatıldı" bayrağı tutulmuyor. %100'de
    kartın söyleyeceği bir şey kalmıyor — tebrik de boş kutu da yok,
    sarmalayıcıyla birlikte DOM'dan çıkıyor. Fotoğraf durumu okunmadan
    (null) karar verilemediği için o sürede de çizilmiyor.
  */
  if (fotografVar === null) return null;
  const { oran } = profilDolulugu(ogrenci, { fotografVar });
  if (oran >= 100) return null;
  const r = 19;
  const cevre = 2 * Math.PI * r;

  /*
    TEK SATIR (21 Aralık 2026, kullanıcının telefon görseli): halka, ince
    ayraç, metin, düğme. Süs çizimi kalktı — tek satırda metne yer
    bırakmıyordu. Geniş ekranda kart ~300 px'lik sağ sütunda; dört parça
    oraya sığmadığı için lg'de metin üstte tam satır, halka ve düğme altta.
  */
  return (
    <div className="order-5 min-w-0 lg:order-none">
      <section className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-wrap lg:p-4">
        <svg width="48" height="48" viewBox="0 0 48 48" role="img" aria-label={`Profilin yüzde ${oran} dolu`} className="shrink-0">
          <circle cx="24" cy="24" r={r} fill="#eff6ff" stroke="#dbeafe" strokeWidth="5" />
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            stroke="#2563eb"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={cevre}
            strokeDashoffset={cevre * (1 - oran / 100)}
            transform="rotate(-90 24 24)"
          />
          <text x="24" y="28" textAnchor="middle" className="fill-slate-900 text-[11px] font-bold max-sm:text-[13px]">
            %{oran}
          </text>
        </svg>
        <span aria-hidden className="h-10 w-px shrink-0 bg-slate-200 lg:hidden" />
        <div className="min-w-0 flex-1 lg:order-first lg:basis-full">
          <h2 className="text-sm font-bold text-slate-900 lg:text-base">Profilini Tamamla</h2>
          <p className="mt-0.5 text-xs leading-snug text-slate-500 max-sm:text-[13px]">Daha fazla fırsat için profilini eksiksiz doldur.</p>
        </div>
        <a
          href="/cv"
          onClick={tik('/cv')}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-blue-600 px-3.5 text-sm font-bold text-white hover:bg-blue-700 lg:ml-auto ${ODAK_HALKASI}`}
        >
          Profilini Gör <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
      </section>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Duyurular                                                            */
/* ------------------------------------------------------------------ */

const DUYURU_IKONU = { takvim: CalendarClock, rehber: BookOpen, 'son-tarih': Clock } as const;

type SeninIcinSatiri = ReturnType<typeof seninIcinSatirlari>[number];

/**
 * "Senin için" satırları; 'bekliyor' = okunuyor, boş dizi = Duyurular.
 * İstekler bitmeden karar verilmiyor: Duyurular önce görünüp sonra
 * değişseydi ekran parlardı.
 */
function useSeninIcin({ girdi, kayitlilar, kayitDurumu, basvurular, simdi }: {
  girdi: SeninIcinGirdisi;
  kayitlilar: Set<string>;
  kayitDurumu: 'bekliyor' | 'hazir' | 'hata';
  basvurular: ApplicationRecord[];
  simdi: Date;
}): SeninIcinSatiri[] | 'bekliyor' {
  const [ilanlar, setIlanlar] = React.useState<Awaited<ReturnType<typeof fetchSeninIcinIlanlari>> | 'hata' | null>(null);
  const kullaniciId = girdi && girdi !== 'bekliyor' ? girdi.kullaniciId : null;
  const girdilerHazir = Boolean(girdi && girdi !== 'bekliyor' && girdi.basvurularHazir) && kayitDurumu === 'hazir';
  /* Sonradan kaydedilen ilan yeni istek açmıyor; kaydı kaldırılan satır ise hemen düşüyor. */
  const girdiler = React.useRef({ kayitlilar, basvurular });
  girdiler.current = { kayitlilar, basvurular };
  React.useEffect(() => {
    setIlanlar(null);
    if (!kullaniciId || !girdilerHazir) return;
    let iptal = false;
    const basvuru = sonSiteIciBasvuru(girdiler.current.basvurular) as ApplicationRecord | null;
    const idler = [...new Set([...girdiler.current.kayitlilar, ...(basvuru ? [String(basvuru.listingId)] : [])])];
    fetchSeninIcinIlanlari(idler)
      .then((v) => !iptal && setIlanlar(v))
      .catch(() => !iptal && setIlanlar('hata'));
    return () => {
      iptal = true;
    };
  }, [kullaniciId, girdilerHazir]);

  const taze = React.useMemo(
    () =>
      kullaniciId && ilanlar && ilanlar !== 'hata' && kayitDurumu === 'hazir'
        ? seninIcinSatirlari({ ilanlar, kayitliIdler: kayitlilar, basvurular, simdi })
        : null,
    [kullaniciId, kayitDurumu, ilanlar, kayitlilar, basvurular, simdi],
  );
  React.useEffect(() => {
    if (!taze) return;
    bellegeYaz(kullaniciId, TAKIP_ANAHTARI, taze);
    satirSayisiYaz(taze.length);
  }, [kullaniciId, taze]);

  if (!girdi || kayitDurumu === 'hata' || ilanlar === 'hata') return BOS_SATIRLAR;
  /* Aynı oturumda dönülünce kart son hâliyle hemen çiziliyor; istek arkada yeniliyor. */
  return taze ?? (bellektenOku(kullaniciId, TAKIP_ANAHTARI) as SeninIcinSatiri[] | undefined) ?? 'bekliyor';
}

const TAKIP_ANAHTARI = 'anasayfa-takip';
const BOS_SATIRLAR: SeninIcinSatiri[] = [];

/*
  TELEFONDA KARTIN YERİ BAŞTAN AYRILIYOR (28 Aralık 2026)

  Kart ilanların üstünde; istek bitince belirseydi listeyi aşağı iterdi.
  Sayfa yenilenince oturum belleği boş, o yüzden cihazda yalnız SATIR SAYISI
  tutuluyor (ilan adı, kimlik yok): iskelet o boyda. Sayı bilinmiyorsa ya da
  sıfırsa yer ayrılmıyor; kaydı olmayan kullanıcıya boş kutu gösterip geri
  almak da aynı zıplama olurdu.
*/
const SATIR_SAYISI_ANAHTARI = 'stajimvar:anasayfa-takip-satiri';

function satirSayisiOku(): number {
  try {
    const n = Number(window.localStorage.getItem(SATIR_SAYISI_ANAHTARI));
    return Number.isInteger(n) && n > 0 ? Math.min(n, 3) : 0;
  } catch {
    return 0;
  }
}

function satirSayisiYaz(adet: number) {
  try {
    window.localStorage.setItem(SATIR_SAYISI_ANAHTARI, String(adet));
  } catch {
    /* Depo kapalıysa yalnız iskelet çıkmıyor. */
  }
}

const SENIN_ICIN_GORUNUMU = {
  kayitli: { ikon: Bookmark, kutu: 'bg-rose-50 text-rose-600', alt: 'text-rose-700' },
  basvuru: { ikon: CheckCircle2, kutu: 'bg-emerald-50 text-emerald-700', alt: 'text-emerald-700' },
} as const;

/* Telefon ölçüleri iskelet ile dolu kartta ortak: biri değişirse kart yüklenince kıpırdar. */
const TAKIP_BASLIK_SATIRI = 'max-sm:flex max-sm:min-h-11 max-sm:items-center max-sm:justify-between max-sm:gap-3';
const TAKIP_SATIRI = 'max-sm:h-16 max-sm:items-center max-sm:py-0';

const SeninIcinKutusu: React.FC<{
  satirlar: SeninIcinSatiri[] | 'bekliyor';
  tik: Tik;
  onBasvurulariAc: () => void;
  onKaydedilenleriAc: () => void;
}> = ({ satirlar, tik, onBasvurulariAc, onKaydedilenleriAc }) => {
  const [beklenen] = React.useState(satirSayisiOku);
  /* "Tümü" satırların geldiği gerçek listeye gidiyor; kayıtlı ilan varsa o, yoksa başvurular. */
  const kayitliVar = satirlar !== 'bekliyor' && satirlar.some((s) => s.tur === 'kayitli');
  return (
  <section
    className={`min-w-0 rounded-2xl border sm:col-start-1 sm:row-start-1 border-slate-200 bg-white p-4 shadow-sm max-sm:order-3 max-sm:px-4 max-sm:py-1.5 ${
      satirlar === 'bekliyor' && !beklenen ? 'max-sm:hidden' : ''
    }`}
    data-testid="senin-icin-kutusu"
    aria-busy={satirlar === 'bekliyor'}
  >
    {satirlar === 'bekliyor' ? (
      <>
        {/* Başlık yazılmıyor: sonuç Duyurular da olabilir. */}
        <span className="sr-only">Yükleniyor</span>
        <div aria-hidden className="sm:hidden">
          <div className={TAKIP_BASLIK_SATIRI}>
            <span className="h-5 w-36 animate-pulse rounded bg-slate-100" />
          </div>
          <ul className="divide-y divide-slate-100">
            {Array.from({ length: beklenen }, (_, i) => (
              <li key={i}>
                <span className={`flex gap-3 ${TAKIP_SATIRI}`}>
                  <span className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-slate-100" />
                  <span className="h-9 flex-1 animate-pulse rounded-lg bg-slate-100" />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </>
    ) : (
      <>
        <div className={TAKIP_BASLIK_SATIRI}>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Sparkles className="h-4.5 w-4.5 text-blue-600 max-sm:hidden" aria-hidden />
            {/* Telefonda ilanların üstünde: orada "Senin İçin" adlı bir sekme zaten var. */}
            <span className="max-sm:hidden">Senin için</span>
            <span className="sm:hidden">Takip ettiklerin</span>
          </h2>
          <button
            type="button"
            onClick={kayitliVar ? onKaydedilenleriAc : onBasvurulariAc}
            aria-label={kayitliVar ? 'Tümü: kaydettiğin ilanlar' : 'Tümü: başvuruların'}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-blue-700 hover:text-blue-800 sm:hidden ${ODAK_HALKASI}`}
          >
            Tümü
          </button>
        </div>
        <ul className="mt-3 divide-y divide-slate-100 max-sm:mt-0">
          {satirlar.map((s) => {
            const { ikon: Ikon, kutu, alt } = SENIN_ICIN_GORUNUMU[s.tur];
            /* Üç satırda aralık sıkışıyor: kutu iki satırlı Duyurular'ın boyunu aşmasın. */
            const sinif = `flex w-full gap-3 rounded-lg ${satirlar.length > 2 ? 'py-1' : 'py-3'} text-left hover:bg-slate-50 ${TAKIP_SATIRI} ${ODAK_HALKASI}`;
            const ic = (
              <>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg max-sm:h-10 max-sm:w-10 ${kutu}`}>
                  <Ikon className="h-4 w-4 max-sm:h-5 max-sm:w-5" aria-hidden />
                </span>
                <span className="min-w-0 max-sm:flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{s.baslik}</span>
                  <span className={`mt-0.5 block truncate text-[13px] leading-4 ${alt}`}>{s.alt}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 sm:hidden" aria-hidden />
              </>
            );
            const href = s.ilan ? `/ilan/${listingSlug(s.ilan)}` : null;
            return (
              <li key={s.ilan?.id ?? s.tur}>
                {href ? (
                  <a href={href} onClick={tik(href)} className={sinif}>{ic}</a>
                ) : (
                  /* Düğme, bağlantı değil: Başvurularım'ın adresi yok, yeni sekmede ana sayfa açılırdı. */
                  <button type="button" onClick={onBasvurulariAc} className={`cursor-pointer ${sinif}`}>{ic}</button>
                )}
              </li>
            );
          })}
        </ul>
      </>
    )}
  </section>
  );
};

const Duyurular: React.FC<{
  satirlar: Array<{ baslik: string; alt: string; href: string; tur: string; yeni: boolean }>;
  tik: Tik;
  kisisel: SeninIcinSatiri[] | 'bekliyor';
  onBasvurulariAc: () => void;
  onKaydedilenleriAc: () => void;
}> = ({ satirlar, tik, kisisel, onBasvurulariAc, onKaydedilenleriAc }) => {
  if (!satirlar.length && !kisisel.length) return null;
  if (!kisisel.length) {
    return (
      <div className="min-w-0 max-sm:order-8">
        <DuyuruKutusu satirlar={satirlar} tik={tik} />
      </div>
    );
  }
  /*
    BOY DUYURULAR'DAN: aynı ızgara hücresinde görünmez Duyurular duruyor
    (`invisible`: odak ve ekran okuyucu da görmüyor). Beklerken, dolunca ve
    Duyurular'a dönünce kutu aynı boyda; altındaki takvim oynamıyor.
    Tablette takvimin boyu buna bağlı değil: dolunca boşluk bırakılmıyor.

    TELEFONDA İKİSİ DE GÖRÜNÜYOR: sarmalayıcı `contents`, kart kategorilerin
    altına (3), Duyurular rehberden sonraya (8) kendi sırasıyla gidiyor.
  */
  return (
    <div className="grid max-sm:contents">
      <div className={`min-w-0 max-sm:order-8 sm:invisible sm:col-start-1 sm:row-start-1 ${kisisel === 'bekliyor' ? '' : 'sm:max-lg:hidden'}`}>
        <DuyuruKutusu satirlar={satirlar} tik={tik} />
      </div>
      <SeninIcinKutusu satirlar={kisisel} tik={tik} onBasvurulariAc={onBasvurulariAc} onKaydedilenleriAc={onKaydedilenleriAc} />
    </div>
  );
};

const DuyuruKutusu: React.FC<{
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
                      <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800 max-sm:text-[13px]">Yeni</span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500 max-sm:text-[13px]">{s.alt}</span>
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
const CALISMA_IKONU: Record<string, typeof Wifi> = { Remote: Wifi, Hybrid: Laptop, 'On-site': Building2 };

const ETIKET_GORUNUMU: Record<string, { ikon: typeof Wifi; renk: string }> = {
  'one-cikan': { ikon: Star, renk: 'bg-blue-600 text-white' },
  'uzun-donem': { ikon: CalendarRange, renk: 'bg-amber-50 text-amber-800' },
};

/*
  Bu kartta çizilmeyen etiketler (27 Aralık 2026, kullanıcı kararı): "Yeni"
  ilanların neredeyse hepsinde vardı, "Son Çağrı" ise "N gün kaldı" hapıyla
  aynı şeyi söylüyordu.
*/
const CIZILMEYEN_ETIKETLER = ['yeni', 'son-cagri'];

const HAP = 'inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1';

const Basvuruldu: React.FC<{ sinif: string }> = ({ sinif }) => (
  <span data-basvuruldu className={`${sinif} shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-1.5 text-[11px] font-medium leading-4 text-emerald-800 max-sm:text-[13px]`}>
    <CheckCircle2 className="h-3 w-3" aria-hidden /> Başvuruldu
  </span>
);

const UyumCubugu: React.FC<{ yuzde: number }> = ({ yuzde }) => (
  <span role="img" aria-label={`Sana uygunluk yüzde ${yuzde}`} className="flex min-w-40 flex-1 items-center gap-1.5">
    <span aria-hidden className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-emerald-800">
      <Target className="h-3 w-3" /> Sana Uygunluk
    </span>
    <span aria-hidden className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200">
      <span className="block h-full rounded-full bg-emerald-600" style={{ width: `${yuzde}%` }} />
    </span>
    <span aria-hidden className="font-bold text-slate-900">%{yuzde}</span>
  </span>
);

/*
  İLAN KARTI (23 Aralık 2026, kullanıcı maketi). Etiket, tik, kalan süre ve
  başvuru sayısı yalnız verisi varsa çiziliyor (lib/ilan-kart-etiketleri);
  olmayan parça yer de tutmuyor.

  Ölçü ekrana değil KARTIN genişliğine bağlı (@container): 1280 px'te kart
  iki sütunda telefondakinden dar (228 px) kalıyor; orada logo 48 px,
  256 px'ten geniş kartta 64 px. Haplar hep en altta ve tam genişlikte
  (27 Aralık 2026): aynı satırdaki kartlarda aynı hizada bitiyor.

  Kaydet düğmesi bağlantının İÇİNDE değil yanında (iç içe etkileşimli öğe
  olmasın). `simdi` yalnız testte saati sabitlemek için.
*/
export const IlanKarti: React.FC<{
  ilan: InternshipListing;
  tik: Tik;
  kayitli: boolean;
  onKaydet: () => void;
  onayli?: boolean;
  uyum?: number | null;
  vurgulu?: boolean;
  basvuruldu?: boolean;
  simdi?: Date;
}> = ({ ilan, tik, kayitli, onKaydet, onayli = false, uyum = null, vurgulu = false, basvuruldu = false, simdi }) => {
  const href = `/ilan/${listingSlug(ilan)}`;
  const son = sonBasvuruDurumu(ilan.applicationDeadline, simdi);
  const etiketler = ilanEtiketleri(ilan, { simdi, haric: CIZILMEYEN_ETIKETLER }).slice(0, basvuruldu ? 1 : 2);
  const basvuru = gosterilecekBasvuru(ilan.applicantsCount);
  /* Kalan süre yazıyorsa tarih ayrıca hap olmuyor; ekran okuyucuya o hapın içinde veriliyor. */
  const tarihHapi = son && !son.kalanMetni;
  /*
    Türkiye'deki ilanda ilin adı Türkçe ("Istanbul" → "İstanbul"). Yurt dışı
    ve birden çok ilde olan ilanda metin kaynaktaki gibi kalıyor.
  */
  const konum = ilanIli(ilan) ? konumEtiketi(ilan.city) : ilan.city;
  const basvuruMetni = basvuru != null && (
    <span data-basvuru className="ml-auto inline-flex items-center gap-1 whitespace-nowrap font-semibold text-blue-700">
      <Users className="h-3 w-3" aria-hidden /> {sayi(basvuru)} başvuru
    </span>
  );
  /* Gri hap mavi zeminde kayboluyor; vurgulu kartta beyaz. */
  const hap = `${HAP} ${vurgulu ? 'bg-white' : 'bg-slate-100'}`;
  return (
    <div className="@container relative h-full">
      <a
        href={href}
        onClick={tik(href)}
        className={`flex h-full flex-col gap-2.5 rounded-2xl border p-3 shadow-sm transition hover:border-blue-300 hover:shadow-md ${
          vurgulu ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-white'
        } ${ODAK_HALKASI}`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <ListingLogo
            name={ilan.companyName}
            logoUrl={ilan.companyLogo}
            className="!h-12 !w-12 !rounded-[14px] !p-1 @[16rem]:!h-16 @[16rem]:!w-16"
          />
          <div className="-mr-2 min-w-0 flex-1">
            {/*
              "Başvuruldu" şirket satırında: kendi satırını açsa etiketsiz kart
              uzardı. Dar kartta (1280 px) o satırda yer yok; orada etiket
              satırına geçiyor ve diğer etiketin yerini alıyor.
            */}
            {(etiketler.length > 0 || basvuruldu) && (
              <div className={`mb-1 flex flex-wrap gap-1 ${etiketler.length === 0 ? '@[17rem]:hidden' : ''}`}>
                {basvuruldu && <Basvuruldu sinif="inline-flex @[17rem]:hidden" />}
                {etiketler.map((e) => {
                  const { ikon: Ikon, renk } = ETIKET_GORUNUMU[e.id];
                  return (
                    <span key={e.id} data-etiket={e.id} className={`${basvuruldu ? 'hidden @[17rem]:inline-flex' : 'inline-flex'} items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold max-sm:text-[13px] ${renk}`}>
                      <Ikon className="h-3 w-3" aria-hidden /> {e.etiket}
                    </span>
                  );
                })}
              </div>
            )}
            <p className="line-clamp-3 break-words text-sm font-bold leading-snug text-slate-900 @[21rem]:text-[15px]">{ilan.title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600 max-sm:text-[13px]">
              <span className="truncate">{ilan.companyName}</span>
              {onayli && (
                <span role="img" aria-label="Onaylı şirket" title="Onaylı şirket" className="shrink-0">
                  <BadgeCheck className="h-4 w-4 fill-blue-600 text-white" aria-hidden />
                </span>
              )}
              {basvuruldu && <Basvuruldu sinif="hidden @[17rem]:inline-flex" />}
            </p>
          </div>
          {/* Kaydet düğmesinin yeri. */}
          <div className="w-7 shrink-0" />
        </div>
        <div className="mt-auto space-y-2">
          {uyum != null && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] max-sm:text-[13px]">
              <UyumCubugu yuzde={uyum} />
              {basvuruMetni}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1 text-[11px] font-medium text-slate-600 max-sm:text-[13px]">
            {konum && (
              <span className={hap}>
                <MapPin className="h-3 w-3 shrink-0" aria-hidden /> <span className="truncate">{konum}</span>
              </span>
            )}
            {CALISMA_SEKLI[ilan.workType] && (
              <span className={hap}>
                {React.createElement(CALISMA_IKONU[ilan.workType], { className: 'h-3 w-3 shrink-0', 'aria-hidden': true })}
                {CALISMA_SEKLI[ilan.workType]}
              </span>
            )}
            {tarihHapi && (
              <span className={hap}>
                <Clock className="h-3 w-3 shrink-0" aria-hidden /> <span className="sr-only">Son başvuru: </span>
                {son.metin}
              </span>
            )}
            {son?.kalanMetni && (
              <span data-kalan className={`${HAP} whitespace-nowrap font-semibold ${son.yakin ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'}`}>
                <CalendarClock className="h-3 w-3" aria-hidden /> {son.kalanMetni}
                {!son.bugun && <span className="sr-only">, son başvuru {son.metin}</span>}
              </span>
            )}
            {uyum == null && basvuruMetni}
          </div>
        </div>
      </a>
      <button
        type="button"
        onClick={onKaydet}
        aria-pressed={kayitli}
        aria-label={kayitli ? `${ilan.title}: kaydedildi, kayıttan çıkar` : `${ilan.title}: ilanı kaydet`}
        className={`absolute right-1 top-0.5 grid h-11 w-11 place-items-center rounded-full text-slate-500 transition hover:text-blue-700 ${ODAK_HALKASI}`}
      >
        <Bookmark className={`h-5 w-5 ${kayitli ? 'fill-blue-600 text-blue-600' : ''}`} aria-hidden />
      </button>
    </div>
  );
};

const OneCikanIlanlar: React.FC<{
  ogrenci: StudentProfile | null;
  katalog: PublishedListingsCatalogPage;
  populer: InternshipListing[] | null;
  sonBasvuru: InternshipListing[] | null;
  basvurular: ApplicationRecord[];
  /* Kaydedilenler yukarıda okunuyor; "Senin için" kutusuyla ortak. */
  kayitlilar: Set<string>;
  setKayitlilar: React.Dispatch<React.SetStateAction<Set<string>>>;
  tik: Tik;
  onGirisYap: () => void;
}> = ({ ogrenci, katalog, populer, sonBasvuru, basvurular, kayitlilar, setKayitlilar, tik, onGirisYap }) => {
  /* Kaydedilen ilanlar (saved_listings, yalnız kendi satırları). Misafir kaydet'e basınca giriş açılır. */
  const kullaniciId = ogrenci?.id ?? CIHAZ_SAHIBI;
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
      { id: 'son-basvuru', etiket: 'Son Başvuru', ilanlar: sonBasvuru?.slice(0, ONE_CIKAN_ADEDI) ?? null },
    ] as Array<{ id: SekmeId; etiket: string; ilanlar: InternshipListing[] | null }>
  ).filter((s) => s.ilanlar && s.ilanlar.length >= 2);

  /* Onaylı şirket tiki: iki liste de geldikten sonra tek sorgu, sekme değişince yenisi yok. */
  const [onaylilar, setOnaylilar] = React.useState<Set<string>>(() => new Set());
  const sirketAnahtari =
    populer && sonBasvuru
      ? [...new Set(sekmeler.flatMap((s) => s.ilanlar!.map((i) => i.companyId)).filter(Boolean))].sort().join(',')
      : '';
  React.useEffect(() => {
    if (!sirketAnahtari) return;
    let iptal = false;
    fetchOnayliSirketler(sirketAnahtari.split(',')).then((v) => !iptal && setOnaylilar(v));
    return () => {
      iptal = true;
    };
  }, [sirketAnahtari]);

  const [secili, setSecili] = React.useState<SekmeId | null>(null);
  const aktif = sekmeler.find((s) => s.id === secili) ?? sekmeler[0];
  if (!aktif) return null;

  return (
    <section className="@container flex flex-col" aria-labelledby="one-cikan-baslik">
      <div className="flex items-center justify-between gap-3">
        <h2 id="one-cikan-baslik" className="text-lg font-bold text-slate-900">
          Öne Çıkan İlanlar
        </h2>
        <a
          href="/staj-ilanlari"
          onClick={tik('/staj-ilanlari')}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-[13px] font-semibold text-blue-700 hover:text-blue-800 min-[360px]:text-sm ${ODAK_HALKASI}`}
        >
          Tüm İlanları Gör <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
      </div>
      {/* Dört sekme 320 px'e kaydırmadan sığıyor. */}
      <div className="flex justify-between gap-1 whitespace-nowrap border-b border-slate-200" role="tablist" aria-label="İlan listeleri">
        {sekmeler.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            id={`sekme-${s.id}`}
            aria-selected={s.id === aktif.id}
            aria-controls="one-cikan-panel"
            onClick={() => setSecili(s.id)}
            className={`-mb-px min-h-11 border-b-[3px] px-1 text-[13px] transition min-[390px]:px-2 sm:text-sm ${
              s.id === aktif.id ? 'border-blue-600 font-bold text-slate-900' : 'border-transparent font-medium text-slate-600 hover:text-slate-900'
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
        className="mt-3 grid content-start grid-cols-1 gap-2.5 @md:grid-cols-2"
      >
        {aktif.ilanlar!.slice(0, ONE_CIKAN_ADEDI).map((ilan, i) => (
          <IlanKarti
            key={ilan.id}
            ilan={ilan}
            tik={tik}
            kayitli={kayitlilar.has(String(ilan.id))}
            onKaydet={() => kaydet(String(ilan.id))}
            onayli={Boolean(ilan.companyId && onaylilar.has(ilan.companyId))}
            uyum={gosterilecekUyum(ogrenci, ilan, calculateInternshipMatch)}
            vurgulu={i === 0 && ilan.featured === true}
            basvuruldu={basvurulduMu(ilan, ogrenci?.id, basvurular)}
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

  Kırmızı yalnız bugün ve yarın bitenlerde (27 Aralık 2026): bütün günler
  kırmızıyken acil olan ayırt edilmiyordu. Uyarı yazıyla da veriliyor.

  SIĞAN KADAR SATIR (27 Aralık 2026): geniş ekranda kutunun altı boş
  kalıyordu (1536 px'te 316 px ölçüldü). Bütün havuz çiziliyor, sığmayan
  satır `invisible absolute`: ölçülebiliyor ama yer tutmuyor, odak almıyor,
  okunmuyor. Hangisinin kalacağı `oncelik`ten; her türün en yakın kaydı
  önce geldiği için görünen listede de her tür var.
*/
const KariyerTakvimi: React.FC<{
  satirlar: Array<{ anahtar: string; tarih: string; baslik: string; alt: string; tur: string; href: string; oncelik: number }>;
  bugun: string;
  tik: Tik;
}> = ({ satirlar, bugun, tik }) => {
  const listeRef = React.useRef<HTMLUListElement>(null);
  const [sigan, setSigan] = React.useState(TAKVIM_TEMEL_SATIR);
  /* Boyamadan önce ölçülüyor; satırlar sonradan belirip kaybolmuyor. */
  React.useLayoutEffect(() => {
    const liste = listeRef.current;
    if (!liste) return;
    const olc = () => {
      const yukseklikler: number[] = [];
      for (const satir of Array.from(liste.children) as HTMLElement[]) {
        yukseklikler[Number(satir.dataset.oncelik)] = satir.getBoundingClientRect().height;
      }
      setSigan(siganSatirSayisi(yukseklikler, liste.getBoundingClientRect().height, parseFloat(getComputedStyle(liste).rowGap) || 0));
    };
    olc();
    if (typeof ResizeObserver === 'undefined') return;
    const izleyici = new ResizeObserver(olc);
    izleyici.observe(liste);
    /* Yazı tipi gelince satır yüksekliği değişebiliyor. */
    for (const satir of Array.from(liste.children)) izleyici.observe(satir);
    return () => izleyici.disconnect();
  }, [satirlar]);
  if (satirlar.length === 0) return null;
  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:absolute lg:inset-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CalendarClock className="h-4.5 w-4.5 text-rose-600" aria-hidden /> Kariyer Takvimi
        </h2>
        <a href="/firsatlar" onClick={tik('/firsatlar')} className={`text-xs font-bold text-blue-700 hover:text-blue-800 max-sm:-my-3 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-[13px] ${ODAK_HALKASI}`}>
          Tümünü Gör
        </a>
      </div>
      <ul ref={listeRef} className="relative mt-3 flex min-h-0 flex-1 flex-col gap-1">
        {satirlar.map((s) => {
          const p = tarihParcalari(s.tarih);
          const uyari = sonGunUyarisi(s, bugun);
          return (
            <li
              key={s.anahtar}
              data-oncelik={s.oncelik}
              className={`shrink-0 ${s.oncelik >= TAKVIM_TEMEL_SATIR ? 'max-lg:hidden' : ''} ${s.oncelik >= sigan ? 'lg:invisible lg:absolute lg:inset-x-0 lg:top-0' : ''}`}
            >
              <a href={s.href} onClick={tik(s.href)} className={`-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 ${uyari ? 'bg-rose-50 hover:bg-rose-100' : 'hover:bg-slate-50'} ${ODAK_HALKASI}`}>
                {p && (
                  <span className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl ${uyari ? 'bg-rose-600 text-white' : 'bg-blue-50 text-blue-700'}`}>
                    <span className="text-base font-extrabold leading-none">{p.gun}</span>
                    <span className="mt-0.5 text-[10px] font-semibold uppercase max-sm:text-[13px] max-sm:leading-none">{p.ay}</span>
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-semibold text-slate-900">{s.baslik}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 max-sm:text-[13px]">
                    <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold max-sm:text-[13px] max-sm:leading-4 ${TUR_RENGI[s.tur] ?? 'bg-slate-100 text-slate-700'}`}>
                      {s.tur}
                    </span>
                    {uyari ? (
                      <span className="font-bold text-rose-700">{uyari}</span>
                    ) : (
                      s.alt && <span className="truncate">{s.alt}</span>
                    )}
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

/*
  TELEFONDA KISA KART (28 Aralık 2026): altı kart altı satırlık yer tutuyordu.
  Görsel solda 44 px, yanında yalnız başlık; 360 px'ten dar ekranda ikisi de
  küçülüyor, yoksa "Beklentisi" kutudan taşıyor.
*/
const KariyeriniGelistir: React.FC<{ tik: Tik }> = ({ tik }) => (
  <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="h-4.5 w-4.5 text-blue-600" aria-hidden /> Kariyerini Geliştir
        </h2>
        <p className="mt-1 text-sm text-slate-500">Staj, CV, mülakat ve kariyer planlaması için rehber içerikler.</p>
      </div>
      <a href="/rehber" onClick={tik('/rehber')} className={`shrink-0 text-xs font-bold text-blue-700 hover:text-blue-800 max-sm:-my-2.5 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-[13px] ${ODAK_HALKASI}`}>
        Tüm Rehberleri Gör
      </a>
    </div>
    <ul className="mt-3 grid flex-1 auto-rows-fr grid-cols-2 gap-2.5 max-sm:-mx-1 max-sm:gap-2">
      {GELISIM_REHBERLERI.map(({ baslik, aciklama, href, gorsel }) => {
        const kok = `/anasayfa-gorselleri/${gorsel}`;
        return (
          <li key={href}>
            <a
              href={href}
              onClick={tik(href)}
              className={`relative flex h-full min-h-[104px] overflow-hidden rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-3.5 max-sm:min-h-[68px] max-sm:items-center max-sm:gap-2 max-sm:p-2 transition hover:border-blue-300 hover:shadow-md ${ODAK_HALKASI}`}
            >
              <span className="relative z-10 flex min-w-0 flex-col pr-16 max-sm:order-last max-sm:pr-0">
                <span className="block text-sm font-bold text-slate-900 max-sm:text-[13px] max-sm:leading-[1.2] min-[360px]:max-sm:text-[15px]">{baslik}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-slate-600 max-sm:hidden">{aciklama}</span>
              </span>
              <picture aria-hidden className="pointer-events-none absolute bottom-1.5 right-1.5 max-sm:static max-sm:shrink-0">
                <source type="image/avif" srcSet={`${kok}-128.avif 1x, ${kok}-256.avif 2x`} />
                <img
                  src={`${kok}-128.webp`}
                  srcSet={`${kok}-256.webp 2x`}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                  decoding="async"
                  className="h-[72px] w-[72px] object-contain max-sm:h-9 max-sm:w-9 min-[360px]:max-sm:h-11 min-[360px]:max-sm:w-11"
                />
              </picture>
            </a>
          </li>
        );
      })}
    </ul>
  </section>
);
