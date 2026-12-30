import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import { ayniKokenAdresi } from '../lib/ayni-koken.mjs';
import { useSayfaAramasiKaydet } from '../lib/sayfa-aramasi';
import { cvCagrisiKapatildiMi, cvCagrisiniKapat, cvVarMi, profilDolulugu } from '../lib/cv-hazirlik.mjs';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Sparkles,
  MapPin,
  ShieldCheck,
  DollarSign,
  TrendingUp,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Star,
  Award,
  Zap,
  ChevronDown,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Send,
  Building2,
  Calendar,
  Users,
  X,
  ArrowRight,
  Home,
  BookOpen,
  FileText,
  ListChecks,
  Info,
  Briefcase,
  GraduationCap,
  Rocket,
  Globe,
  BarChart3,
  LayoutGrid,
  Bookmark,
} from 'lucide-react';
import { InternshipListing, StudentProfile, MatchBreakdown, ApplicationRecord } from '../types';
import { calculateInternshipMatch } from '../utils/matchingEngine';
import { InternshipCard } from './InternshipCard';
import { IlanYanAyrinti, KompaktIlanKarti } from './IlanYanAyrinti';
import { useIlanSecimi } from '../lib/ilan-secimi-kancasi';
import { useCokGenisEkran } from '../lib/ekran-genisligi';
import { ANASAYFA_ILK_KART } from '../lib/anasayfa-baglantilari.mjs';
import { ANASAYFA_LISTE_KART, ANASAYFA_LISTE_ADIMI } from '../lib/anasayfa-baglantilari.mjs';
import { seninIcinSec, uygunlukOlcer, SENIN_ICIN_ADET, SENIN_ICIN_ADIMI } from '../lib/senin-icin.mjs';

/** Ana sayfa kartındaki tür hapları (yalnız ilanı olanlar çiziliyor). */
/*
  ÜST KARTIN TÜR DÜĞMELERİ (16 Aralık 2026, kullanıcı kararı)

  Tasarımdaki dört düğme olduğu gibi duruyor. Sitede şu an part-time ve
  tam zamanlı türünde ilan yok; kullanıcıya soruldu, "dursun" dedi. Bu
  türlerde ilan yokken düğmeye basınca liste boş sonuç ekranını
  gösteriyor (SonucYok), hata değil.
*/
const HERO_TURLERI = [
  { id: 'staj', etiket: 'Staj', ikon: GraduationCap, yalnizMasaustu: false },
  { id: 'part_time', etiket: 'Part-time', ikon: Briefcase, yalnizMasaustu: false },
  { id: 'mt', etiket: 'MT', ikon: Rocket, yalnizMasaustu: false },
  { id: 'tam_zamanli', etiket: 'Tam zamanlı', ikon: BarChart3, yalnizMasaustu: false },
  /*
    17 Aralık 2026 masaüstü tasarımı: "Yetiştirilmek Üzere" düğmesi
    sitedeki trainee türüne bağlı (ayrı bir tür uydurulmadı). Yalnız
    masaüstünde; telefondaki kart değişmedi.
  */
  { id: 'trainee', etiket: 'Yetiştirilmek Üzere', ikon: Users, yalnizMasaustu: true },
] as const;
const HERO_ALT_SATIR = 'Staj, part-time ve MT programlarını keşfet.';
/* Masaüstü kartındaki alt satır (17 Aralık 2026 tasarımı); telefon eskisi gibi. */
const HERO_ALT_SATIR_GENIS = "Türkiye'nin en kapsamlı staj ve kariyer fırsatlarını keşfet.";
/* Son masaüstü tasarımı (17 Aralık 2026): kartın sağındaki işaretli tür listesi. Yalnız gösterim. */
const HERO_MASAUSTU_LISTESI = ['Staj', 'Part-time', 'Tam zamanlı', 'MT Programı'] as const;
const BOLGE_HAPLARI = [
  { id: 'tumu', etiket: 'Tüm İlanlar' },
  { id: 'turkiye', etiket: 'Türkiye' },
  { id: 'yurtdisi', etiket: 'Yurtdışı' },
] as const;
/* Türkiye hapının bayrağı: kırmızı daire, ay ve yıldız (süs, `aria-hidden`). */
const TurkiyeBayragi: React.FC = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 shrink-0">
    <circle cx="10" cy="10" r="10" fill="#E30A17" />
    <circle cx="8.6" cy="10" r="4.6" fill="#fff" />
    <circle cx="9.8" cy="10" r="3.7" fill="#E30A17" />
    <polygon fill="#fff" points="13.3,10 15.6,9.2 14.2,11.2 14.2,8.8 15.6,10.8" />
  </svg>
);
import { fetchOpportunities, fetchSavedListingIds, toggleSavedListing } from '../lib/opportunities';
import { SonucYok, type AktifSuzgec } from './SonucYok';
import { FirsatSonuclari } from './FirsatSonuclari';
import { SonrakiAdim } from './SonrakiAdim';
import { BasvuruSablonu } from './BasvuruSablonu';
/* İlanın ili tek kuraldan (lib/ilan-ili): menü, "Diğer" ve kayıtlı arama aynı cevabı veriyor. */
import { ilanIli } from '../lib/ilan-ili.mjs';
import { DONEM_YOK, acikDonem, bugunIstanbul } from '../lib/staj-turu.mjs';
import { BOLUM_ADLARI } from '../data/bolum-adlari.mjs';
import { SirketSonuclari } from './SirketSonuclari';
/* Bölüm seçicisi (panel): hafif liste, alfabetik. */
const BOLUM_SECENEKLERI = [...(BOLUM_ADLARI as Array<[string, string]>)].sort((a, b) => a[1].localeCompare(b[1], 'tr'));
import { ilSecenekleri } from '../lib/anasayfa-arama.mjs';
import { BOLUM_YOK, bolumEslesmesi, bolumeGoreAyir } from '../lib/ilan-bolumu.mjs';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { COGRAFYA, ilanCografyasi } from '../lib/ilan-cografyasi.mjs';
import {
  fetchBugunDogrulananIlanSayisi,
  fetchBugunEklenenIlanSayisi,
  fetchOgrenciBasvuruSayisi,
  fetchYayindakiBasvuruSayisi,
} from '../lib/queries';
import { HaberdarOlKarti, SanaOzelOnerilerKarti, TakipEdilenSirketlerKarti } from './IlanlarSagSutunu';
import { bolumeGoreSirala, bolumunAlani } from '../lib/bolum-eslestirme.mjs';
import { sektorleriGetir, type SosyalSektor } from '../lib/queries/sosyal';
import { alanaUyuyorMu, alanSecenekleri } from '../lib/ilan-alan-suzgeci.mjs';
/*
  TEK ESLESME GERCEGI

  Arama metni, ulke/Remote, sehir, calisma bicimi ve ucret kosullari bu
  modulden geliyor; gunluk ozet iscisi de AYNI dosyayi cagiriyor. Iki
  ayri uygulama yazmak, listede gorunen ilanin e-postada gorunmemesi
  (ya da tersi) demekti ve ayrismayi kimse fark etmezdi.
*/
import {
  adresTenFiltreler,
  aramaEslesiyorMu,
  filtreleriDogrula,
  ilaniNormalize,
} from '../lib/kayitli-arama.mjs';
import { AramayiKaydet } from './AramayiKaydet';
/*
  Boş sonuçta gösterilecek işverenler MEVCUT dizinden (`stajProgramlari`);
  ikinci bir şirket dizini kurulmuyor ve kart başına sorgu yok.
*/
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { dizini, uygunIsverenler } from '../lib/isveren-dizini.mjs';
import { useIsverenDizini } from '../lib/isveren-olcum';
import { SirketSeridi, type IlanBolgesi } from './SirketSeridi';
import type { YurtdisiKatalogu } from './useGlobalListingPreferences';
import { yurtdisiToplami } from '../lib/yurtdisi-katalogu.mjs';
import { MobilIlanGirisi, MobilIlanSeridi } from './MobilIlanUstu';
import { basvurulduMu } from '../lib/ilan-kart-etiketleri.mjs';
import { useDisBasvurular } from '../lib/dis-basvurular';
import { gecmistekiSuzgecler, saklananSuzgecleriAl, suzgecleriGecmiseYaz, suzgecleriSakla } from '../lib/suzgec-donusu.mjs';
import { fetchOnayliSirketler } from '../lib/queries/anasayfa';
import { ListingLogo } from './ListingLogo';
import { listingSlug } from '../lib/slug';
import { tarihMetni as sayacTarihi } from '../lib/site-sayaclari.mjs';
import { donukKure, kureDokunusu, kureSayisi } from '../lib/kure-donusu.mjs';
import { ILAN_KAYNAGI_PARCALI } from '../lib/urun-metni';
import { ListingCountrySelector } from './ListingCountrySelector';
import { gosterilecekIlanSayisi } from '../lib/ilan-sayisi.mjs';
import {
  SIRALAMA_SECENEKLERI,
  VARSAYILAN_SIRALAMA,
  ilanKarsilastirici,
  siralamaDegeri,
  tamKatalogGerekir,
  type SiralamaDegeri,
} from '../lib/ilan-siralama.mjs';
import { guvenSatiri } from '../lib/guven-satiri.mjs';
import { ANA_SAYFA_H1 } from '../lib/seo/staj-ilanlari-basligi.mjs';
import { LISTE_BASLIGI, LISTE_BASLIGI_NOTU, LISTE_BASLIGI_YAZISI, LISTE_BLOGU, YUZEY } from '../ui/tokens';
import { ANASAYFA_FOTOGRAFI } from '../lib/lcp-gorselleri.mjs';
import { SON_BASVURU_SECENEKLERI, bolgeSayilari, oneCikanSirketler, sonBasvuruUyuyorMu, yaklasanSonBasvurular } from '../lib/ilanlar-yan-sutun.mjs';

/**
 * İlanın listeye eklenme zamanı (ms).
 *
 * `postedAt`, veritabanında `posted_at ?? created_at` olarak eşleniyor:
 * şirket kendi ilanını girdiyse yayın tarihi, biz topladıysak sisteme
 * eklendiği an. Bilinmeyen veya bozuk tarihler sıralamanın sonuna düşsün
 * diye 0 dönüyor — NaN ile karşılaştırma sıralamayı tamamen bozardı.
 */
function eklenmeZamani(deger: string | null | undefined): number {
  if (!deger) return 0;
  const ms = new Date(deger).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Filtre panelindeki tek bir blok: baslik + icerik.
 *
 * Kariyer.net'in soldaki panelinde her olcut kendi basligiyla ayri bir
 * bolumde duruyor. Ayni yapiyi kuruyoruz: kisi aradigi olcutu basligindan
 * buluyor, secenekleri tek tek okumak zorunda kalmiyor.
 */
const FiltreBlogu: React.FC<{
  baslik: string;
  children: React.ReactNode;
  /*
    MASAÜSTÜ GÖRÜNÜMÜ (10 Ekim 2026, referans tasarım)

    Geniş ekranda her blok ikonlu bir başlık ve aç/kapa oku taşıyor;
    kapalı blokta içerik gizleniyor. TELEFON OLDUĞU GİBİ: başlık eski
    büyük harfli satır, içerik her zaman açık. Masaüstü başlığı `hidden
    lg:flex`, telefon başlığı `lg:hidden`; kapalılık da yalnız `lg:hidden`
    olarak uygulanıyor — telefonda hiçbir blok kapanmıyor.

    Seçimi olan blok açık başlıyor: kapalı bir başlığın arkasında süzgeç
    açık kalsaydı, kişi listenin neden daraldığını göremezdi.
  */
  ikon?: React.ReactNode;
  /** Masaüstündeki başlık; verilmezse `baslik`. */
  masaustuBaslik?: string;
  varsayilanAcik?: boolean;
  /*
    Masaüstü sırası (17 Aralık 2026 tasarımı: İlan Türü, Alan, Lokasyon
    üstte). Yalnız `lg:order` sınıfı alıyor; telefondaki sıra değişmiyor.
  */
  sinif?: string;
}> = ({ baslik, children, ikon, masaustuBaslik, varsayilanAcik = true, sinif }) => {
  const [acik, setAcik] = React.useState(varsayilanAcik);
  const govdeKimligi = React.useId();
  return (
    <div className={`px-4 py-3.5 space-y-2 lg:border-b lg:border-gray-100 lg:px-5 lg:py-3${sinif ? ` ${sinif}` : ''}`}>
      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 lg:hidden">{baslik}</h3>
      <h3 className="hidden lg:block">
        <button
          type="button"
          onClick={() => setAcik((o) => !o)}
          aria-expanded={acik}
          aria-controls={govdeKimligi}
          className="flex w-full min-h-10 items-center gap-3 text-left cursor-pointer"
        >
          {ikon && <span className="text-gray-700 [&>svg]:h-5 [&>svg]:w-5">{ikon}</span>}
          <span className="flex-1 text-[15px] font-bold text-gray-900">{masaustuBaslik ?? baslik}</span>
          <ChevronDown
            aria-hidden
            className={`h-4 w-4 text-gray-500 transition-transform ${acik ? 'rotate-180' : ''}`}
          />
        </button>
      </h3>
      {/* `space-y-2` gövdede de: çocuklar eskiden doğrudan bloğun içindeydi; telefondaki aralık aynı kalıyor. */}
      <div id={govdeKimligi} className={acik ? 'space-y-2' : 'space-y-2 lg:hidden'}>
        {children}
      </div>
    </div>
  );
};

/**
 * Filtre secenegi: onay kutusu veya radyo, yaninda ilan sayisi.
 *
 * Sayi bilerek var: "Uzaktan" secenegi tek basina kac ilan oldugunu
 * soylemiyor, "Uzaktan 2" soyluyor. Sifir ilanli secenek zaten cizilmiyor;
 * secince bos liste veren bir dugme kullaniciyi yaniltiyor.
 */
const SecenekSatiri: React.FC<{
  tip: 'checkbox' | 'radio';
  etiket: string;
  adet?: number;
  secili: boolean;
  onChange: () => void;
  /*
    Uzun etiket kırpılmasın, alt satıra geçsin. Alan adları sabit ve
    uzun ("Medya, İletişim ve Yaratıcı Endüstriler"): 1280 pikselde
    277 piksellik blokta kırpıldığı ölçüldü ve kırpılan ad yalnız
    `title` ile okunuyordu — dokunmatik ekranda hiç. Diğer bloklarda
    (şirket adları dahil) davranış değişmedi.
  */
  satirKir?: boolean;
  /** Masaüstündeki ad (16 Aralık 2026 tasarımı: "İş yerinde" yerine "Ofiste"); verilmezse `etiket`. */
  masaustuEtiket?: string;
}> = ({ tip, etiket, adet, secili, onChange, satirKir = false, masaustuEtiket }) => (
  /*
    `min-h-11`: satırın tamamı etiket, yani dokunma hedefi satırın kendisi.
    Yalnız `py-1.5` ile satır 32 piksel kalıyordu (20 px satır yüksekliği
    + 12 px dolgu); sitenin dokunma hedefi alt sınırı 44 piksel.
  */
  <label className="flex min-h-11 items-center gap-2.5 py-1.5 cursor-pointer select-none group lg:min-h-9 lg:py-1">
    <input
      type={tip}
      checked={secili}
      onChange={onChange}
      className={`w-4 h-4 shrink-0 border-gray-300 text-blue-600 focus:ring-blue-500/30 cursor-pointer ${
        tip === 'checkbox' ? 'rounded' : 'rounded-full'
      }`}
    />
    <span
      className={`min-w-0 flex-1 text-sm transition-colors ${satirKir ? 'leading-snug' : 'truncate'} ${
        secili ? 'font-semibold text-gray-900' : 'text-gray-700 group-hover:text-gray-900'
      }`}
      title={satirKir ? undefined : etiket}
    >
      {masaustuEtiket ? (
        <>
          <span className="lg:hidden">{etiket}</span>
          <span className="hidden lg:inline">{masaustuEtiket}</span>
        </>
      ) : (
        etiket
      )}
    </span>
    {adet !== undefined && (
      <span className="text-xs text-gray-600 tabular-nums shrink-0">{adet}</span>
    )}
  </label>
);

interface MatchedInternshipsViewProps {
  /** Giriş yapılmamışsa null; o durumda uyum hesaplanmaz. */
  student: StudentProfile | null;
  allListings: InternshipListing[];
  applications: ApplicationRecord[];
  subTab?: string;
  onSubTabChange?: (subTab: string) => void;
  onViewDetails: (listing: InternshipListing, match: MatchBreakdown) => void;
  onQuickApply: (listing: InternshipListing, match: MatchBreakdown) => void;
  /* Görüntüleyenin üyesi olduğu şirket; kendi ilanında başvuru çizilmiyor. */
  kendiSirketId?: string | null;
  /** Profil sekmesine geçiş. Verilmezse profil çubuğu bir şey yapmaz. */
  onGoToProfile?: () => void;
  /** Profil fotoğrafı var mı (sosyal profil yolu ya da eski adres) — yüzde profil ekranıyla aynı olsun. */
  fotografVar?: boolean;
  /** CV oluşturma akışını açar (App'teki `CvOlusturucu`). */
  onCvOlustur?: () => void;
  /** Giriş penceresini açar; misafirin kaydet düğmesi buraya bağlanıyor. */
  /*
    Niyet parametresi isteğe bağlı: kaydet düğmesi niyetsiz çağırıyor,
    başvuru düğmesi hangi ilandan başlandığını taşıyor (lib/basvuru-niyeti).
  */
  onRequireLogin?: (niyet?: {
    tur: 'dis' | 'ic';
    ilanId: string;
    yol: string;
    disAdres?: string;
    baslik?: string;
  }) => void;
  /**
   * Disaridan gelen arama terimi.
   *
   * Bolum sayfalari ("Makine muhendisligi staj ilanlarina bak") kisiyi
   * listeye o bolumun kelimesiyle getiriyor. Yoksa bos listeye dusuyor ve
   * okudugu seyin karsiligini goremiyor.
   */
  searchQuery: string;
  onSearchChange: (q: string) => void;
  /** Sıfır sonuç ekranındaki yönlendirmeler için; verilmezse o düğmeler çizilmiyor. */
  onNavigate?: (yol: string) => void;
  countrySelection?: string;
  countryFacets?: Array<{code:string;count:number}>;
  /*
    Alan × tür dağılımı (`facets.alanlar`, `alan` = sectors.id). Verilmezse alan
    bloğu çizilmiyor: eski açılış tohumunda yok ve sayısız seçenek ya da
    istemcinin eksik sayımı yanlış bir sayı olurdu.
  */
  alanFacets?: Array<{ alan: string; tip: string; count: number }>;
  /** Katalogun tür dağılımı (tüm sayfalar); görünür sayının kaynağı. */
  tipFacets?: Array<{ tip: string; count: number }>;
  onCountryChange?: (country: string, secenek?: { yurtdisi?: boolean }) => void;
  /* "Bu aramayı kaydet" için: toast ve giriş kapısı çağıranda. */
  onToast?: (mesaj: string) => void;
  onAramaKaydetGirisi?: () => void;
  catalogTotal?: number;
  /*
    Sunucudan gelen şirket ve şehir toplamları. İstemci bunları
    hesaplayamıyor: elinde yalnız yüklenmiş sayfa var (bkz. sağ sütun).
  */
  catalogCompanyTotal?: number;
  catalogCityTotal?: number;
  catalogVerifiedTotal?: number;
  catalogLastVerifiedAt?: string | null;
  /** Katalogun il dağılımı (tüm sayfalar, sunucuda). 81 ilin hangisinde ilan olmadığını bununla biliyoruz. */
  ilFacets?: Array<{ il: string; count: number }>;
  hasMoreCountriesPage?: boolean;
  /** Son devam sayfası okunamadı; boş liste yerine "tekrar dene" yazılıyor. */
  devamHatasi?: boolean;
  /** `country=all` kataloğunun bütün sayfaları yüklü. */
  tumKatalogElde?: boolean;
  /** Yurtdışı ilanlarının tamamı, tek seferde (lib/yurtdisi-katalogu). */
  yurtdisiKatalogu?: YurtdisiKatalogu;
  onYurtdisiGerekli?: () => void;
  onLoadMoreCountriesPage?: ()=>void;
  /**
   * SAYFANIN H1'İ VE KISA GİRİŞİ (14 Ekim 2026)
   *
   * Aynı liste iki adreste çiziliyor: `/` (marka sayfası, "Staj aramaya
   * buradan başla.") ve `/staj-ilanlari` ("staj ilanları" arama niyetinin
   * sayfası, "Güncel Staj İlanları"). Liste, süzgeçler ve kartlar aynı;
   * yalnız başlık ve giriş cümlesi adresin konusunu söylüyor. Verilmezse
   * ana sayfanın metni.
   */
  giris?: { baslik: string; aciklama: string; kisa: string };
  /**
   * İLK KARTLARIN ARDINDAKİ İÇERİK (15 Ekim 2026)
   *
   * Ana sayfanın ilk HTML'i ilk ANASAYFA_ILK_KART kartı yazıp "Tüm staj
   * ilanları → · İstanbul staj ilanları →" satırını hemen ardına koyuyor.
   * Uygulama satırı listenin sonunda çiziyordu; artık aynı sıradaki kartın
   * ardında (liste daha kısaysa son kartın ardında). Kartlar, sıra ve
   * süzgeçler değişmiyor. Verilmezse hiçbir şey eklenmiyor (/staj-ilanlari).
   */
  ilkKartlarSonrasi?: React.ReactNode;
  /** İlk kartlardan ÖNCE (ana sayfa: sayaç satırı + arama formu). */
  ilkKartlarOncesi?: React.ReactNode;
  /** Ana sayfadaki "N açık ilan · Son kontrol" kartının tarihi (katalogdan). */
  sonKontrolTarihi?: string | null;
  /**
   * Şirket başına en fazla kaç kart (ana sayfa: 2; lib/anasayfa-arama).
   * Şirket süzgeci seçiliyken uygulanmıyor. Sıra değişmiyor.
   */
  sirketBasinaEnFazla?: number;
}

/** "Sana Uygun" / "Senin İçin" süzgecinin etkin filtre adı. */
const UYGUN_ETIKETI = 'Sana uygun';

/**
 * Liste beklenirken kart biçimli iskelet: gelen kartlarla aynı kap ve
 * aralık, liste gelince ekran zıplamasın. Durum metni görünür; yalnız gri
 * kutular "boş" ile "bekleniyor"u ayırt ettirmiyor.
 */
const IlanKartIskeleti: React.FC<{ metin: string }> = ({ metin }) => (
  <div data-ilan-iskeleti>
    <p role="status" className="pb-2 text-center text-[13px] text-gray-600">{metin}</p>
    <div aria-hidden className="flex flex-col gap-2.5 sm:gap-3 lg:gap-2.5">
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="flex h-32 animate-pulse items-start gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 motion-reduce:animate-none">
          <div className="h-14 w-14 shrink-0 rounded-xl bg-gray-100" />
          <div className="min-w-0 flex-1 space-y-2.5 pt-1">
            <div className="h-4 w-4/5 rounded bg-gray-100" />
            <div className="h-3 w-1/2 rounded bg-gray-100" />
            <div className="h-3 w-2/5 rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const MatchedInternshipsView: React.FC<MatchedInternshipsViewProps> = ({
  student,
  fotografVar,
  allListings: gelenIlanlar,
  applications,
  subTab = 'all',
  onSubTabChange,
  onViewDetails: ilaniAc,
  onQuickApply,
  kendiSirketId,
  onGoToProfile,
  onCvOlustur,
  onRequireLogin,
  searchQuery,
  onSearchChange,
  onNavigate,
  countrySelection='all',
  countryFacets=[],
  alanFacets,
  tipFacets,
  onCountryChange,
  onToast,
  onAramaKaydetGirisi,
  catalogTotal,
  catalogCompanyTotal,
  catalogCityTotal,
  catalogVerifiedTotal,
  catalogLastVerifiedAt,
  hasMoreCountriesPage: katalogDevami=false,
  devamHatasi=false,
  tumKatalogElde=false,
  yurtdisiKatalogu,
  onYurtdisiGerekli,
  onLoadMoreCountriesPage,
  giris,
  ilkKartlarSonrasi: ilkKartlarSonrasiOgesi,
  ilkKartlarOncesi,
  sonKontrolTarihi = null,
  sirketBasinaEnFazla,
  ilFacets,
}) => {

  /*
    KAYDEDİLEN İLANLAR

    "Kaydet" ile "Başvurdum" ayrı tutuluyor: biri ilgi, diğeri tamamlanmış
    bir eylem. Kayıtlar sunucuda (saved_listings), çünkü öğrenci telefonda
    kaydedip bilgisayarda bakabilmeli.

    Giriş yapılmamışsa düğme hiç çizilmiyor — kaydedilen bir şeyin kaybolması
    kaydetmemekten kötü.
  */
  /*
    İŞVEREN ÖLÇÜMÜ — TEK TOPLU İSTEK, PAYLAŞILAN ÖNBELLEK

    Boş sonuç ekranı ancak filtre hiçbir ilana uymadığında çiziliyor,
    ama kanca burada koşuyor: liste dolu da olsa istek bir kez çıkıyor
    ve önbellek dizin sayfasıyla paylaşılıyor.
  */
  const isverenDizini = useIsverenDizini();
  const [kayitliIlanlar, setKayitliIlanlar] = React.useState<Set<string>>(new Set());
  /* "Okunamadı" ile "hiç kayıt yok" ayrı cümleler; boş küme ikisini ayırt etmiyor. */
  const [kayitDurumu, setKayitDurumu] = React.useState<'okunuyor' | 'hazir' | 'hata'>('okunuyor');
  const [kayitDenemesi, setKayitDenemesi] = React.useState(0);

  /* Üye girişi kapalıyken kayıt bu cihazda (lib/cihaz-kayitlari). */
  const kayitSahibi = student?.id ?? CIHAZ_SAHIBI;
  React.useEffect(() => {
    if (!kayitSahibi) {
      setKayitliIlanlar(new Set());
      setKayitDurumu('hazir');
      return;
    }
    let iptal = false;
    setKayitDurumu('okunuyor');
    void fetchSavedListingIds(kayitSahibi)
      .then((idler) => {
        if (iptal) return;
        setKayitliIlanlar(new Set(idler));
        setKayitDurumu('hazir');
      })
      .catch(() => {
        /* Kayıt listesi okunamazsa liste yine çalışsın; düğme boş durumda kalır. */
        if (!iptal) setKayitDurumu('hata');
      });
    return () => {
      iptal = true;
    };
  }, [kayitSahibi, kayitDenemesi]);

  const kaydiDegistir = React.useCallback(
    (ilanId: string) => {
      if (!kayitSahibi) return;
      const kayitliydi = kayitliIlanlar.has(ilanId);

      /* Önce arayüz: tıklama anında geri bildirim olsun, ağ beklenmesin. */
      setKayitliIlanlar((onceki) => {
        const yeni = new Set(onceki);
        if (kayitliydi) yeni.delete(ilanId);
        else yeni.add(ilanId);
        return yeni;
      });

      void toggleSavedListing(kayitSahibi, ilanId, kayitliydi).catch(() => {
        /* Sunucu kabul etmediyse arayüz gerçeğe dönsün. */
        setKayitliIlanlar((onceki) => {
          const yeni = new Set(onceki);
          if (kayitliydi) yeni.add(ilanId);
          else yeni.delete(ilanId);
          return yeni;
        });
      });
    },
    [kayitSahibi, kayitliIlanlar],
  );

  /*
    ARAMA KUTUSU ARTIK ÜST ÇUBUKTA

    Kutu bu bileşenin içindeydi ve durumu da burada tutuluyordu. Üst çubuğa
    taşınınca iki yerden yazılabilir hâle geldi (geniş ekranda başlık,
    mobilde sütun), o yüzden durum yukarı — App'e — taşındı. Burası artık
    yalnızca okuyor ve değişikliği yukarı bildiriyor.
  */
  const setSearchQuery = onSearchChange;
  /*
    ADRESTEN AÇILIŞ (30 Kasım 2026): ana sayfanın JavaScript'siz arama
    formu /staj-ilanlari'ye `city`, `zorunlu`, `gonullu`, `bolum`, `donem`
    ile geliyor. Ayrıştırma kayıtlı aramanın sözleşmesi (adresTenFiltreler);
    burada yalnız açılış değeri olarak okunuyor.
  */
  const adrestekiFiltre = useMemo(
    () => (typeof window === 'undefined' ? null : adresTenFiltreler(window.location.search)),
    [],
  );
  /* İlandan geri dönülünce listenin kendi geçmiş kaydındaki seçimler; adresten yeni oldukları için önce. */
  const [gecmisten] = useState(() => gecmistekiSuzgecler());
  const [selectedCity, setSelectedCity] = useState<string>(() =>
    gecmisten.selectedCity ??
    (adrestekiFiltre && adrestekiFiltre.city && adrestekiFiltre.city !== 'all' ? adrestekiFiltre.city : 'all'),
  );
  const [onlyVoluntary, setOnlyVoluntary] = useState<boolean>(() => gecmisten.onlyVoluntary ?? adrestekiFiltre?.voluntary === true);
  /* Dönem yalnız kaynakta açıkça yazıyor ve hâlâ açıksa süzülebiliyor (lib/staj-turu acikDonem). */
  const [donem, setDonem] = useState<string>(() =>
    gecmisten.donem ?? (typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('donem') ?? '').trim()),
  );
  /*
    Calisma tercihi COKLU secim oldu.

    Onceden tek secimli bir sirayd: "Uzaktan" secince ofis ilanlarini
    goremiyordun, ikisini birden gormek icin "Tumu"ne donmen gerekiyordu.
    Oysa "uzaktan VEYA hibrit olsun, ofise gitmeyeyim" gercek bir istek.
    Bos dizi = hicbir sinirlama.
  */
  const [workTypes, setWorkTypes] = useState<string[]>(gecmisten.workTypes ?? []);

  /*
    YURTDIŞI — ÜLKESİ BİLİNEN VE TÜRKİYE OLMAYAN İLANLAR

    Sunucu kataloğu ülke kodu (`TR`, `DE`…), `all` ya da `remote` ile
    seçiliyor; "Türkiye dışı" diye bir seçenek yok. Küre şeridindeki
    Yurtdışı bu yüzden `all` kataloğunu istiyor ve listede ülkesi bilinen,
    `TR` olmayan ilanları bırakıyor. Ülkesi BOŞ olan ilan buraya da
    Türkiye'ye de girmiyor: tahmin edilmiyor.
  */
  /*
    SEÇİM ADRESTE (`?bolge=yurtdisi`), BİLEŞENDE DEĞİL

    Katalog ülkesi değişince liste yeniden yükleniyor ve bu görünüm
    yeniden kuruluyor; yalnız bileşen durumunda tutulan seçim o anda
    kayboluyordu (ölçüldü: Yurtdışı'na basınca "Tümü" seçili kalıyordu).
    Adreste durunca yeniden kurulumda okunuyor, paylaşılan bağlantıda ve
    geri tuşunda da doğru bölge açılıyor.
  */
  const yurtdisiAdreste = () =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('bolge') === 'yurtdisi';
  const [yurtdisiSecili, setYurtdisiDurumu] = useState(yurtdisiAdreste);
  const setYurtdisiSecili = (acik: boolean) => {
    const params = new URLSearchParams(window.location.search);
    if (acik) params.set('bolge', 'yurtdisi');
    else params.delete('bolge');
    const sorgu = params.toString();
    window.history.replaceState(window.history.state, '', ayniKokenAdresi(`${window.location.pathname}${sorgu ? `?${sorgu}` : ''}`));
    setYurtdisiDurumu(acik);
  };
  useEffect(() => {
    const oku = () => setYurtdisiDurumu(yurtdisiAdreste());
    window.addEventListener('popstate', oku);
    return () => window.removeEventListener('popstate', oku);
  }, []);
  /*
    YURTDIŞI AYRI OKUNUYOR, TEK SEFERDE YAZILIYOR (28 Aralık 2026)

    Bütün katalog sırayla yüklenip süzülüyordu: ilanlar parça parça
    geliyor, sayı 3'ten 115'e tırmanıyor, arada "açık ilan yok" çıkıyordu
    (kullanıcı bildirdi). Artık TR dışı ülkeler aynı anda okunuyor
    (lib/yurtdisi-katalogu); hepsi gelene kadar `hasMoreCountriesPage`
    doğru ve iskelet çiziliyor.
  */
  const yurtdisiToplu = yurtdisiSecili && countrySelection === 'all' && !tumKatalogElde && yurtdisiKatalogu !== undefined;
  const yurtdisiBekleniyor = yurtdisiToplu && yurtdisiKatalogu?.durum !== 'hazir';
  const allListings = yurtdisiToplu ? yurtdisiKatalogu.ilanlar : gelenIlanlar;
  const hasMoreCountriesPage = yurtdisiToplu ? yurtdisiBekleniyor : katalogDevami;
  const okumaHatasi = yurtdisiToplu ? yurtdisiKatalogu.durum === 'hata' : devamHatasi;
  useEffect(() => {
    if (yurtdisiToplu) onYurtdisiGerekli?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yurtdisiToplu]);

  /** Tarih araligi: ilanin eklenme zamanina gore. */
  const [dateRange, setDateRange] = useState<'all' | '1' | '3' | '7' | '30'>(gecmisten.dateRange ?? 'all');
  /*
    SON BAŞVURU TARİHİ (22 Aralık 2026, /staj-ilanlari masaüstü): ilanın
    `applicationDeadline` alanından, istemcide. Seçici yalnız geniş ekranda;
    orada katalog zaten tamamen yükleniyor, yeni bir sunucu sorgusu yok.
  */
  const [sonBasvuruSecimi, setSonBasvuruSecimi] = useState<'all' | '7' | '30' | 'yok'>(gecmisten.sonBasvuruSecimi ?? 'all');

  /** Secili sirketler. Bos dizi = hepsi. */
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>(gecmisten.selectedCompanies ?? []);
  const [companySearch, setCompanySearch] = useState('');

  /*
    ALAN SÜZGECİ — sitenin 24 alanı (`sectors`), ilanın `alanIdleri`si

    Seçili alanlar `sectors.id` olarak tutuluyor; ilan tarafı da id
    taşıyor ve karşılaştırma ad üzerinden yapılmıyor (ad değişirse süzgeç
    sessizce boşalırdı). Boş dizi = süzgeç yok.

    ADRESE YAZILMIYOR: bu paneldeki süzgeçlerin hiçbiri (şehir, çalışma
    tercihi, tür, tarih, şirket) adrese yazılmıyor; adreste yalnız küre
    şeridinin bölgesi ve dışarıdan gelen `?bolum=` var. Tek başına alanı
    adrese yazmak panelde iki ayrı davranış demekti.
  */
  const [seciliAlanlar, setSeciliAlanlar] = useState<string[]>(gecmisten.seciliAlanlar ?? []);
  /*
    Alan ADLARI ayrı bir istekle geliyor: ilan yalnız id taşıyor. Gelene
    kadar ya da istek düşerse `null` kalıyor ve blok hiç çizilmiyor —
    adı bilinmeyen bir seçenek ya da "0 alan" yazmak yerine. Süzgecin
    geri kalanı bu istekten bağımsız çalışıyor.
  */
  const [alanAdlari, setAlanAdlari] = useState<SosyalSektor[] | null>(null);
  useEffect(() => {
    let iptal = false;
    sektorleriGetir()
      .then((liste) => {
        if (!iptal) setAlanAdlari(liste);
      })
      .catch(() => {
        if (!iptal) setAlanAdlari(null);
      });
    return () => {
      iptal = true;
    };
  }, []);

  /**
   * Filtre paneli MOBİLDE kapalı başlıyor.
   *
   * Telefonda panel tüm ekranı kaplıyordu: konum, çalışma tercihi, tarih ve
   * sekiz şirket alt alta dizilince ilanlar ancak iki ekran aşağıda
   * başlıyordu. Oysa telefonu açan kişi önce ilan görmek istiyor.
   *
   * Geniş ekranda bu değerin bir etkisi yok: orada panel `lg:block` ile
   * her zaman açık, sol sütunda zaten yeri var.
   */
  const [filtreAcik, setFiltreAcik] = useState<boolean>(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('suzgec') === '1',
  );
  /*
    `?suzgec=1` (ana sayfa arama kutusunun süzgeç düğmesi) yalnız İLK açılışı
    belirliyor. Panel kapanınca adresten siliniyor; kalsaydı geri ve yenile
    paneli, kullanıcı kapattığı hâlde yeniden açardı. replaceState: kapatma
    yeni bir geçmiş adımı değil.
  */
  useEffect(() => {
    if (filtreAcik || typeof window === 'undefined') return;
    const adres = new URL(window.location.href);
    if (!adres.searchParams.has('suzgec')) return;
    adres.searchParams.delete('suzgec');
    window.history.replaceState(window.history.state, '', adres.href);
  }, [filtreAcik]);
  /*
    SÜZGEÇ PANELİ GÖRÜNÜRKEN KATALOĞUN TAMAMI (30 Kasım 2026)
    Ana sayfanın formu panele taşındı. Panelin Dönem ve "zorunlu/gönüllü
    staja uygun" seçenekleri yüklenen ilanlardan sayılıyor; yalnız ilk
    sayfa elde iken ikinci sayfadaki dönem "kaynakta yok" görünüyordu.
    Panel açıkken (geniş ekranda her zaman açık) kalan sayfalar isteniyor.
  */
  const [genisEkran, setGenisEkran] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const m = window.matchMedia('(min-width: 1024px)');
    const degisti = () => setGenisEkran(m.matches);
    m.addEventListener('change', degisti);
    return () => m.removeEventListener('change', degisti);
  }, []);
  /* Sağda seçili ilan (IlanYanAyrinti) ancak bu genişlikte sığıyor: 240 + 430 + en az ~490 px. */
  const cokGenisEkran = useCokGenisEkran();
  const panelGorunur = filtreAcik || genisEkran;
  const [onlyMandatory, setOnlyMandatory] = useState<boolean>(() => gecmisten.onlyMandatory ?? adrestekiFiltre?.mandatory === true);
  const [onlyPaid, setOnlyPaid] = useState<boolean>(gecmisten.onlyPaid ?? false);
  /*
    İLAN TÜRÜ SÜZGECİ — VARSAYILAN SEÇİM YOK

    Kullanıcı kararı (26 Eylül 2026): liste her türü gösteriyor, öğrenci
    isterse "Staj türü"nden kendisi daraltıyor. Önce (21 Eylül kararı)
    `staj` ve `uzun_donem` önceden işaretliydi; MT, trainee, erken
    kariyer ve sınıflandırılmamış ilanlar varsayılan listeye girmiyor,
    ilan sayısı olduğundan az görünüyordu.

    Seçim artık gerçek bir süzgeç: etkin süzgeç çiplerinde görünüyor ve
    "Filtreleri temizle" onu da sıfırlıyor. Türler kartta ve süzgeçte
    kendi adıyla ("Yönetici adayı (MT)", "Sınıflandırılmadı"); kanıtsız
    kayda "staj" denmiyor.
  */
  const [ilanTipleri, setIlanTipleri] = useState<string[]>(gecmisten.ilanTipleri ?? []);
  const [minMatchScore, setMinMatchScore] = useState<number>(gecmisten.minMatchScore ?? 0);
  /*
    SIRALAMA (1 Kasım 2026): listenin üstündeki seçici; dört seçenek,
    varsayılan "En yeni". Kurallar lib/ilan-siralama.mjs'te.

    Eskiden on üç değerli bir durumdu ama 26 Eylül'de menü kalktığından
    beri hiçbir yerden değiştirilemiyordu; liste fiilen hep "eşleşme +
    döndürme" sırasındaydı. Yeni varsayılan sunucu kataloğunun kendi
    sırası (posted_at, en yeni önce), ön render ile de aynı.

    Durum yalnız bileşende: adrese yazılmıyor. `?siralama=` gibi bir
    parametre aynı ilan kümesini başka adreslerde yeniden üretip
    dizinlenebilir kopya sayfalar açardı; canonical ve süzgeç adresleri
    olduğu gibi kalıyor.
  */
  const [sortBy, setSortBy] = useState<SiralamaDegeri>(gecmisten.sortBy ?? VARSAYILAN_SIRALAMA);
  const siralamaCubuguRef = useRef<HTMLDivElement>(null);
  /*
    Sıralama değişince listenin başına: kişi aşağıdaysa yeni sıranın
    ilk kartını görmeli. Hedef şerit (seçici onun içinde); şerit zaten
    görünürse kaydırılmıyor (ekran sıçramasın). İstek yok, sayfa
    yenilenmiyor; yalnız durum değişiyor.
  */
  const siralamaDegistir = (deger: string) => {
    setSortBy(siralamaDegeri(deger));
    const cubuk = siralamaCubuguRef.current;
    if (cubuk && cubuk.getBoundingClientRect().top < 0) cubuk.scrollIntoView({ block: 'start' });
  };

  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  /*
    Kategori sekmeleri.

    Üç sekme buradan çıkarıldı çünkü hemen altlarındaki denetimlerin birebir
    kopyasıydılar:

      "Uzaktan & Hibrit"    →  ÇALIŞMA satırı (Uzaktan / Hibrit / Ofis)
      "Zorunlu Staj (SGK)"  →  Zorunlu Staj kutucuğu
      "Maaşlı / Burslu"     →  Ücretli kutucuğu

    Aynı filtreyi iki ayrı yerde sunmak kullanıcıya ikisinin farklı şeyler
    olduğunu düşündürüyor; üstelik ÇALIŞMA satırı daha hassas (Uzaktan ile
    Hibrit'i ayırabiliyor). Kalanlar gerçekten başka bir şey süzüyor.
  */
  const allListingCategories = [
    { id: 'all', label: 'Tüm İlanlar' },
    /*
      Kaydettiklerim yalnızca giriş yapılmışsa görünüyor: kaydetme sunucuda
      tutuluyor ve giriş yapılmadan zaten kaydedilemiyor. Boş bir sekme
      göstermek, çalışmayan bir özellik göstermek olurdu.
    */
    ...(student?.id ? [{ id: 'kaydettiklerim', label: 'Kaydettiklerim' }] : []),
    { id: 'high_match', label: 'Sana En Uygun (%80+)' },
    { id: 'public_sector', label: 'Kamu Stajları' },
  ];

  /**
   * Kategori filtresi. Hem listeyi süzmek hem de her sekmenin kaç ilan
   * içerdiğini saymak için kullanılıyor — ikisi ayrı yazılsaydı sayı ile
   * sonuç birbirini tutmayabilirdi.
   */
  function matchesCategory(
    listing: InternshipListing,
    match: MatchBreakdown,
    categoryId?: string
  ): boolean {
    switch (categoryId) {
      case 'kaydettiklerim':
        return kayitliIlanlar.has(listing.id);
      case 'high_match':
        return match.overallScore >= 80;
      case 'public_sector':
        return (
          listing.category === 'public_sector' ||
          listing.companyIndustry.toLowerCase().includes('kamu') ||
          listing.companyIndustry.toLowerCase().includes('ulusal') ||
          listing.companyIndustry.toLowerCase().includes('bakanlık') ||
          listing.title.toLowerCase().includes('ulusal staj') ||
          listing.companyName.toLowerCase().includes('bakanlığı') ||
          listing.companyName.toLowerCase().includes('cumhurbaşkanlığı')
        );
      default:
        /*
          Bilinmeyen bir sekme değeri geldiğinde süzme yapılmıyor. `subTab`
          sekmeler arasında ortak bir durum: kullanıcı Yetenekler sekmesinde
          bir kategori seçip İlanlar'a dönerse buraya oradaki değer geliyor.
          Böyle bir durumda listeyi boşaltmak yerine hepsini göstermek doğru.
        */
        return true;
    }
  }

  const checkCategoryScroll = () => {
    const el = categoryScrollRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 10);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
    }
  };

  useEffect(() => {
    checkCategoryScroll();
    window.addEventListener('resize', checkCategoryScroll);
    return () => window.removeEventListener('resize', checkCategoryScroll);
  }, []);

  const scrollCategory = (amount: number) => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
      setTimeout(checkCategoryScroll, 200);
    }
  };

  // Compute all matches
  const matchedData = useMemo(() => {
    return allListings.map((listing) => {
      const match = calculateInternshipMatch(student, listing);
      const hasApplied = applications.some((app) => app.listingId === listing.id);
      return {
        listing,
        match,
        hasApplied,
      };
    });
  }, [student, allListings, applications]);

  /*
    "SANA UYGUN" HAPI (22 Aralık 2026, /staj-ilanlari masaüstü): listeyi
    yerinde süzüyor. Ölçü ana sayfadaki "Senin İçin" ile aynı
    (lib/senin-icin): bölüme ya da şehre uyan ilan; oradaki "geri kalan en
    yeniler" doldurması burada yok, süzgeçte uymayan ilan olmaz.
    `uygunluk` null: profilde ne bölüm ne şehir var, uygunluk söylenemiyor.
    Yalnız girişli öğrenciye; çıkış yapılınca seçim kendiliğinden düşüyor.
  */
  const [uygunSecili, setUygunSecili] = useState<boolean>(gecmisten.uygunSecili ?? false);

  const gecmiseYaz = () =>
    suzgecleriGecmiseYaz({
      selectedCity, workTypes, dateRange, sonBasvuruSecimi, selectedCompanies, seciliAlanlar, ilanTipleri,
      onlyMandatory, onlyVoluntary, donem, onlyPaid, minMatchScore, sortBy, uygunSecili,
    });
  useEffect(
    gecmiseYaz,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedCity, workTypes, dateRange, sonBasvuruSecimi, selectedCompanies, seciliAlanlar, ilanTipleri,
      onlyMandatory, onlyVoluntary, donem, onlyPaid, minMatchScore, sortBy, uygunSecili],
  );
  /* Aynı sayfadayken menüden açılan yeni kayıt boş olabilir; ilana geçmeden bir kez daha yazılıyor. */
  const onViewDetails: typeof ilaniAc = (ilan, eslesme) => {
    gecmiseYaz();
    ilaniAc(ilan, eslesme);
  };
  const uygunHapiVar = Boolean(giris && student?.id && !kendiSirketId);
  const uygunAcik = uygunHapiVar && uygunSecili;
  const uygunluk = useMemo(() => {
    const olc = uygunHapiVar ? uygunlukOlcer(student) : null;
    if (!olc) return null;
    const harita = new Map<string, { kademe: number; skor: number }>();
    for (const { listing } of matchedData) {
      const olcum = olc(listing);
      if (olcum && olcum.kademe < 3) harita.set(String(listing.id), olcum);
    }
    return harita;
  }, [uygunHapiVar, student, matchedData]);

  /**
   * Sekmeleri sayılarıyla göster ve boş olanları gizle.
   *
   * Tıklayınca boş sonuç veren bir sekme, az ilan görmekten daha çok güven
   * kaybettirir. Kaynak sayısı arttıkça bu sekmeler kendiliğinden geri gelir.
   * Seçili sekme boşalsa bile gizlenmiyor — yoksa kullanıcı filtreyi
   * temizleyemeden sekme kaybolurdu.
   */
  const listingCategories = useMemo(() => {
    return allListingCategories
      .map((cat) => ({
        ...cat,
        count:
          cat.id === 'all'
            ? matchedData.length
            : matchedData.filter(({ listing, match }) => matchesCategory(listing, match, cat.id))
                .length,
      }))
      .filter((cat) => cat.id === 'all' || cat.count > 0 || cat.id === subTab);
  }, [matchedData, subTab, kayitliIlanlar]);

  /*
    SÜZME TEK YERDE, "BİR FİLTREYİ ATLA" SEÇENEĞİYLE

    Aynı koşullar iki yerde lazım: listeyi süzerken ve "şu filtre kaç ilanı
    gizliyor" hesabını yaparken. İkinci bir kopya yazmak, ikisinin zamanla
    ayrışması ve kullanıcıya yanlış sayı gösterilmesi demekti. `atla`
    parametresi yalnız o filtreyi gevşetiyor, geri kalan aynen uygulanıyor.
  */
  type SuzgecAdi =
    | 'arama'
    | 'sehir'
    | 'bicim'
    /* Tür süzgeci: sayım yapılırken kendi kendini elemesin. */
    | 'tip'
    | 'sirket'
    | 'tarih'
    | 'sonBasvuru'
    | 'uygun'
    | 'zorunlu'
    | 'ucretli'
    | 'uyum'
    | 'bolum'
    | 'donem'
    /* Alan süzgeci: boş sonuç ekranı "alan kalksa kaç ilan açılır" diye soruyor. */
    | 'alan';

  /*
    KANONIK FILTRE NESNESI

    Listenin durumundan uretiliyor ve "Bu aramayi kaydet" ile gunluk
    ozet iscisinin kullandigi sozlesmenin ta kendisi. Sehir icin
    `diger` ozel degeri kanonik sozlesmede yok -- o secim listeye ozel
    kaliyor (asagida ayri ele aliniyor).
  */
  /*
    AÇIK BÖLÜM FİLTRESİ — ADRESTEN, ELEME OLARAK

    İki ayrı şey vardı ve biri hiç çalışmıyordu:
      `bolumAlani` (çipler)  SIRALAMA sinyali — hiçbir ilanı elemiyor
      `?bolum=<slug>`        AÇIK FİLTRE — eleme yapmalı

    İkincisi kanonik nesnede YOKTU: bölüm sayfasından gelen bağlantı
    parametreyi taşıyor ama liste onu okumuyordu. `adresTenFiltreler`
    ayrıştırıyordu, kimse uygulamıyordu.

    Adresten okunuyor ve geri/ileri ile birlikte çalışıyor: `popstate`
    dinleniyor, yani tarayıcı geçmişinde gezinmek filtreyi doğru
    değiştiriyor.
  */
  const [acikBolumler, setAcikBolumler] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : adresTenFiltreler(window.location.search).departments
  );
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const oku = () => setAcikBolumler(adresTenFiltreler(window.location.search).departments);
    window.addEventListener('popstate', oku);
    return () => window.removeEventListener('popstate', oku);
  }, []);

  const kanonikFiltreler = React.useMemo(
    () =>
      filtreleriDogrula({
        q: searchQuery,
        country: countrySelection,
        /* Yurtdışı görünümü kayıtlı aramada da korunuyor (lib/ilan-cografyasi). */
        bolge: yurtdisiSecili ? 'yurtdisi' : null,
        city: selectedCity === 'diger' ? 'all' : selectedCity,
        workTypes,
        /* Şirket ve tarih aralığı artık KAYDEDİLİYOR: ikisinin de
           kalıcı arama anlamı var ve listede uygulanıyorlar. */
        companies: selectedCompanies,
        /* Açık bölüm filtresi: eleme. Çipler ayrı ve yalnız sıralıyor. */
        departments: acikBolumler,
        postedWithinDays: dateRange === 'all' ? null : Number(dateRange),
        pay: onlyPaid ? 'paid' : 'all',
        mandatory: onlyMandatory,
        voluntary: onlyVoluntary,
      }),
    [
      searchQuery,
      countrySelection,
      yurtdisiSecili,
      selectedCity,
      workTypes,
      selectedCompanies,
      acikBolumler,
      dateRange,
      onlyPaid,
      onlyMandatory,
      onlyVoluntary,
    ]
  );

  const gecer = React.useCallback(
    (listing: InternshipListing, match: MatchBreakdown, atla?: SuzgecAdi): boolean => {
      if (!matchesCategory(listing, match, subTab)) return false;

      /*
        PAYLASILAN KOSULLAR KANONIK MODULDE

        `atla` bir suzgeci gevsetiyor: o durumda ilgili alan kanonik
        nesneden CIKARILIYOR, ayri bir kopya kural yazilmiyor.
      */
      const paylasilan = filtreleriDogrula({
        ...kanonikFiltreler,
        ...(atla === 'arama' ? { q: '' } : {}),
        ...(atla === 'sehir' ? { city: 'all' } : {}),
        ...(atla === 'bicim' ? { workTypes: [] } : {}),
        ...(atla === 'ucretli' ? { pay: 'all' } : {}),
        ...(atla === 'zorunlu' ? { mandatory: false, voluntary: false } : {}),
        ...(atla === 'sirket' ? { companies: [] } : {}),
        ...(atla === 'tarih' ? { postedWithinDays: null } : {}),
        ...(atla === 'bolum' ? { departments: [] } : {}),
      });
      if (!aramaEslesiyorMu(ilaniNormalize(listing), paylasilan)) return false;

      /*
        SEHIR `diger` LISTEYE OZEL

        Kanonik sozlesmede "tanimli il listesinin disinda kalanlar"
        diye bir deger yok ve olmamali: kayitli arama somut bir sehir
        (ya da hepsi) tutuyor. Bu secim yalnizca listedeki gorunum.
      */
      if (atla !== 'sehir' && selectedCity === 'diger' && ilanIli(listing) !== null) {
        return false;
      }

      /* Dönem: yalnız kaynakta açıkça yazan dönemle eşleşir; dönemi olmayan ilan bu süzgeçte düşer. */
      if (atla !== 'donem' && donem && acikDonem(listing, bugunIstanbul()) !== donem) return false;

      /* Şirket ve tarih aralığı YUKARIDA kanonik modülde. */

      /*
        Yurtdışı görünümü kanonik filtrede (`bolge`) uygulanıyor — tek kural
        lib/ilan-cografyasi.mjs. Konumu belirsiz ilan yurtdışı SAYILMIYOR;
        "Tüm ilanlar"da duruyor.
      */

      /* Zorunlu staj ve ucret kosullari YUKARIDA kanonik modulde. */
      if (atla !== 'uyum' && match.overallScore < minMatchScore) return false;

      /*
        TÜR SÜZGECİ — ELEME, ama hiçbir ilanı YOK ETMİYOR.

        Seçili türlerin dışında kalan ilan listeden düşüyor; kaydı,
        sayfası ve site haritasındaki yeri duruyor. Kullanıcı süzgeci
        genişletince geri geliyor.

        `ilanTipi` yoksa kayıt "sınıflandırılmadı" kovasında: kanıtsız
        sınıf uydurmuyoruz, ama kullanıcı isterse onları da görebiliyor.
      */
      if (atla !== 'tip' && ilanTipleri.length > 0) {
        const tip = listing.ilanTipi ?? 'siniflandirilmadi';
        if (!ilanTipleri.includes(tip)) return false;
      }

      /*
        ALAN — seçilenlerden HERHANGİ BİRİ yeter (lib/ilan-alan-suzgeci).
        Kanonik nesnede değil: kayıtlı arama ve günlük özet işçisi alanı
        henüz bilmiyor (bkz. aşağıda "Bu aramayı kaydet").
      */
      if (atla !== 'alan' && !alanaUyuyorMu(listing.alanIdleri ?? [], seciliAlanlar)) return false;

      /* Son başvuru da kanonik nesnede değil (aynı sebep); kural lib/ilanlar-yan-sutun. */
      if (atla !== 'sonBasvuru' && !sonBasvuruUyuyorMu(listing.applicationDeadline, sonBasvuruSecimi)) return false;

      /* "Sana Uygun": profil yetersizse hiçbir ilan uygun denemez; liste boş, nedeni yazılı. */
      if (atla !== 'uygun' && uygunAcik && !uygunluk?.has(String(listing.id))) return false;

      return true;
    },
    [
      seciliAlanlar,
      kanonikFiltreler,
      subTab,
      searchQuery,
      selectedCity,
      workTypes,
      selectedCompanies,
      dateRange,
      onlyMandatory,
      donem,
      onlyPaid,
      minMatchScore,
      kayitliIlanlar,
      yurtdisiSecili,
      ilanTipleri,
      sonBasvuruSecimi,
      uygunAcik,
      uygunluk,
    ],
  );

  /*
    BÖLÜM TERCİHİ

    Süzgeç DEĞİL, sıralama girdisi: seçim hiçbir ilanı listeden çıkarmıyor
    (bölüm seçiminin sıralama yanı). Bu yüzden `gecer` içine değil, sıralamanın en
    sonuna uygulanıyor — kullanıcının seçtiği sıralama korunuyor, alanına
    uyanlar o sıra içinde öne alınıyor.
  */
  /*
    TEK BÖLÜM KONTROLÜ (30 Kasım 2026, kullanıcı kararı): "Bölümün ne?"
    çipleri ile Bölüm seçimi panelde alt alta duruyordu; aynı soru iki
    kez soruluyordu. Çipler kalktı. Seçilen bölüm hem ilan metninde başka
    bölümü yazanları eliyor (acikBolumler) hem de kalanları bölümün
    alanına göre sıralıyor (eski çip sinyali).
  */
  const bolumAlani = acikBolumler[0] ? (bolumunAlani(acikBolumler[0]) as string | null) : null;

  /*
    "BÖLÜM VEYA ALAN" — MASAÜSTÜ ARAMA VE "DAHA FAZLA GÖSTER" (10 Ekim 2026)

    Referans tasarımda liste ilk beş bölümü gösteriyor, üstünde bir arama
    kutusu var. İkisi de YALNIZ CSS ile uygulanıyor (`lg:hidden`): telefon
    listesi eskisi gibi kaydırılabilir ve tam; masaüstündeki arama
    telefonda hiçbir satırı gizlemiyor.
  */
  const [bolumAramasi, setBolumAramasi] = useState('');
  const [bolumTumu, setBolumTumu] = useState(false);
  const BOLUM_ILK = 5;
  /* Masaüstü Lokasyon listesi: "Tüm Türkiye" + ilk dört şehir (17 Aralık 2026 tasarımı). */
  const [sehirTumu, setSehirTumu] = useState(false);
  /* Masaüstü Konum bloğundaki "Şehir ara..." kutusu (son tasarım, 17 Aralık 2026). */
  const [sehirAramasi, setSehirAramasi] = useState('');
  const SEHIR_ILK = 4;

  // Filter & sort
  const filteredListings = useMemo(() => {
    const karsilastir = ilanKarsilastirici(sortBy);
    const sirali = matchedData
      .filter(({ listing, match }) => gecer(listing, match))
      .sort((a, b) => karsilastir(a.listing, b.listing));
    /*
      AĞIRLIKLI BÖLÜM SIRALAMASI — FİLTRELEMEZ

      `alanaGoreSirala` ikili çalışıyordu ve `department_tags`ı HİÇ
      okumuyordu: ilanın kendi bölüm etiketi — en güçlü sinyal — hesaba
      girmiyordu. Ağırlıklar: etiket 3, başlık 2, açıklama 1.

      ŞİRKET ADI HÂLÂ DIŞARIDA: "invent.ai" içindeki "ai", "İnsan
      Kaynakları Stajyeri" ilanını Yazılım alanına sokuyordu (tarayıcıda
      görüldü). `bolumSkoru` başlık ve açıklamaya bakıyor, şirket adına
      bakmıyor.

      BU SATIR FİLTRELENMİŞ KÜMENİN TAMAMI ÜZERİNDE koşuyor; sayfalama
      aşağıda, `gosterilecekIlanSayisi` ile yapılıyor. Yalnız görünen
      sayfayı sıralamak, "daha fazla göster"e basınca sıranın değişmesi
      demekti.

      YALNIZ VARSAYILAN SIRALAMADA (1 Kasım 2026): kullanıcı "Şirket
      adına göre A–Z" ya da bir son başvuru sırası seçtiyse bölüm
      ağırlığı o sırayı bozmuyor; seçtiği şeyi görüyor. "En yeni"de
      alanına uyan ilanlar kendi aralarında en yeniden eskiye öne geçiyor.

      DÖNDÜRME KALKTI: varsayılan artık "En yeni" (kullanıcı kararı,
      1 Kasım 2026). Eski varsayılan `match`ta profili olmayan
      ziyaretçide sıra sabitleniyordu (23 Eylül şikâyeti) ve her
      yüklemede kaydırılıyordu; en yeni sırası her gün gelen ilanlarla
      kendiliğinden değişiyor ve ön render ile aynı.
    */
    /* "Sana Uygun" açıkken, yalnız varsayılan sırada: bölümü tutan önce, yalnız şehri tutan sonra. */
    if (uygunAcik && uygunluk && sortBy === VARSAYILAN_SIRALAMA) {
      const olcum = (x: { listing: InternshipListing }) => uygunluk.get(String(x.listing.id)) ?? { kademe: 3, skor: 0 };
      sirali.sort((a, b) => olcum(a).kademe - olcum(b).kademe || olcum(b).skor - olcum(a).skor);
    }
    const siralanmis = sortBy === VARSAYILAN_SIRALAMA
      ? bolumeGoreSirala(
          sirali,
          bolumAlani,
          (x: { listing: InternshipListing }) => x.listing,
        )
      : sirali;
    /*
      AÇIK BÖLÜM SEÇİLİYSE: bölümü METİNDE yazan ilanlar önce, "bölüm
      kaynakta yok" olanlar sonra (lib/ilan-bolumu, 30 Kasım 2026). Başka
      bölümü yazanlar zaten süzgeçte elendi. Kendi içlerinde sıra aynı.
    */
    if (!acikBolumler.length) return siralanmis;
    const { eslesen, bolumsuz } = bolumeGoreAyir(siralanmis, acikBolumler, (x: { listing: InternshipListing }) => x.listing);
    return [...eslesen, ...bolumsuz];
  }, [matchedData, gecer, sortBy, bolumAlani, acikBolumler, uygunAcik, uygunluk]);

  /* "Bölüm kaynakta yok" grubunun ilk sırası; bölüm seçili değilse ya da grup yoksa -1. */
  const bolumsuzBaslangici = useMemo(() => {
    if (!acikBolumler.length) return -1;
    const ilk = filteredListings.findIndex((x) => bolumEslesmesi(x.listing, acikBolumler) === 'yok');
    return ilk;
  }, [filteredListings, acikBolumler]);

  /*
    TEK LİSTE, YENİDEN ESKİYE (16 Aralık 2026, kullanıcı kararı): yeni
    eklenenler tüm ilan listesiyle birleşti; şirket sınırı kalktı, hiçbir
    ilan ana sayfadan çıkmıyor, sıra katalogun sırası. `sirketBasinaEnFazla`
    artık yalnız "ana sayfa listesi" işareti.
  */
  const gosterilenIlanlar = filteredListings;

  /*
    YENİ EKLENENLER 12 KART, "DAHA FAZLA" 12'ŞER (16 Aralık 2026)

    Ana sayfada liste şirket sınırından sonra kaç kart kalıyorsa onu
    gösteriyordu: 24'lük ilk sayfada 17 Bosch ilanı varken 9 kart
    (ölçüldü, canlı). Artık sınır ANASAYFA_LISTE_KART; eksikse sonraki
    sayfalar isteniyor (aşağıdaki yükleme efekti). "Daha fazla ilan
    göster" sayfayı başa atmadan 12 kart daha açıyor; gerekirse arkadan
    yeni sayfa istiyor. /staj-ilanlari'de (şirket sınırı yok) eskisi gibi.
  */
  const anaSayfaListesi = Boolean(sirketBasinaEnFazla);
  const [listeSiniri, setListeSiniri] = useState(ANASAYFA_LISTE_KART);
  /*
    MASAÜSTÜNDE SAYFA NUMARALARI (16 Aralık 2026, bilgisayar tasarımı)

    Geniş ekranda (≥1024 px) ana sayfa listesi 12'lik sayfalara bölünüyor;
    telefonda "Daha fazla" eskisi gibi. Sayfaya gidilince `listeSiniri`
    o sayfanın sonuna çekiliyor; eksik ilanlar aşağıdaki yükleme efektiyle
    (`kartlarEksik`) arkadan isteniyor. Geniş ekranda süzgeç paneli açık
    olduğu için katalog zaten tamamen yükleniyor (`panelGorunur`), son
    sayfa numarası o zaman kesinleşiyor.
  */
  /* `genisEkran` yukarıda (süzgeç paneli) ölçülüyor; aynı değer. */
  const sayfali = anaSayfaListesi && genisEkran;
  const [masaustuSayfa, setMasaustuSayfa] = useState(0);
  /* Fırsat şeridi ve bölüm bağlantıları yalnız ilk sayfada; sonraki sayfalarda tekrar edilmiyor. */
  const ilkKartlarSonrasi = masaustuSayfa === 0 ? ilkKartlarSonrasiOgesi : null;
  const gorunenIlanlar = useMemo(
    () =>
      !anaSayfaListesi
        ? gosterilenIlanlar
        : sayfali
          ? gosterilenIlanlar.slice(masaustuSayfa * ANASAYFA_LISTE_KART, (masaustuSayfa + 1) * ANASAYFA_LISTE_KART)
          : gosterilenIlanlar.slice(0, listeSiniri),
    [anaSayfaListesi, sayfali, masaustuSayfa, gosterilenIlanlar, listeSiniri],
  );
  /*
    MAVİ TİK — `companies.verified` (25 Aralık 2026). Katalog bu alanı
    taşımıyor; ana sayfa vitrinindeki sorgu kullanılıyor. Tik telefon
    kartında ve yan ayrıntılı listede (1280 px ve üstü); arada istek
    atılmıyor. Her şirket bir kez soruluyor; okunamazsa tik yok.

    Geniş ekranda katalog on kadar parçayla geliyor; şirketleri parça parça
    sormak yerine onaylıların tamamı (27 Aralık 2026'da 6 şirket) açılışta
    TEK istekle okunuyor. İşaret geç gelmiyor, liste de her parçada
    yeniden çizilmiyor.
  */
  const [onayliSirketler, setOnayliSirketler] = useState<Set<string>>(() => new Set());
  const sorulanSirketler = useRef(new Set<string>());
  const tumOnaylilarSoruldu = useRef(false);
  useEffect(() => {
    if (!giris || !cokGenisEkran || tumOnaylilarSoruldu.current) return;
    tumOnaylilarSoruldu.current = true;
    fetchOnayliSirketler().then((gelen) => {
      if (gelen.size > 0) setOnayliSirketler((o) => new Set([...o, ...gelen]));
    });
  }, [giris, cokGenisEkran]);
  useEffect(() => {
    if (!giris || !window.matchMedia('(max-width: 639.98px)').matches) return;
    const yeniler = [...new Set(gorunenIlanlar.map((x) => x.listing.companyId))].filter(
      (id): id is string => Boolean(id) && !sorulanSirketler.current.has(id as string),
    );
    if (yeniler.length === 0) return;
    yeniler.forEach((id) => sorulanSirketler.current.add(id));
    fetchOnayliSirketler(yeniler).then((gelen) => {
      if (gelen.size > 0) setOnayliSirketler((o) => new Set([...o, ...gelen]));
    });
  }, [giris, gorunenIlanlar]);
  const sirketOnayli = (ilan: InternshipListing) => Boolean(ilan.companyId && onayliSirketler.has(ilan.companyId));
  /* Izgara görünümü kalktı (28 Aralık 2026): tarayıcıda kalmış eski seçim okunmuyor, yalnız siliniyor. */
  useEffect(() => {
    try {
      window.localStorage.removeItem('stajimvar:ilan-gorunumu');
    } catch {
      /* Depolama kapalı: silinecek bir şey de yok. */
    }
  }, []);


  const topMatch = matchedData.sort((a, b) => b.match.overallScore - a.match.overallScore)[0];

  /**
   * Sayaç şeridindeki üçüncü kutu.
   *
   * Burada "Zorunlu staj: 0/11" yazıyordu ve bu YANLIŞ BİR İDDİAYDI.
   * `mandatoryStajAccepted` alanı, şirketin kariyer sayfasından toplanan
   * ilanlarda hiçbir zaman doldurulmuyor; varsayılan değeri false kalıyor.
   * Yani "0/11", "hiçbiri zorunlu staj kabul etmiyor" demek değil,
   * "hiçbirinde bu bilgi yok" demekti — ekranda ise birincisi okunuyordu.
   *
   * Yerine gerçekten bildiğimiz bir sayı var: ilan bulunan il sayısı. Yeni
   * şehir seçicisiyle de aynı şeyi ölçüyor.
   */
  /*
    ŞEHRİ BİLİNMEYEN İLAN BİR ŞEHİR DEĞİL

    Boş `city` değeri kümede tek bir giriş açıyor ve şehir sayısını bir
    artırıyordu. Ölçüldü (canlı, country=remote): sunucu 1 şehir sayarken
    ekranda 2 yazıyordu — fazladan sayılan şey şehirsiz iki ilandı.
    Sunucu tarafı da (`nullif(btrim(city),'')`) aynı kuralı uyguluyor,
    yani iki sayım artık aynı şeyi ölçüyor.
  */
  const cityCount = new Set(
    filteredListings
      .map((item) => ilanIli(item.listing) ?? item.listing.city)
      .filter((sehir): sehir is string => typeof sehir === 'string' && sehir.trim().length > 0)
  ).size;

  /*
    Bir filtre hiçbir ilanı getirmiyorsa gösterilmiyor.

    Kategori sekmeleri için zaten uygulanan kural: tıklayınca boş sonuç veren
    bir filtre, az ilan görmekten daha çok güven kaybettiriyor. Zorunlu staj
    ve ücret bilgisi toplanan ilanlarda çoğu zaman bulunmadığı için bu iki
    kutucuk şu an her seferinde boş liste üretiyordu.

    Kullanıcı kutucuğu işaretlemişse gizlenmiyor — yoksa filtreyi
    kapatamadan seçenek ekrandan kaybolurdu.
  */
  const mandatoryCount = matchedData.filter((item) => item.listing.mandatoryStajAccepted).length;
  const voluntaryCount = matchedData.filter((item) => item.listing.voluntaryStajAccepted).length;
  /* Dönem seçenekleri: yalnız kaynakta açıkça yazan ve hâlâ açık dönemler (lib/staj-turu acikDonem). */
  const donemSecenekleriListe = useMemo(() => {
    const bugun = bugunIstanbul();
    const sayac = new Map<string, number>();
    for (const { listing } of matchedData) {
      const d = acikDonem(listing, bugun);
      if (d) sayac.set(d, (sayac.get(d) ?? 0) + 1);
    }
    return [...sayac.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
  }, [matchedData]);
  /*
    BÖLÜM SEÇİMİ PANELDE (30 Kasım 2026): ana sayfadaki ayrı form kalktı;
    bölüm, gönüllü staj ve dönem bu panelde. Bölüm adrese (`?bolum=`)
    yazılıyor: paylaşılan bağlantı ve geri tuşu aynı listeyi açıyor.
  */
  const bolumSec = (slug: string) => {
    const params = new URLSearchParams(window.location.search);
    if (slug) params.set('bolum', slug);
    else params.delete('bolum');
    const sorgu = params.toString();
    window.history.replaceState(window.history.state, '', ayniKokenAdresi(`${window.location.pathname}${sorgu ? `?${sorgu}` : ''}`));
    setAcikBolumler(slug ? [slug] : []);
  };
  const paidCount = matchedData.filter((item) => item.listing.stipend.isPaid).length;

  /* Sıralama menüsü için aynı kural: verisi olmayan ölçüte göre sıralatma. */
  const applicantsKnown = matchedData.some((item) => item.listing.applicantsCount > 0);
  const deadlineKnown = matchedData.some((item) => Boolean(item.listing.applicationDeadline));
  const ratingKnown = matchedData.some((item) => item.listing.companyRating > 0);

  /**
   * Profil doldurma oranı. Eskiden sabit "%85" yazıyordu; artık gerçekten
   * dolu olan alanlardan hesaplanıyor, yoksa öğrenci hiç dokunmadığı bir
   * profil için "neredeyse bitti" mesajı görüyordu.
   */
  /*
    DOLULUK PROFİL EKRANIYLA AYNI KAYNAKTAN (lib/cv-hazirlik.mjs)

    Burada ayrı bir liste vardı (not ortalaması dahil, CV hariç) ve aynı
    profil iki ekranda iki farklı yüzde gösteriyordu.
  */
  const doluluk = student ? profilDolulugu(student, { fotografVar: fotografVar ?? Boolean(student.avatarUrl) }) : null;
  const profileChecks: boolean[] = doluluk ? doluluk.adimlar.map((a) => a.tamam) : [];
  const profileCompletion = doluluk ? doluluk.oran : 0;

  /*
    KÜÇÜK CV ÇAĞRISI — YALNIZ CV'Sİ OLMAYAN VE KAPATMAMIŞ ÖĞRENCİYE

    Doluluk çubuğunun yerinde, aynı ölçüde tek satır; yeni bir banner değil.
    Kapatma bu hesap için saklanıyor (`cvCagrisiniKapat`).
  */
  const [cvCagrisiKapali, setCvCagrisiKapali] = useState<boolean>(() => {
    if (!student) return true;
    try {
      return cvCagrisiKapatildiMi(window.localStorage, student.id);
    } catch {
      return false;
    }
  });
  const cvCagrisiGoster = Boolean(student && onCvOlustur && !cvVarMi(student) && !cvCagrisiKapali);

  /** İlan veren farklı şirket sayısı. Profil yokken uyum yerine bu gösteriliyor. */
  const companyCount = new Set(filteredListings.map((item) => item.listing.companyName)).size;

  /**
   * Şehir menüsü.
   *
   * Seçenekler sabit 81 il listesinden değil, elimizdeki ilanlardan üretiliyor:
   * ilanı olmayan bir ili menüye koymak, seçildiğinde boş sonuç veren bir
   * seçenek demek. Sayılar da gösteriliyor ki kullanıcı seçmeden önce ne
   * bulacağını bilsin.
   *
   * DİKKAT: sayım şehir filtresi UYGULANMADAN yapılıyor. `filteredListings`
   * üzerinden sayılsaydı bir şehir seçildiği anda diğer şehirler 0 görünür ve
   * kullanıcı geri dönemezdi.
   */
  /**
   * Sirket suzgeci secenekleri.
   *
   * Kariyer.net'in "Departman" blogunun bizdeki karsiligi: ilanlar
   * sirketin kendi kariyer sayfasindan geliyor ve departman etiketi
   * tasimiyor, elimizde gercekten olan sirket adi.
   *
   * "Sektor" karsiligi artik ayri bir blok: Alan (asagida `alanSecenekleri`).
   * Ilanin alani kaynaktan gelmiyor, sunucuda basliktan ve sirketin sektor
   * metninden TURETILIYOR (goc 20261109010000); alanini soylemeyen ilan
   * bos kaliyor, bir alana zorlanmiyor. Sirket suzgeci bu yuzden kaldi:
   * ikisi farkli sorulara cevap veriyor.
   */
  /** Calisma turu basina ilan sayisi; secenegin yaninda gosteriliyor. */
  const workTypeCounts = useMemo(() => {
    const sayim: Record<string, number> = {};
    for (const { listing, match } of matchedData) {
      if (!matchesCategory(listing, match, subTab)) continue;
      const tur = listing.workType;
      if (tur) sayim[tur] = (sayim[tur] ?? 0) + 1;
    }
    return sayim;
  }, [matchedData, subTab, kayitliIlanlar]);

  /*
    TÜR SAYIMLARI — SÜZGECİN KENDİSİ HARİÇ.

    `gecer(..., 'tip')` tür süzgecini atlayarak çağrılıyor: "erken
    kariyer (4)" yazısının, o kutu işaretli değilken de doğru sayıyı
    göstermesi gerekiyor. Kendi süzgecini uygulayarak sayarsa her
    seçeneğin yanında 0 yazardı ve kullanıcı orada ilan olmadığını
    sanırdı.
  */
  const ilanTipiSayimlari = useMemo(() => {
    const sayim: Record<string, number> = {};
    for (const { listing, match } of matchedData) {
      if (!gecer(listing, match, 'tip')) continue;
      const tip = listing.ilanTipi ?? 'siniflandirilmadi';
      sayim[tip] = (sayim[tip] ?? 0) + 1;
    }
    return sayim;
  }, [matchedData, gecer]);

  /*
    ALAN SEÇENEKLERİ VE SAYILARI — SUNUCUNUN ALAN × TÜR DAĞILIMINDAN

    Sayılar kataloğun TÜM sayfalarından, ülke seçiminden sonra sunucuda
    hesaplanıyor. İstemci sayamaz: elinde yalnız yüklenmiş 24'erli
    sayfalar var — şehir dağılımının sunucuya taşınma gerekçesiyle aynı.
    Dağılım alan × tür satırları hâlinde geliyor ve burada yalnız İlan
    türü süzgecinde seçili türler toplanıyor (`ilanTipleri`); böylece
    varsayılan seçimde (Staj + Uzun dönem) sayı varsayılan listeyle aynı.

    SAYILAR ÜLKE VE TÜR SEÇİMİYLE DARALIYOR, BAŞKA HİÇBİR ŞEYLE DEĞİL.
    Şehir, çalışma tercihi, tarih, şirket, arama ya da kategori sekmesi
    değişince yanında yazan sayı aynı kalıyor ve o süzgeçlerin gizlediği
    ilanları da içeriyor. Yurtdışı görünümü sunucuda `all` kataloğu olduğu
    için oradaki sayılar Türkiye ilanlarını da kapsıyor. Hangi ilanın
    listede kaldığı ise istemcide `alanIdleri` kesişimiyle, bütün
    süzgeçlerle birlikte belirleniyor (`gecer`).

    Dağılım yoksa (eski açılış tohumu) ya da alan adları gelmediyse `[]`
    ve blok çizilmiyor. Seçili ama sayısı 0'a düşen alan "0" ile kalıyor;
    yoksa işareti kaldırılamazdı.
  */
  const alanSecenekListesi = useMemo(
    () =>
      alanSecenekleri(alanAdlari ?? [], alanFacets, seciliAlanlar, ilanTipleri) as Array<{
        id: string;
        slug: string;
        ad: string;
        adet: number;
      }>,
    [alanAdlari, alanFacets, seciliAlanlar, ilanTipleri],
  );

  const companyOptions = useMemo(() => {
    const sayim = new Map<string, number>();
    for (const { listing, match } of matchedData) {
      if (!matchesCategory(listing, match, subTab)) continue;
      const ad = listing.companyName?.trim();
      if (ad) sayim.set(ad, (sayim.get(ad) ?? 0) + 1);
    }
    return [...sayim.entries()]
      .map(([ad, adet]) => ({ ad, adet }))
      .sort((a, b) => b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr'));
  }, [matchedData, subTab, kayitliIlanlar]);

  /*
    ŞERİT VERİSİ

    companyOptions yalnızca ad ve adet tutuyor; şeritte logo ve "yeni ilan
    var mı" bilgisi de lazım. İkisi de mevcut ilan kayıtlarından çıkıyor,
    ek bir sorgu yok.

"Yeni" ölçütü son 24 saat; gerekçesi SirketSeridi.tsx içinde. Kısaca:
    yedi günle denendi ve on şirketin onu da yeni çıktı — hiçbir şey
    ayırt etmeyen bir halka dekordan ibaret olurdu.
  */
  const seritSirketleri = useMemo(() => {
    const YENI_PENCERE = 24 * 60 * 60 * 1000;
    const simdi = Date.now();
    const harita = new Map<string, { logo?: string; adet: number; yeni: boolean }>();

    for (const { listing, match } of matchedData) {
      if (!matchesCategory(listing, match, subTab)) continue;
      const ad = listing.companyName?.trim();
      if (!ad) continue;
      const mevcut = harita.get(ad) ?? { logo: undefined, adet: 0, yeni: false };
      mevcut.adet += 1;
      if (!mevcut.logo && listing.companyLogo) mevcut.logo = listing.companyLogo;
      if (simdi - eklenmeZamani(listing.postedAt) <= YENI_PENCERE) mevcut.yeni = true;
      harita.set(ad, mevcut);
    }

    return [...harita.entries()]
      .map(([ad, v]) => ({ ad, logo: v.logo, adet: v.adet, yeni: v.yeni }))
      /* Yeni ilanı olanlar başta: şeridin başı en çok bakılan yer. */
      .sort((a, b) => Number(b.yeni) - Number(a.yeni) || b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr'));
  }, [matchedData, subTab, kayitliIlanlar]);

  /** Arama kutusuyla suzulmus sirket listesi. */
  const gorunenSirketler = useMemo(() => {
    const q = companySearch.trim().toLocaleLowerCase('tr');
    if (!q) return companyOptions;
    return companyOptions.filter((s) => s.ad.toLocaleLowerCase('tr').includes(q));
  }, [companyOptions, companySearch]);

  /** Kac suzgec acik? "Temizle" dugmesini ve sayiyi bununla gosteriyoruz. */
  const acikSuzgecSayisi =
    (selectedCity !== 'all' ? 1 : 0) +
    workTypes.length +
    (dateRange !== 'all' ? 1 : 0) +
    (sonBasvuruSecimi !== 'all' ? 1 : 0) +
    (uygunAcik ? 1 : 0) +
    selectedCompanies.length +
    seciliAlanlar.length +
    (onlyMandatory ? 1 : 0) +
    (onlyVoluntary ? 1 : 0) +
    (donem ? 1 : 0) +
    (onlyPaid ? 1 : 0) +
    (minMatchScore > 0 ? 1 : 0);

  /*
    BAŞLIKTAKİ VE ŞERİTTEKİ SAYI

    Liste 24'lük sayfalar hâlinde yükleniyor ("Daha fazla ilan göster" ile
    devamı geliyor). Başlıkta yüklenmiş kayıt sayısını yazmak kullanıcıya
    "ilan bitti" dedirtiyordu — ölçülen örnek: katalogda 62 ilan varken
    başlıkta "(24)" yazıyor, kişi 24 ilan kaldığını sanıyordu.

    Daraltma varken toplamı gösteremeyiz: süzme İSTEMCİDE ve yalnız yüklenmiş
    kayıtlar üzerinde çalışıyor, sunucunun toplamı o seçime göre süzülmüş
    değil. O durumda doğru olan yüklenmiş eşleşme sayısı.

    "Daraltma" için yeni bir bayrak yok, ekranda zaten olan üç sinyal
    toplanıyor: süzgeç rozetindeki `acikSuzgecSayisi` (suzgecleriTemizle'nin
    sıfırladığı şehir/çalışma tercihi/tarih/şirket/alan/ilan özellikleri/uyum),
    arama kutusu ve kategori sekmesi. Bölüm çipleri (`bolumAlani`) BİLEREK
    dışarıda: alanaGoreSirala listeyi sıralıyor, hiçbir ilanı elemiyor.
  */
  /* Yurtdışı da daraltma: sayı sunucu toplamından değil süzülmüş listeden gelir. */
  /* Adresten gelen bölüm de daraltma: bölümü yazan ilan ilk sayfada olmayabilir, kalan sayfalar isteniyor. */
  const daraltmaVar = acikSuzgecSayisi > 0 || searchQuery.trim().length > 0 || subTab !== 'all' || yurtdisiSecili || acikBolumler.length > 0;

  /*
    KÜRE ŞERİDİNDE HANGİ BÖLGE SEÇİLİ

    Durumun kendisinden türetiliyor, ayrı bir kopyası tutulmuyor: süzgeç
    panelindeki ülke seçicisi de aynı `countrySelection`ı değiştiriyor ve
    iki yer ayrışamıyor. Panelden belirli bir ülke (ör. Almanya)
    seçildiyse dört küreden hiçbiri seçili görünmüyor.
  */
  /*
    TÜRKİYE / YURTDIŞI / TÜM İLANLAR (17 Eylül 2026)

    Üç kapı, hepsi mevcut durumdan türüyor:
      Türkiye     → sunucu kataloğu `country=TR`
      Yurtdışı    → `country=all` + `?bolge=yurtdisi` (sınıflandırma istemcide,
                    kataloğun tamamı yükleniyor) ya da panelden seçilen
                    TR dışı bir ülke kodu
      Tüm ilanlar → `country=all`; konumu belirsiz ilanlar dahil katalogun tamamı
    "Uzaktan" bir kapı değil, çalışma biçimi süzgeci (panel).
  */
  const ulkeKoduSecili = /^[A-Z]{2}$/.test(countrySelection);
  const seciliBolge: IlanBolgesi | null =
    yurtdisiSecili || (ulkeKoduSecili && countrySelection !== 'TR')
      ? 'yurtdisi'
      : countrySelection === 'TR'
        ? 'turkiye'
        : countrySelection === 'all'
          ? 'tumu'
          : null;

  /*
    SAYILARIN KAPSAMI GÖRÜNÜR (14 Ekim 2026)

    Yan sütundaki "94 Açık ilan" Türkiye kapısında Türkiye'yi, "Tüm
    ilanlar"da bütün ülkeleri sayıyor; sayfalı arşiv (/staj-ilanlari/sayfa)
    ise her zaman bütün ülkeleri. Kapsam yazmayınca aynı sitede 94 ile 174
    çelişki gibi okunuyordu. Sayı değişmedi; yanına neyi saydığı yazıldı.
  */
  const sayiKapsami =
    seciliBolge === 'turkiye'
      ? "Türkiye'deki ilanlar"
      : seciliBolge === 'yurtdisi'
        ? 'Yurtdışındaki ilanlar'
        : seciliBolge === 'tumu'
          ? 'Tüm ülkelerdeki ilanlar'
          : null;

  const bolgeSec = (bolge: IlanBolgesi) => {
    const ulke = bolge === 'turkiye' ? 'TR' : 'all';
    /*
      Yurtdışı'na ülke değiştirerek geçince görünüm artık yeniden kurulmuyor;
      eskiden o anda düşen şirket seçimi burada düşürülüyor, yoksa
      Türkiye'de seçilen şirket Yurtdışı listesini boşaltırdı.
    */
    if (bolge === 'tumu' || (bolge === 'yurtdisi' && ulke !== countrySelection)) setSelectedCompanies([]);
    /* Kapı değişince geçersiz kalan şehir seçimi temizleniyor. */
    if (bolge !== 'turkiye') setSelectedCity('all');
    if (ulke !== countrySelection && onCountryChange) {
      /* Ülke ile bölge aynı geçmiş kaydına yazılıyor: geri tuşu önceki bölgeyi bozmadan açıyor. */
      setYurtdisiDurumu(bolge === 'yurtdisi');
      onCountryChange(ulke, { yurtdisi: bolge === 'yurtdisi' });
    } else setYurtdisiSecili(bolge === 'yurtdisi');
  };

  /* Panelden ülke değişirse Yurtdışı bayrağı düşüyor (ülke kodu zaten yurtdışını söylüyor). */
  const ulkeDegistir = (ulke: string) => {
    if (ulke === 'yurtdisi') {
      bolgeSec('yurtdisi');
      return;
    }
    setYurtdisiDurumu(false);
    if (ulke !== 'TR') setSelectedCity('all');
    onCountryChange?.(ulke, { yurtdisi: false });
  };

  /*
    KONTROL NABZI — gerçek kayıttan

    Bugün (Europe/Istanbul) kaynağında açık olduğu doğrulanan yayındaki ilan
    sayısı: `source_verified_at` bağlantı kontrolünün BAŞARILI sonucunda
    yazılıyor (scripts/ilan-baglanti-kontrol.mjs). `updated_at` kullanılmıyor.
    Sayı alınamazsa ya da sıfırsa satır çizilmiyor.
  */
  const [bugunDogrulanan, setBugunDogrulanan] = useState<number | null>(null);
  /* Bugün siteye eklenen yayındaki ilan (created_at); sıfırsa satır kontrol sayısına dönüyor. */
  const [bugunEklenen, setBugunEklenen] = useState<number | null>(null);
  /* Yayındaki ilanlara yapılan başvuru toplamı (sayı şeridi); yoksa kutu çizilmiyor. */
  const [yayindakiBasvuru, setYayindakiBasvuru] = useState<number | null>(null);
  useEffect(() => {
    let iptal = false;
    fetchBugunDogrulananIlanSayisi()
      .then((adet) => !iptal && setBugunDogrulanan(adet))
      .catch(() => !iptal && setBugunDogrulanan(null));
    fetchBugunEklenenIlanSayisi()
      .then((adet) => !iptal && setBugunEklenen(adet))
      .catch(() => !iptal && setBugunEklenen(null));
    fetchYayindakiBasvuruSayisi()
      .then((adet) => !iptal && setYayindakiBasvuru(adet))
      .catch(() => !iptal && setYayindakiBasvuru(null));
    return () => {
      iptal = true;
    };
  }, []);
  /* Öğrencinin kendi başvuru sayısı: sağ sütundaki "Hızlı Özetin" kartı için. */
  const [benimBasvurularim, setBenimBasvurularim] = useState<number | null>(null);
  useEffect(() => {
    if (!student?.id) {
      setBenimBasvurularim(null);
      return;
    }
    let iptal = false;
    fetchOgrenciBasvuruSayisi(student.id)
      .then((adet) => !iptal && setBenimBasvurularim(adet))
      .catch(() => !iptal && setBenimBasvurularim(null));
    return () => {
      iptal = true;
    };
  }, [student?.id]);

  /* Yurtdışı görünümünden mevcut rehberlere bağlantı — yalnız gerçekten var olanlar. */
  const [yurtdisiRehberleri, setYurtdisiRehberleri] = useState<Array<{ slug: string; baslik: string }> | null>(null);
  useEffect(() => {
    if (seciliBolge !== 'yurtdisi' || yurtdisiRehberleri !== null) return;
    let iptal = false;
    import('../data/rehberler')
      .then(({ REHBERLER }) => {
        if (iptal) return;
        setYurtdisiRehberleri(
          REHBERLER.filter((r) => r.kategori === 'ogrenci' && r.konu === 'yurtdisi')
            .slice(0, 3)
            .map((r) => ({ slug: r.slug, baslik: r.baslik })),
        );
      })
      .catch(() => !iptal && setYurtdisiRehberleri([]));
    return () => {
      iptal = true;
    };
  }, [seciliBolge, yurtdisiRehberleri]);

  /*
    YURTDIŞI SEÇİLİYKEN KATALOĞUN TAMAMI YÜKLENİYOR

    `all` kataloğu 24'erli sayfalarla geliyor ve ilk sayfada yurtdışı ilanı
    az olabiliyor; sayfalar tamamlanmadan liste yarım ve sayı eksik kalırdı.
    Her yeni sayfa geldiğinde bir sonraki isteniyor — aynı anda tek istek
    (son istenen uzunluk tutuluyor), sayfa bitince duruyor.
  */
  /*
    KÜRE DÖNÜŞÜ — FİLTREDEN AYRI DURUM

    Seçili küreye tekrar dokunuş filtreyi değiştirmiyor, yalnız küreyi
    çeviriyor (kurallar lib/kure-donusu.mjs). Durum açıldığı andaki filtre
    imzasıyla saklanıyor; filtre değişince imza tutmuyor ve küre ön yüzüne
    dönüyor.
  */
  /* Alan kanonik nesnede değil; imzaya ayrıca giriyor, yoksa alan değişince küre dönük kalırdı. */
  const filtreImzasi = JSON.stringify([kanonikFiltreler, yurtdisiSecili, subTab, selectedCity, minMatchScore, seciliAlanlar, sonBasvuruSecimi, uygunAcik]);
  const [kureDurumu, setKureDurumu] = useState<{ anahtar: string; imza: string } | null>(null);
  const donukAnahtar = donukKure(kureDurumu, filtreImzasi);
  const kureCevir = (anahtar: string) =>
    setKureDurumu((durum) => kureDokunusu(durum, { anahtar, secili: true, imza: filtreImzasi }).durum);

  /*
    DÖNEN KÜRENİN SAYISI

    Daraltma yoksa sunucu toplamı kesin. Yurtdışında sunucunun ülke
    dağılımı (`facets.countries`) kullanılıyor: TR dışındaki ülkelerin
    toplamı. Ülkesi boş ilanlar o dağılımda yok, yani Türkiye ya da
    Yurtdışı diye varsayılmıyor. Şirket küresinde ve daraltma varken sayı
    ancak bütün sayfalar yüklenince kesin; o sırada "…".
  */
  const tumuYuklendi = !hasMoreCountriesPage;
  const digerDaraltma = acikSuzgecSayisi > 0 || searchQuery.trim().length > 0 || subTab !== 'all';
  const donukSayi = (() => {
    if (!donukAnahtar) return null;
    const suzulmusSirketler = filteredListings.map((x) => x.listing.companyName?.trim() ?? '');
    if (donukAnahtar.startsWith('sirket:')) {
      return kureSayisi({
        sirketAdi: donukAnahtar.slice('sirket:'.length),
        daraltmaVar: true,
        catalogTotal,
        tumuYuklendi,
        suzulmusSirketler,
      });
    }
    if (donukAnahtar === 'bolge:yurtdisi') {
      const yurtdisiToplami = countryFacets
        .filter((f) => f.code !== 'TR')
        .reduce((toplam, f) => toplam + f.count, 0);
      return kureSayisi({
        daraltmaVar: digerDaraltma || countrySelection !== 'all',
        catalogTotal: yurtdisiToplami,
        tumuYuklendi,
        suzulmusSirketler,
      });
    }
    return kureSayisi({ daraltmaVar, catalogTotal, tumuYuklendi, suzulmusSirketler });
  })();

  /*
    Son istek HANGİ LİSTE için yapıldı — uzunluk değil, dizinin kendisi.

    Uzunlukla tutulunca arama yalnız ilk 24 ilanda kalıyordu (3 Aralık
    2026, P&G ilanları aramada çıkmıyordu). Çocuğun efekti üst bileşenin
    açılış yüklemesinden ÖNCE çalışıyor: ilk "devamı" isteği açılış
    tohumunun imleciyle gidiyor, sürüm değiştiği için yanıtı atılıyor;
    ardından taze ilk sayfa yine 24 ilanla geliyor ve "bu uzunluk için
    zaten istedim" diye bir daha istenmiyordu. Dizi her yeni sayfada
    değişiyor; atılan istek diziyi değiştirmediği için döngü de yok.
  */
  const yurtdisiIstenenListe = useRef<unknown>(null);
  /* Dönen kürenin sayısı bilinmiyorsa da kalan sayfalar yükleniyor. */
  const sayiIcinYukle = donukAnahtar !== null && donukSayi === null;
  useEffect(() => {
    /* Yurtdışı kendi yolundan okunuyor; bütün kataloğun kalanı istenmiyor. */
    if (!hasMoreCountriesPage || yurtdisiToplu) return;
    /* Kaydettiklerim de kataloğun tamamını istiyor: kayıtlı ilan ilk sayfada olmayabilir. */
    const kayitlilarAcik = subTab === 'kaydettiklerim';
    /*
      Alan seçiliyken de: alan süzgeci istemcide ve sunucu kataloğu alana
      göre süzmüyor. Yalnız ilk 24 ilanın içindeki eşleşmeleri gösterip
      "Hukuk'ta bu kadar" dedirtmek yerine kalan sayfalar isteniyor.
    */
    const alanAcik = seciliAlanlar.length > 0;
    /*
      Her daraltmada da (A paketi, 26 Eylül 2026): süzme istemcide; kalan
      sayfalar gelmeden görünür sayı kesin olamıyor ve "N ilan
      gösteriliyor · devamı var" yazıyordu. Katalog birkaç sayfa.
    */
    /*
      "En yeni" dışındaki sıralamada da (1 Kasım 2026): sunucu yalnız
      tarih sırasıyla sayfalıyor; son başvuru ya da şirket adı sırası
      ancak bütün kayıtlar elde iken doğru. Sıralama sayfalamadan önce
      uygulanıyor. "En yeni"de istek yok: sunucunun sırası zaten o.
    */
    const siralamaTumu = tamKatalogGerekir(sortBy);
    /*
      Ana sayfada şirket sınırından sonra ilk kartlar dolmuyorsa (11 Aralık
      2026: 133 Baykar ilanı aynı anda yayına alındı, 6 yerine 3 kart
      kaldı) sonraki sayfa isteniyor. Ön render tohumu da aynı kuralla
      birkaç sayfa taşıyor (scripts/onrender.mjs katalogTohumuGetir).
    */
    const kartlarEksik = Boolean(sirketBasinaEnFazla) && gosterilenIlanlar.length < Math.max(ANASAYFA_ILK_KART, listeSiniri);
    if (!sayiIcinYukle && !kayitlilarAcik && !alanAcik && !daraltmaVar && !siralamaTumu && !panelGorunur && !kartlarEksik && (!yurtdisiSecili || countrySelection !== 'all')) return;
    if (yurtdisiIstenenListe.current === allListings) return;
    yurtdisiIstenenListe.current = allListings;
    onLoadMoreCountriesPage?.();
  }, [yurtdisiSecili, yurtdisiToplu, sayiIcinYukle, subTab, seciliAlanlar.length, countrySelection, hasMoreCountriesPage, allListings, onLoadMoreCountriesPage, daraltmaVar, sortBy, panelGorunur, sirketBasinaEnFazla, gosterilenIlanlar.length, listeSiniri]);

  /* Süzgeç, arama, sıralama ya da bölge değişince liste yeniden 12 kartla başlıyor. */
  const listeSifirlamaAnahtari = `${sortBy}|${searchQuery}|${subTab}|${countrySelection}|${acikSuzgecSayisi}`;
  const oncekiSifirlamaAnahtari = useRef(listeSifirlamaAnahtari);
  useEffect(() => {
    if (oncekiSifirlamaAnahtari.current === listeSifirlamaAnahtari) return;
    oncekiSifirlamaAnahtari.current = listeSifirlamaAnahtari;
    setListeSiniri(ANASAYFA_LISTE_KART);
    setMasaustuSayfa(0);
  }, [listeSifirlamaAnahtari]);

  /* Gösterilecek kart kalmadıysa ve sunucuda da devamı yoksa düğme yok. */
  const dahaFazlaVar = anaSayfaListesi
    ? gosterilenIlanlar.length > listeSiniri || Boolean(hasMoreCountriesPage)
    : Boolean(hasMoreCountriesPage);
  const dahaFazlaGoster = () => {
    if (!anaSayfaListesi) {
      onLoadMoreCountriesPage?.();
      return;
    }
    setListeSiniri((sinir) => sinir + ANASAYFA_LISTE_ADIMI);
  };

  /* Sayfa numaraları: yüklenen kadar sayfa; devamı sunucudaysa sonda "…". */
  const yuklenenSayfa = Math.max(1, Math.ceil(gosterilenIlanlar.length / ANASAYFA_LISTE_KART));
  const sonSayfaBilinir = !hasMoreCountriesPage;
  const sonrakiSayfaVar =
    gosterilenIlanlar.length > (masaustuSayfa + 1) * ANASAYFA_LISTE_KART || Boolean(hasMoreCountriesPage);
  const sayfaNumaralari = useMemo(() => {
    const son = yuklenenSayfa - 1;
    const gorunen = new Set([0, masaustuSayfa - 1, masaustuSayfa, masaustuSayfa + 1, ...(sonSayfaBilinir ? [son] : [])]);
    if (masaustuSayfa <= 2) [1, 2, 3].forEach((n) => gorunen.add(n));
    const dizi = [...gorunen].filter((n) => n >= 0 && n <= son).sort((a, b) => a - b);
    const sonuc: (number | null)[] = [];
    dizi.forEach((n, i) => {
      if (i > 0 && n - dizi[i - 1] > 1) sonuc.push(null);
      sonuc.push(n);
    });
    if (!sonSayfaBilinir) sonuc.push(null);
    return sonuc;
  }, [yuklenenSayfa, masaustuSayfa, sonSayfaBilinir]);
  const sayfayaGit = (sayfa: number) => {
    if (sayfa < 0) return;
    setMasaustuSayfa(sayfa);
    setListeSiniri((sinir) => Math.max(sinir, (sayfa + 1) * ANASAYFA_LISTE_KART));
    siralamaCubuguRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  /*
    SENİN İÇİN SEÇTİKLERİMİZ (16 Aralık 2026) — kurallar lib/senin-icin.mjs.
    Yalnız ana sayfada, süzgeçsiz ve varsayılan sırada; giriş yapmış ve
    profilinde bölüm ya da şehir olan öğrenciye. Yeni eklenenlerin ilk
    sayfasındaki ilanlar tekrar edilmiyor. Yeterli ilan yoksa bölüm hiç
    çizilmiyor (boş liste gösterilmiyor).
  */
  /*
    "Sana özel öneriler" anahtarı (son masaüstü tasarımı, 17 Aralık 2026):
    kapatınca "Senin için seçtiklerimiz" bölümü gizleniyor. Giriş yapmamış
    ziyaretçide kapalı görünüyor, basınca giriş açılıyor.
  */
  const [seninIcinAcik, setSeninIcinAcik] = useState(true);
  const onerilerAcik = Boolean(student?.id) && seninIcinAcik;
  const seninIcin = useMemo(() => {
    if (!seninIcinAcik || !anaSayfaListesi || daraltmaVar || sortBy !== VARSAYILAN_SIRALAMA) return null;
    /* Yeni eklenenlerin ilk sayfasıyla çakışmasın; sayfa değişince seçim değişmesin. */
    const haric = new Set(gosterilenIlanlar.slice(0, ANASAYFA_LISTE_KART).map((x) => String(x.listing.id)));
    return seninIcinSec(filteredListings, student, {
      haric,
      ilanOf: (x: { listing: InternshipListing }) => x.listing,
    });
  }, [seninIcinAcik, anaSayfaListesi, daraltmaVar, sortBy, gosterilenIlanlar, filteredListings, student]);
  /* "Senin için" sayfada 6 ilan; "Devamını gör" 6'şar açıyor. Liste değişince başa dönüyor. */
  const [seninIcinSiniri, setSeninIcinSiniri] = useState(SENIN_ICIN_ADET);
  useEffect(() => {
    setSeninIcinSiniri(SENIN_ICIN_ADET);
  }, [listeSifirlamaAnahtari]);
  const seninIcinKalan = seninIcin ? Math.max(0, seninIcin.kayitlar.length - seninIcinSiniri) : 0;

  /* Yurtdışı beklenirken sayı ülke dağılımından hemen kesin; başka daraltma varsa bilinmiyor. */
  const yurtdisiOnSayisi =
    yurtdisiBekleniyor && !okumaHatasi && !digerDaraltma && acikBolumler.length === 0 ? yurtdisiToplami(countryFacets) : null;
  const gosterilecekToplam = gosterilecekIlanSayisi({
    catalogTotal,
    suzulmusAdet: yurtdisiOnSayisi ?? filteredListings.length,
    daraltmaVar,
  });

  /*
    GÖRÜNÜR SONUÇ SAYISI — YALNIZ KESİNSE "N İLAN" (A paketi, 26 Eylül 2026)

    Katalog 24'lük sayfalarla geliyor ve süzme istemcide. Sunucu toplamı
    (`catalogTotal`) tür süzgecinden ÖNCE sayılıyor; varsayılan "Staj +
    Uzun dönem staj" süzgeci istemcide ve `daraltmaVar`a girmiyor. Bu
    yüzden:
      - tüm sayfalar yüklendiyse → çizilen kart sayısı kesin
      - başka daraltma yoksa → sözleşmenin tür dağılımından
        (`facets.tipler`, tüm sayfalar) seçili türlerin toplamı kesin;
        tür süzgeci boşsa bütün türler
      - aksi hâlde (ya da dağılım yoksa) sayı "toplam" diye sunulmuyor:
        "N ilan gösteriliyor · devamı var". Ayrı sayaç ya da telafi yok.
  */
  /*
    ANA SAYFA KARTI (16 Aralık 2026, kullanıcının gönderdiği tasarım)

    Yalnız ana sayfada (`giris` yok); /staj-ilanlari kendi iki satırlık
    girişini koruyor. h1 yerinde ve aynı metinle duruyor ("Staj İlanları",
    12 Aralık SEO kararı); kartta küçük üst etiket gibi görünüyor, büyük
    satır "Kariyerine ilk adımı at".

    Tür hapları sitedeki GERÇEK türlerden: tasarımdaki "Part-time" ve "Tam
    zamanlı" sitede yok, boş liste açmasınlar diye çizilmiyor. Yalnız ilanı
    olan tür görünüyor; sayı sunucunun tür dağılımından (`tipFacets`),
    yoksa yüklenen sayfadan.
  */
  const anaGiris = !giris;
  /*
    ÜÇ SÜTUN: SÜZGEÇ / KOMPAKT LİSTE / SEÇİLİ İLAN (27 Aralık 2026)

    Yalnız /staj-ilanlari, 1280 px ve üstü. Daha dar ekranda karta basınca
    ilanın sayfası açılıyor.
    Seçim bu bileşenin durumu DEĞİL (lib/ilan-secimi): karta basınca liste
    yeniden çizilmiyor.
  */
  const yanAyrinti = !anaGiris && cokGenisEkran;
  const listeVar = filteredListings.length > 0 && !(uygunAcik && !uygunluk);
  const gorunenIdler = useMemo(() => gorunenIlanlar.map((x) => x.listing.id), [gorunenIlanlar]);
  const { secim, sec: ilanSec, yeriniYaz } = useIlanSecimi(gorunenIdler, yanAyrinti);
  /* Kartlar `memo`; işlevlerin kendisi sabit, içi her çizimde güncel. */
  const eylemler = useRef({ kaydiDegistir, onRequireLogin });
  eylemler.current = { kaydiDegistir, onRequireLogin };
  const girisGerekli = !kayitSahibi;
  const kartKaydet = React.useCallback(
    (id: string) => (girisGerekli ? eylemler.current.onRequireLogin?.() : eylemler.current.kaydiDegistir(id)),
    [girisGerekli],
  );
  const seciliIlanaGit = (ilan: InternshipListing) => {
    const kayit = matchedData.find((x) => x.listing.id === ilan.id);
    yeriniYaz(ilan.id);
    /* Benzerden gelen ilan, ülke değişince katalogda olmayabilir. */
    onViewDetails(kayit?.listing ?? ilan, kayit?.match ?? calculateInternshipMatch(student, ilan));
  };
  /* Benzer ilanların adayları: süzgeçten bağımsız, yüklü katalog. */
  const katalogIlanlari = useMemo(() => matchedData.map((x) => x.listing), [matchedData]);
  const disBasvurular = useDisBasvurular(anaGiris ? null : (student?.id ?? null));
  const basvurdun = (ilan: InternshipListing) =>
    basvurulduMu(ilan, student?.id, applications) || disBasvurular.has(ilan.id);
  /*
    DAHA FAZLA FİLTRE (28 Aralık 2026, kullanıcı onayı): geniş ekranda dört
    grup açık duruyor, ötekiler tek düğmenin arkasında. Gizli grupta seçim
    varsa düğme sayısını yazıyor: liste görünmeyen bir nedenle daralmasın.
  */
  const gizliSecimSayisi =
    seciliAlanlar.length +
    selectedCompanies.length +
    (dateRange !== 'all' ? 1 : 0) +
    (sonBasvuruSecimi !== 'all' ? 1 : 0) +
    (donem ? 1 : 0) +
    (onlyMandatory ? 1 : 0) +
    (onlyVoluntary ? 1 : 0) +
    (onlyPaid ? 1 : 0);
  const [dahaFazlaFiltre, setDahaFazlaFiltre] = useState(gizliSecimSayisi > 0);
  /*
    /staj-ilanlari masaüstü süzgeç sırası (22 Aralık 2026 tasarımı). Sınıf
    adları DÜZ METİN: Tailwind yalnız kaynakta gördüğü sınıfı üretiyor,
    `lg:order-${n}` gibi kurulan bir ad CSS'e hiç girmezdi.
  */
  const SIRA: Partial<Record<'tur' | 'konum' | 'calisma' | 'alan' | 'sirket' | 'bolum' | 'tarih' | 'donem' | 'ozellik', string>> = anaGiris
    ? {}
    : {
        tur: 'lg:order-1',
        konum: 'lg:order-2',
        calisma: 'lg:order-3',
        bolum: 'lg:order-4',
        /* 5: "Daha fazla filtre". Altındakiler kapalıyken yalnız geniş ekranda gizli. */
        alan: dahaFazlaFiltre ? 'lg:order-6' : 'lg:hidden',
        sirket: dahaFazlaFiltre ? 'lg:order-7' : 'lg:hidden',
        /* Son Başvuru Tarihi ile aynı sıra; kaynakta önce olduğu için onun üstünde. */
        tarih: dahaFazlaFiltre ? 'lg:order-8' : 'lg:hidden',
        donem: dahaFazlaFiltre ? 'lg:order-9' : 'lg:hidden',
        ozellik: dahaFazlaFiltre ? 'lg:order-10' : 'lg:hidden',
      };
  /*
    /staj-ilanlari SAĞ SÜTUNU: "Öne Çıkan Şirketler" ve "Yaklaşan Son
    Başvurular" bu görünümün yüklü kataloğundan (süzgeçsiz). Sayı ve sıra
    ancak bütün sayfalar eldeyken kesin — masaüstünde panel açık olduğu
    için katalog zaten tamamen yükleniyor (`panelGorunur`); o ana kadar
    kartlar çizilmiyor, ilk sayfadan "en çok ilan" demek yanlış olurdu.
  */
  const gorunumIlanlari = useMemo(
    () =>
      matchedData
        .map((x) => x.listing)
        .filter((ilan) => seciliBolge !== 'yurtdisi' || ilanCografyasi(ilan) === COGRAFYA.YURTDISI),
    [matchedData, seciliBolge],
  );
  const sagSutunSirketleri = useMemo(
    () => (anaGiris || hasMoreCountriesPage ? [] : oneCikanSirketler(gorunumIlanlari, 4)),
    [anaGiris, hasMoreCountriesPage, gorunumIlanlari],
  );
  const yaklasanBasvurular = useMemo(
    () => (anaGiris || hasMoreCountriesPage ? [] : yaklasanSonBasvurular(gorunumIlanlari, new Date(), 3)),
    [anaGiris, hasMoreCountriesPage, gorunumIlanlari],
  );
  /*
    EKLENME VE SON BAŞVURU SAYILARI: her sayı, seçenek açılınca listede
    kalacak ilan sayısı (diğer süzgeçler uygulanmış, kendi süzgeci hariç).
    Katalog tamamen yüklenmeden kesin değil; o ana kadar `null`, yazılmıyor.
  */
  const zamanSayilari = useMemo(() => {
    if (anaGiris || hasMoreCountriesPage) return null;
    const simdi = new Date();
    const eklenme: Record<string, number> = { all: 0, '1': 0, '3': 0, '7': 0, '30': 0 };
    const sonBasvuru: Record<string, number> = { '7': 0, '30': 0, yok: 0 };
    for (const { listing, match } of matchedData) {
      if (gecer(listing, match, 'tarih')) {
        const fark = simdi.getTime() - eklenmeZamani(listing.postedAt);
        eklenme.all += 1;
        for (const gun of [1, 3, 7, 30]) if (fark <= gun * 86_400_000) eklenme[gun] += 1;
      }
      if (gecer(listing, match, 'sonBasvuru')) {
        for (const { id } of SON_BASVURU_SECENEKLERI) {
          if (sonBasvuruUyuyorMu(listing.applicationDeadline, id, simdi)) sonBasvuru[id] += 1;
        }
      }
    }
    return { eklenme, sonBasvuru };
  }, [anaGiris, hasMoreCountriesPage, matchedData, gecer]);
  const heroTurleri = HERO_TURLERI;
  const heroAltSatir = HERO_ALT_SATIR;
  /* "Öne Çıkan Şirketler" kartında ilk dört şirket; "Tümünü Gör" hepsini açıyor. */
  const [tumSirketlerAcik, setTumSirketlerAcik] = useState(false);

  const turToplami = React.useMemo(() => {
    if (!tipFacets) return null;
    return tipFacets
      .filter((satir) => ilanTipleri.length === 0 || ilanTipleri.includes(satir.tip))
      .reduce((toplam, satir) => toplam + satir.count, 0);
  }, [tipFacets, ilanTipleri]);
  /* Tür süzgeci olmadan bu ülkedeki ilan sayısı: masaüstü "Tümü" hapı (son tasarım). */
  const tumIlanSayisi = tipFacets
    ? tipFacets.reduce((toplam, satir) => toplam + satir.count, 0)
    : gosterilecekToplam;
  const sayiKesin = !hasMoreCountriesPage || (!daraltmaVar && turToplami !== null);
  const sonucSayisi = !hasMoreCountriesPage
    ? filteredListings.length
    : sayiKesin && turToplami !== null
      ? Math.max(turToplami, filteredListings.length)
      : yurtdisiOnSayisi;
  /* Masaüstü bölge haplarının sayıları (kurallar lib/ilanlar-yan-sutun.mjs). */
  const bolgeSayi = bolgeSayilari({
    countryFacets,
    catalogTotal,
    seciliBolge,
    daraltmaVar: digerDaraltma || acikBolumler.length > 0,
    seciliSayi: sonucSayisi,
  });

  /*
    SAĞ SÜTUN SAYAÇLARI — AYNI KURAL, AYNI KAYNAK

    Üçü de `gosterilecekIlanSayisi` kuralından geçiyor: daraltma yokken
    sunucudan gelen toplam, daraltma varken ekrandaki süzülmüş sayı.
    Böylece liste başlığındaki "(62)" ile sağdaki "62" aynı yerden
    geliyor ve ayrışamıyorlar.

    Önce üçü de `filteredListings` üzerinden hesaplanıyordu ve o dizi
    yalnız yüklenmiş ilk sayfayı taşıyor. Ölçüldü (canlı, 1440px,
    country=TR): ekranda 24 / 23 / 4 yazarken gerçek değerler 62 / 51 / 6
    idi — "24" sayfa boyunun kendisiydi.
  */
  const gosterilecekSirket = gosterilecekIlanSayisi({
    catalogTotal: catalogCompanyTotal,
    suzulmusAdet: companyCount,
    daraltmaVar,
  });
  const gosterilecekSehir = gosterilecekIlanSayisi({
    catalogTotal: catalogCityTotal,
    suzulmusAdet: cityCount,
    daraltmaVar,
  });

  /*
    GÜVEN SATIRI — başlığın hemen altında, tek satır.

    Cümlenin kendisi lib/guven-satiri.mjs içinde kuruluyor ve verisi
    sayaçlarla AYNI sorgudan geliyor. Doğrulama yoksa o kısım hiç
    yazılmıyor: ölçüldü, Fransa listesindeki 48 ilanın hiçbirinin
    kaynağı doğrulanmamış ve sabit bir cümle orada yalan olurdu.

    Daraltma varken doğrulama kısmı gösterilmiyor: sunucudan gelen sayı
    süzülmüş kümeyi değil, ülkenin tamamını anlatıyor.
  */
  const guven = guvenSatiri({
    toplam: gosterilecekToplam,
    dogrulanan: daraltmaVar ? 0 : catalogVerifiedTotal,
    sonDogrulama: catalogLastVerifiedAt ?? null,
  });

  /*
    SIFIR SONUÇ EKRANININ VERİSİ

    Üç şey hesaplanıyor: aynı kelimeyle eşleşen fırsat sayısı, açık
    filtrelerin listesi ve her filtrenin kaç ilanı gizlediği. Üçü de
    ölçülüyor — "belki şu filtre yüzündendir" demek yerine kaldırıldığında
    kaç ilan açıldığı sayılıyor.
  */
  const [firsatSayisi, setFirsatSayisi] = React.useState<number | null>(null);
  const [sablonAcik, setSablonAcik] = React.useState(false);

  /*
    BOŞ SONUÇ YALNIZ KATALOG TAMAMSA (28 Aralık 2026): gelmemiş sayfa varken
    "ilan yok" demek bilmediğimizi söylemek. O sırada iskelet, sayfa
    okunamadıysa tekrar deneme çiziliyor.
  */
  const kayitlilarOkunmadi = subTab === 'kaydettiklerim' && kayitDurumu !== 'hazir';
  const sonucBekleniyor = filteredListings.length === 0 && (hasMoreCountriesPage || kayitlilarOkunmadi);
  const sonucYok = filteredListings.length === 0 && !sonucBekleniyor;

  React.useEffect(() => {
    if (!sonucYok) {
      setFirsatSayisi(null);
      return;
    }
    let iptal = false;
    void fetchOpportunities()
      .then((hepsi) => {
        if (iptal) return;
        /*
          STAJ ARAMA METNİ FIRSAT VERİSİNE UYGULANMIYOR

          Önce `searchQuery` fırsatların başlık/kurum/özetinde
          aranıyordu ve sonuç "eşleşen N öğrenci fırsatı" diye
          sunuluyordu. İki sorun: staj araması ("yazılım stajyeri")
          burs verisinde anlamlı bir eşleşme üretmiyor, ve ürettiğinde
          de o eşleşme tesadüfi — kullanıcı burs aramamıştı.

          Sayılan tek şey: sistemde AÇIK fırsat var mı. Varsa en altta
          küçük bir bağlantı çıkıyor, yoksa hiç çıkmıyor.
        */
        setFirsatSayisi(hepsi.length);
      })
      .catch(() => {
        /* Fırsatlar okunamazsa ekran diğer önerilerle çalışmaya devam etsin. */
        if (!iptal) setFirsatSayisi(null);
      });
    return () => {
      iptal = true;
    };
    /* `searchQuery` bağımlılıktan çıktı: terim artık kullanılmıyor. */
  }, [sonucYok]);

  /*
    Bir filtre kaldırılsa kaç ilan görünürdü? Diğer bütün filtreler açık
    bırakılıp yalnız o filtre gevşetiliyor; fark, o filtrenin gizlediği
    ilan sayısı.
  */
  const suzgecKazanci = React.useCallback(
    (ad: SuzgecAdi) => {
      let sayi = 0;
      for (const { listing, match } of matchedData) {
        if (gecer(listing, match, ad)) sayi++;
      }
      return Math.max(0, sayi - filteredListings.length);
    },
    [matchedData, gecer, filteredListings.length],
  );

  const aktifSuzgecler: AktifSuzgec[] = React.useMemo(() => {
    const liste: AktifSuzgec[] = [];
    const ekle = (kosul: boolean, etiket: string, ad: SuzgecAdi, kaldir: () => void) => {
      if (kosul) liste.push({ etiket, kaldir, kazanc: suzgecKazanci(ad) });
    };

    ekle(selectedCity !== 'all', `Şehir: ${selectedCity === 'diger' ? 'Diğer' : selectedCity}`, 'sehir', () =>
      setSelectedCity('all'),
    );
    ekle(workTypes.length > 0, `Çalışma biçimi (${workTypes.length})`, 'bicim', () => setWorkTypes([]));
    ekle(dateRange !== 'all', 'Eklenme tarihi', 'tarih', () => setDateRange('all'));
    ekle(sonBasvuruSecimi !== 'all', 'Son başvuru tarihi', 'sonBasvuru', () => setSonBasvuruSecimi('all'));
    ekle(uygunAcik, UYGUN_ETIKETI, 'uygun', () => setUygunSecili(false));
    ekle(selectedCompanies.length > 0, `Şirket (${selectedCompanies.length})`, 'sirket', () =>
      setSelectedCompanies([]),
    );
    ekle(seciliAlanlar.length > 0, `Alan (${seciliAlanlar.length})`, 'alan', () => setSeciliAlanlar([]));
    ekle(ilanTipleri.length > 0, `Staj türü (${ilanTipleri.length})`, 'tip', () => setIlanTipleri([]));
    ekle(onlyMandatory, 'Zorunlu staj kabul', 'zorunlu', () => setOnlyMandatory(false));
    ekle(onlyVoluntary, 'Gönüllü staj kabul', 'zorunlu', () => setOnlyVoluntary(false));
    ekle(Boolean(donem), `Dönem: ${donem}`, 'donem', () => setDonem(''));
    ekle(onlyPaid, 'Ücretli', 'ucretli', () => setOnlyPaid(false));
    ekle(minMatchScore > 0, `En az %${minMatchScore} uyum`, 'uyum', () => setMinMatchScore(0));

    return liste;
  }, [
    selectedCity,
    workTypes,
    dateRange,
    sonBasvuruSecimi,
    uygunAcik,
    selectedCompanies,
    seciliAlanlar,
    ilanTipleri,
    onlyMandatory,
    onlyVoluntary,
    donem,
    onlyPaid,
    minMatchScore,
    suzgecKazanci,
  ]);

  /* Arama ve süzgeç tutamağı üst çubuğa; bkz. lib/sayfa-aramasi. */
  const aramaDegisti = React.useCallback((deger: string) => setSearchQuery(deger), []);
  const suzgecAcKapa = React.useCallback(() => setFiltreAcik((o) => !o), []);
  /* Masaüstü arama satırındaki süzgeç düğmesi: panel orada hep açık; görünür kılıp ilk kutusuna odaklanıyor. */
  const suzgecPaneliRef = useRef<HTMLDivElement>(null);
  const suzgecPaneliniGoster = () => {
    const panel = suzgecPaneliRef.current;
    if (!panel) return;
    panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    panel.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true });
  };
  /*
    BÖLGE HAPLARI TEK KAYNAK: telefonda kendi satırında, masaüstünde arama
    kutusunun yanında. Aynı `bolgeSec` / `calismaSec`; ikisinden yalnız
    biri görünüyor (`lg:hidden` / `hidden lg:flex`). Masaüstü tasarımında
    ilk hap "Tümü".
  */
  const bolgeHaplari = (sinif: string, kisa: boolean) => (
    <ul aria-label="Bölge" className={sinif}>
      {BOLGE_HAPLARI.map((b) => {
        const aktif = seciliBolge === b.id && (b.id !== 'tumu' || selectedCompanies.length === 0);
        return (
          <li key={b.id} className="shrink-0">
            <button
              type="button"
              aria-pressed={aktif}
              onClick={() => bolgeSec(b.id)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                aktif ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-900 hover:bg-gray-50'
              }`}
            >
              {b.id === 'tumu' && <LayoutGrid aria-hidden className="h-4 w-4" />}
              {b.id === 'turkiye' && <TurkiyeBayragi />}
              {b.id === 'yurtdisi' && <Globe aria-hidden className="h-4 w-4" />}
              {kisa && b.id === 'tumu' ? 'Tümü' : b.etiket}
            </button>
          </li>
        );
      })}
      <li className="shrink-0">
        <button
          type="button"
          aria-pressed={workTypes.includes('Remote')}
          onClick={() => calismaSec('Remote')}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
            workTypes.includes('Remote')
              ? 'bg-slate-900 text-white'
              : 'border border-gray-200 bg-white text-slate-900 hover:bg-gray-50'
          }`}
        >
          <Home aria-hidden className="h-4 w-4" />
          Uzaktan
        </button>
      </li>
    </ul>
  );
  useSayfaAramasiKaydet({
    yerTutucu: 'Pozisyon veya şirket ara',
    onDegisti: aramaDegisti,
    onSuzgec: suzgecAcKapa,
    acikSuzgec: aktifSuzgecler.length,
    suzgecAcik: filtreAcik,
  });

  const suzgecleriTemizle = () => {
    setSelectedCity('all');
    setWorkTypes([]);
    setDateRange('all');
    setSonBasvuruSecimi('all');
    setUygunSecili(false);
    setSelectedCompanies([]);
    setCompanySearch('');
    setSeciliAlanlar([]);
    setIlanTipleri([]);
    setOnlyMandatory(false);
    setOnlyVoluntary(false);
    setDonem('');
    setOnlyPaid(false);
    setMinMatchScore(0);
  };

  /*
    MASAÜSTÜ PANELİN ROZETİ VE "TEMİZLE"Sİ (/staj-ilanlari, 22 Aralık 2026)

    `acikSuzgecSayisi` çalışma türünü, bölümü ve aramayı saymıyor (liste
    toplamı hesabına giriyor, orada bilerek dışarıdalar). Panelde ise üçü de
    duruyor: "Staj" işaretliyken rozetsiz ve basılamayan bir "Temizle"
    yanıltırdı. Telefon ve ana sayfa eski sayımı kullanıyor.
  */
  const panelSuzgecSayisi = anaGiris
    ? acikSuzgecSayisi
    : acikSuzgecSayisi + ilanTipleri.length + acikBolumler.length + (searchQuery.trim() ? 1 : 0);
  const paneliTemizle = () => {
    suzgecleriTemizle();
    if (anaGiris) return;
    setSearchQuery('');
    if (acikBolumler.length > 0) bolumSec('');
  };

  /* Kayıtlı aramanın sözleşmesinde (lib/kayitli-arama) karşılığı olmayan seçili süzgeçler. */
  const kaydedilemeyenSuzgecler = [
    ilanTipleri.length > 0 && 'Çalışma türü',
    selectedCity === 'diger' && 'Şehir: Diğer',
    seciliAlanlar.length > 0 && 'Sektör',
    sonBasvuruSecimi !== 'all' && 'Son başvuru tarihi',
    donem && `Dönem: ${donem}`,
    uygunAcik && 'Sana uygun',
    minMatchScore > 0 && 'Uyum puanı eşiği',
    subTab !== 'all' && 'Görünüm sekmesi',
  ].filter((ad): ad is string => Boolean(ad));
  /* Varsayılan "Türkiye" bir süzgeç sayılmıyor; seçilen yurt dışı ya da ülke sayılıyor. */
  const aramaEtkin = panelSuzgecSayisi > 0 || subTab !== 'all' || seciliBolge === 'yurtdisi' || (seciliBolge === null && countrySelection !== 'all');
  const kaydetSatiriVar = Boolean(!anaGiris && genisEkran && onToast && aramaEtkin);
  /*
    GİRİŞTEN DÖNÜNCE SÜZGEÇLER: Google girişi sayfayı baştan açıyor ve
    paneldeki seçimler adreste değil. Giriş istenirken bu sekmede saklanıyor,
    giriş yapan öğrencinin süzgeçsiz listesine bir kez geri konuyor.
  */
  const aramaKaydetGirisi = () => {
    suzgecleriSakla({
      selectedCity, workTypes, dateRange, sonBasvuruSecimi, selectedCompanies, seciliAlanlar,
      ilanTipleri, onlyMandatory, onlyVoluntary, donem, onlyPaid,
    });
    onAramaKaydetGirisi?.();
  };
  useEffect(() => {
    if (anaGiris || !student?.id) return;
    const s = saklananSuzgecleriAl<{
      selectedCity: string; workTypes: string[]; dateRange: typeof dateRange; sonBasvuruSecimi: typeof sonBasvuruSecimi;
      selectedCompanies: string[]; seciliAlanlar: string[]; ilanTipleri: string[]; onlyMandatory: boolean;
      onlyVoluntary: boolean; donem: string; onlyPaid: boolean;
    }>();
    /* Sayfa yenilenmediyse seçimler zaten yerinde; sonradan değiştirilen de ezilmiyor. */
    if (!s || acikSuzgecSayisi > 0 || ilanTipleri.length > 0) return;
    setSelectedCity(s.selectedCity);
    setWorkTypes(s.workTypes);
    setDateRange(s.dateRange);
    setSonBasvuruSecimi(s.sonBasvuruSecimi);
    setSelectedCompanies(s.selectedCompanies);
    setSeciliAlanlar(s.seciliAlanlar);
    setIlanTipleri(s.ilanTipleri);
    setOnlyMandatory(s.onlyMandatory);
    setOnlyVoluntary(s.onlyVoluntary);
    setDonem(s.donem);
    setOnlyPaid(s.onlyPaid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);

  const calismaSec = (tur: string) =>
    setWorkTypes((o) => (o.includes(tur) ? o.filter((x) => x !== tur) : [...o, tur]));

  const sirketSec = (ad: string) =>
    setSelectedCompanies((o) => (o.includes(ad) ? o.filter((x) => x !== ad) : [...o, ad]));

  const alanSec = (id: string) =>
    setSeciliAlanlar((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  const cityOptions = useMemo(() => {
    const sayim = new Map<string, number>();
    let bilinmeyen = 0;

    for (const { listing, match } of matchedData) {
      if (!matchesCategory(listing, match, subTab)) continue;
      /* Şehir menüsü yalnız Türkiye görünümünde: Paris/Berlin Türkiye şehri gibi sunulmuyor. */
      if (ilanCografyasi(listing) !== COGRAFYA.TURKIYE) continue;
      const il = ilanIli(listing);
      if (il) sayim.set(il, (sayim.get(il) ?? 0) + 1);
      else bilinmeyen += 1;
    }

    const liste = [...sayim.entries()]
      .map(([il, adet]) => ({ id: il, etiket: il, adet }))
      .sort((a, b) => b.adet - a.adet || a.etiket.localeCompare(b.etiket, 'tr'));

    if (bilinmeyen > 0) {
      liste.push({ id: 'diger', etiket: 'Diğer / belirtilmemiş', adet: bilinmeyen });
    }
    return liste;
  }, [matchedData, subTab, kayitliIlanlar]);

  /*
    81 İL (30 Kasım 2026): ilanı olmayan iller de seçilebiliyor. Hangi ilde
    ilan olmadığı katalogun TÜM sayfalarından sayılan il dağılımından
    (`ilFacets`); yalnız yüklenen sayfadan saysaydık ikinci sayfadaki il
    "ilan yok" görünürdü. Dağılım gelmediyse liste kendi sayımını kullanıyor.
  */
  const ilansizIller = useMemo(
    () =>
      ilSecenekleri(
        ilFacets
          ? ilFacets.map((x) => ({ il: x.il, adet: x.count }))
          : cityOptions.filter((c) => c.id !== 'diger').map((c) => ({ il: c.id, adet: c.adet })),
      ).ilansiz,
    [ilFacets, cityOptions],
  );
  const bosIl =
    seciliBolge === 'turkiye' && selectedCity !== 'all' && ilansizIller.includes(selectedCity)
      ? { il: selectedCity, merkezler: KARIYER_MERKEZLERI.filter((m) => m.sehir === selectedCity) }
      : null;

  return (
    /* Telefonda İlanlar'ın altındaki bilgi bölümü kendi boşluğunu veriyor; ikisi üst üste gelince 150 pikseli geçiyordu. */
    <div className={`w-full pb-12 ${anaGiris ? '' : 'max-sm:pb-0'}`}>
      {/*
        İKİ SÜTUNLU DÜZEN (yalnızca lg ve üstü)

        Önce tek sütundu: başlık, arama, sayaçlar ve filtreler tam genişlik
        kaplıyor, ilanlar ancak 900 piksel aşağıda başlıyordu. Geniş ekranda
        açılışta görünen tek şey bir arama kutusuydu — oysa sitenin işi ilan
        göstermek.

        Artık solda arama ve filtreler (kaydırınca yapışık kalıyor), sağda
        ilanlar sayfanın en üstünden başlıyor. Mobilde hiçbir şey değişmiyor:
        sütunlar alt alta diziliyor ve sıra aynen korunuyor.
      */}
      {/*
        BAŞLIK ARTIK IZGARANIN ÜSTÜNDE, TAM GENİŞLİKTE

        Sol sütunun içindeydi. Sütun üç kolona (≈318 piksel) daralınca
        "Şirketlerin staj ilanları, tek listede." üç satıra bölünüyor ve
        sayfanın en tepesindeki cümle kırık görünüyordu.

        Başlık sayfanın tamamına ait: hangi sütunda durduğunun bir anlamı
        yok. Izgaranın dışına, tam genişliğe alındı.
      */}

      {/*
        Telefonda satır boşluğu SIFIR: başlık `sr-only` olunca ızgaranın
        ilk satırı boş kalıyor ve `gap-4` onu 16 piksellik bir bant
        olarak gösteriyordu. `sm:` üstünde boşluk duruyor — orada iki
        sütun yan yana ve aralarında nefes payı gerekiyor.
      */}
      {/*
        /staj-ilanlari: 1280 pikselden itibaren süzgeç / liste / ayrıntı;
        1024-1279'da 12'lik ızgara (süzgeç, liste, sağ sütun). Ayrıntı ile
        `xl` aynı eşikte olduğu için o sayfanın başka bir `xl` düzeni yok.
      */}
      <div className={`grid grid-cols-1 items-start gap-0 sm:gap-6 lg:grid-cols-12 xl:[&>*]:col-auto ${
        yanAyrinti
          ? listeVar
            ? 'xl:gap-4 xl:grid-cols-[15rem_26.875rem_minmax(0,1fr)]'
            : 'xl:gap-4 xl:grid-cols-[15rem_minmax(0,1fr)]'
          : anaGiris
          ? 'xl:grid-cols-[17rem_minmax(0,1fr)_15rem] 2xl:grid-cols-[19rem_minmax(0,1fr)_17rem]'
          : ''
      } ${YUZEY.kolon}`}>

        {/*
          SOL SÜTUN TELEFONDA YER KAPLAMIYOR.

          Başlık `sr-only` olunca ve süzgeç paneli kapalıyken bu sütunun
          içinde çizilecek bir şey kalmıyor; ama sütun yine de 34 piksel
          yer tutuyor ve panelin kabı 2 piksellik bir çizgi bırakıyordu
          (ölçüldü: üst çubuk 61'de bitiyor, liste 118'de başlıyordu).

          `contents` kabı düzenden çıkarıyor: çocuklar doğrudan ızgaraya
          giriyor, `sr-only` başlık yer tutmuyor ve panel açılmadıkça
          hiçbir kutu çizilmiyor. `lg:block` ile geniş ekranda sütun
          eskisi gibi geri geliyor.
        */}
        {/*
          YAPIŞMA NOKTASI ÜST ÇUBUĞUN ALTINDA (10 Ekim 2026)

          Üst çubuk yapışkan ve masaüstünde 73 piksel. Sütunlar `top-4`
          (16 px) ile yapışıyordu, yani kaydırınca panelin üstü çubuğun
          ALTINA giriyordu (ölçüldü: panel 16, çubuk 0-73). 88 px = çubuk +
          15 px nefes. Panelin en büyük yüksekliği de buna göre: 88 üst +
          16 alt boşluk.
        */}
        <div className="contents lg:block lg:col-span-3 lg:space-y-4 lg:sticky lg:top-[88px]">
          {/*
            BAŞLIK SOL SÜTUNDA

            Önce ızgaranın üstünde tam genişlikteydi; o satır tek başına bir
            şerit kaplıyor ve ilanları aşağı itiyordu. Sol sütuna alınınca üst
            şerit tamamen kalktı: ilanlar artık sayfanın en tepesinden
            başlıyor.

            Satır kırılması virgülde sabit — dar sütunda tarayıcı bırakılırsa
            "Şirketlerin staj / ilanları, tek / listede." gibi rastgele
            bölüyordu. Cümlenin doğal durağı virgül.
          */}
          {/*
            Punto sütun genişliğiyle ÖLÇEKLENİYOR.

            Sabit bir punto burada işe yaramıyor: sol sütun 1024 pikselde
            218, 1440'ta 318, 1536 ve üstünde ~346 piksel. 24 punto 1440'ta
            satırın yalnızca %84'ünü dolduruyor, 1024'te ise taşırıyordu.

            `1.82vw` sütunla aynı oranda büyüyüp küçülüyor.

            ÜST SINIR ÖNEMLİ: sayfa `max-w-[1536px]` olduğu için sütun o
            noktadan sonra büyümeyi bırakıyor, ama vw büyümeye devam ediyor.
            Sınır konmazsa 1920 piksellik ekranda punto sütunu taşırıp başlığı
            ÜÇ satıra bölüyor — ölçüldü, oluyordu. 1.85rem tam orada duruyor.

            Ölçüm: "Şirketlerin staj ilanları," satırı her genişlikte sütunun
            %88-95'ini dolduruyor ve başlık iki satır kalıyor.

            MOBİLDE TEK SATIR, GENİŞ EKRANDA İKİ SATIR

            İkisi farklı iş yapıyor:

            - Telefonda başlık iki satıra bölününce 60 piksel kaplıyor ve
              ilanları aşağı itiyor. Tek satır 30 piksel; kazanılan yer
              doğrudan ilana gidiyor.
            - Geniş ekranda başlık dar bir sütunun içinde ve orayı DOLDURMASI
              isteniyor; tek satır olsaydı sütunun yarısı boş kalırdı.

            Bu yüzden `<span>`ler mobilde `inline` (aynı satırda akıyor),
            lg'de `block` (virgülden kırılıyor). Punto da mobilde ekran
            genişliğiyle ölçekleniyor: ölçüm, cümlenin 24 puntoda ~405 piksel
            sürdüğünü söylüyor; 375 piksellik telefonda 343 piksel yer var,
            yani punto en fazla ~20 olabiliyor. 5vw tam oraya oturuyor ve
            küçük telefonlarda da orantılı küçülüyor.
          */}
          {/*
            Başlık telefonda GÖRSELDEN kalktı, metinden kalkmadı:
            `sr-only` öğeyi ekrandan çıkarıyor ama DOM'da ve
            erişilebilirlik ağacında bırakıyor — ön render edilen `h1`
            yerinde. Geniş ekranda eskisi gibi görünüyor.
          */}
          {/*
            ONAYLANAN TASARIM: ÜST ETİKET + KISA BAŞLIK

            Başlık telefonda `sr-only` idi (dikey yer ilanın hakkı diye).
            Onaylanan tasarımda sayfanın adı telefonda da GÖRÜNÜYOR: kişi
            alt menüden "İlanlar"a bastığında nereye geldiğini okuyor.

            Üst etiket ("STAJ İLANLARI") gerçek metin, süs değil: arama
            niyetinin kelimesi ön render edilen HTML'de kalıyor — başlığın
            kendisi artık o kelimeyi taşımıyor.
          */}
          {/*
            BAŞLIK GÖRSELDEN KALKTI, METİNDEN KALKMADI (onaylanan tasarım)

            Onaylanan düzende üst çubuğun hemen altında küre şeridi var ve
            ilanlar doğrudan başlıyor. `sr-only` başlığı DOM'da ve
            erişilebilirlik ağacında tutuyor; ön render edilen `h1` de yerinde.
          */}
          {/*
            SAYFANIN h1'İ LİSTE SÜTUNUNA TAŞINDI (A paketi, 26 Eylül 2026):
            görünür kısa giriş (ANA_SAYFA_H1, 12 Aralık 2026: "Staj İlanları") — aşağıda,
            şeritlerin üstünde. Burada ikinci bir h1 bırakılmadı.
          */}

          {/*
            GÜVEN SATIRI

            Başlık ne yaptığımızı söylüyor, bu satır onu KANITLIYOR: kaç
            ilan var ve kaynakları en son ne zaman kontrol edildi.

            İkisi de gerçek sorgudan; sabit ya da tahmini sayı yok. Veri
            yoksa satır hiç çizilmiyor — boş bir güven cümlesi, cümlesizlikten
            daha kötü.
          */}
          {/*
            TELEFONDA GİZLİ: sayı zaten hemen altında, listenin kendi
            başlığında yazıyor ("SANA UYGUN STAJ İLANLARI (105)"). Aynı
            rakamı iki satır arayla iki kez yazmak, ilanın başlamasını
            geciktirmekten başka bir şey yapmıyordu. Geniş ekranda satır
            duruyor: orada başlık sol sütunda ve liste başlığı sağda,
            ikisi yan yana okunmuyor.
          */}
          {guven && (
            /*
              GÖRÜNÜMDEN KALKTI (kullanıcı isteği, 17 Eylül 2026): filtre
              paneli ve küre şeridi aynı hizadan başlasın — Fırsatlar ve
              Rehber'le tek tip. Cümle ekran okuyucuda duruyor.
            */
            <p className="sr-only">
              {guven.ilan}
              {guven.dogrulama && (
                <>
                  <span aria-hidden className="mx-1.5 text-gray-300">·</span>
                  <span className="font-medium">{guven.dogrulama}</span>
                </>
              )}
            </p>
          )}
          {/*
            ÜLKE SEÇİCİ VE "TOPLAM N AÇIK İLAN" BURADAN KALKTI

            Seçici filtre panelinin "Konum" bloğuna taşındı: listeyi daraltan
            bir kontrolün diğer süzgeçlerden ayrı, başlığın altında tek başına
            durması için bir sebep yoktu. Ülke şehirden geniş kapsam, o yüzden
            şehir seçicisinin de üstünde.

            "Toplam N açık ilan" satırı tekrar çizilmiyor: listenin başlığı
            artık gerçek toplamı gösteriyor ("AÇIK STAJ İLANLARI (62)"), aynı
            sayıyı sayfada iki yerde söylemek gereksiz.
          */}

          {/*
            Mobildeki "13 açık ilan · 10 şirket · 4 şehir" satırı kaldırıldı.

            Şirket şeridi eklenince aynı bilgiyi zaten söylüyor: ilk daire
            "Tümü — 13 ilan" yazıyor ve şirket sayısı daire sayısı kadar.
            Telefonda dikey yer ilanın hakkı; aynı sayıyı iki kez göstermek
            için harcanmamalı.

            Geniş ekrandaki sayaç kartı duruyor: sağ sütunda kendi yeri var
            ve şeridin göstermediği "şehir" sayısını da veriyor.
          */}

          {/*
            İÇİ BOŞALMIŞ SARMALAYICI KALDIRILDI

            Burada `space-y-3` bir kap ve içinde `mt-4` taşıyan bir satır
            vardı. Satırın içindeki her şey — arama kutusu, süzgeç düğmesi,
            şehir seçici — başka yerlere taşındı (arama ve süzgeç üst
            çubuğa, şehir süzgeç paneline) ve geriye yalnız iki boş kutu
            kaldı.

            Boş olmalarına rağmen ÇİZİLİYORLARDI: `mt-4` telefonda
            ızgaranın ilk satırını 16 piksel yapıyor ve orta sütunu o kadar
            aşağı itiyordu. Yani üst çubukla liste başlığı arasındaki
            boşluk bir tasarım kararı değil, bir artıktı — Rehber'de aynı
            artık olmadığı için orada başlık üst çubuğa yapışıyordu.

            Boşluk kaybolmadı, KAYNAĞI DEĞİŞTİ: başlık satırının kendi
            `pt-4` değeri (ui/tokens · LISTE_BASLIGI) ve üç sayfada da aynı.
          */}

          {/*
            Sayaç şeridi başlığın yanına taşındı; oradaki boşluğu dolduruyor
            ve sol sütun yalnızca filtrelere kaldı.
          */}

          {/*
            Profil eksikse tek satırlık uyarı.

            Burada eskiden büyük bir "Merhaba Mustafa" kartı vardı: selamlama,
            doluluk çubuğu, "yetenek eklemedin" satırı ve "sana en yakın ilan"
            kutusu. Dördü de ya bilgi taşımıyordu ya da zaten ekranda olan bir
            şeyi tekrar ediyordu — en yakın ilan, hemen altındaki listenin ilk
            kartının aynısıydı. Üstelik "profilini doldur" diyip profile
            gitmenin bir yolunu sunmuyordu.

            Kalan tek gerçek bilgi şu: profil boşken eşleşme puanları anlamsız
            çıkıyor ve kullanıcı nedenini bilmiyor. O yüzden yalnızca profil
            eksikken, tek satır ve dokununca profili açan bir çubuk kaldı.
            Profil tamamlandığında hiçbir şey gösterilmiyor.
          */}
          {cvCagrisiGoster && (
            <div className="flex w-full items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 py-1.5 pl-3 pr-1.5">
              <p className="min-w-0 flex-1 text-xs font-semibold text-blue-900 sm:text-sm">
                Başvurularında kullanabileceğin CV’ni oluştur.
              </p>
              <button
                type="button"
                onClick={onCvOlustur}
                className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-xl bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm"
              >
                CV’mi oluştur
              </button>
              <button
                type="button"
                onClick={() => {
                  setCvCagrisiKapali(true);
                  try {
                    cvCagrisiniKapat(window.localStorage, student!.id);
                  } catch {
                    /* Depo kapalı: bu oturumda kapalı kalıyor. */
                  }
                }}
                aria-label="CV çağrısını kapat"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-blue-800/70 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            </div>
          )}
          {student && !cvCagrisiGoster && profileCompletion < 100 && (
            <button
              type="button"
              onClick={onGoToProfile}
              className="w-full flex items-center gap-3 p-3 rounded-2xl border border-blue-100 bg-blue-50/70 text-left cursor-pointer hover:bg-blue-100/70 transition-colors"
            >
              {/*
                Yüzde tek başına ne yapılacağını söylemiyor. Kalan adım
                sayısı eyleme dönük: "iki alan doldur" ile "%70" aynı bilgi
                değil.
              */}
              <span className="shrink-0 text-xs font-bold text-blue-700 tabular-nums">
                %{profileCompletion}
              </span>
              <span className="shrink-0 text-[11px] font-semibold text-blue-700/80">
                {profileChecks.filter((tamam) => !tamam).length} adım kaldı
              </span>
              <span className="flex-1 h-1.5 rounded-full bg-blue-200/70 overflow-hidden">
                <span
                  className="block h-full rounded-full bg-blue-600"
                  style={{ width: `${profileCompletion}%` }}
                />
              </span>
              <span className="shrink-0 text-xs font-semibold text-blue-800">
                Profilini tamamla →
              </span>
            </button>
          )}
      {/*
        FİLTRE PANELİ

        Eskiden tek bir kutuydu: çalışma türü hapları, iki onay kutusu ve
        sıralama menüsü yan yana duruyordu. Filtre sayısı arttıkça bu düzen
        tutmuyor — hangi seçeneğin neyi süzdüğü belirsizleşiyor.

        Şimdi her ölçüt kendi başlıklı bloğunda: Alan, Konum, Çalışma
        tercihi, İlan türü, Tarih, İlan özellikleri, Şirket. Kişi aradığı ölçütü başlığından
        buluyor.

        Sıralama buradan çıkarıldı; ilan listesinin başına taşındı. Sıralama
        bir süzgeç değil — hiçbir ilanı elemiyor, sadece diziyor. Süzgeçlerin
        arasında durması ikisini aynı şey sanmaya yol açıyordu.
      */}
      {/*
        Kap telefonda yalnız panel AÇIKKEN çiziliyor; kapalıyken kenarlığı
        ince bir çizgi olarak görünüyordu.
      */}
      {/*
        MASAÜSTÜ KAYDIRMA (10 Ekim 2026): sol sütun zaten yapışkan
        (`lg:sticky lg:top-4`). Panel ekrandan uzunsa artık KENDİ İÇİNDE
        kayıyor; sayfa ikinci bir kaydırma çubuğu kazanmıyor. Telefonda
        sınıflar aynı — yeni olanların hepsi `lg:` önekli.
      */}
      <div ref={suzgecPaneliRef} className={`${filtreAcik ? 'block' : 'hidden'} ${anaGiris ? 'lg:block' : 'lg:flex lg:flex-col lg:[&>*]:shrink-0'} bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:overscroll-contain lg:shadow-sm lg:[scrollbar-width:thin]`}>

        {/*
          ---- başlık: yalnızca geniş ekran ----

          Mobilde açma/kapama düğmesi arama kutusunun yanına taşındı; burada
          bir başlık daha bırakmak aynı kontrolü iki kez göstermek olurdu.
        */}
        <div className="hidden lg:flex items-center gap-2 px-5 pt-4 pb-3">
          <button
            type="button"
            onClick={() => setFiltreAcik((o) => !o)}
            aria-expanded={filtreAcik}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer lg:cursor-default"
          >
            <SlidersHorizontal className="w-5 h-5 text-gray-800 shrink-0" />
            <span className="text-lg font-bold tracking-tight text-gray-900">Filtreler</span>
            {panelSuzgecSayisi > 0 && (
              <span
                className={
                  anaGiris
                    ? 'text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-blue-600 text-white leading-none shrink-0'
                    : 'flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold tabular-nums text-white'
                }
              >
                {panelSuzgecSayisi}
                <span className="sr-only"> süzgeç açık</span>
              </span>
            )}
            {/* Ok yalnızca mobilde: geniş ekranda panel zaten hep açık. */}
            <ChevronDown
              className={`lg:hidden w-4 h-4 text-gray-400 shrink-0 ml-auto transition-transform ${
                filtreAcik ? 'rotate-180' : ''
              }`}
            />
          </button>
          {/*
            Referans tasarımda "Temizle" her zaman görünür bir kenarlıklı düğme.
            Açık süzgeç yokken basılamaz (devre dışı) — basınca hiçbir şey
            olmayan etkin bir düğme yanıltırdı. Bu satır yalnız masaüstünde.
          */}
          <button
            type="button"
            onClick={paneliTemizle}
            disabled={panelSuzgecSayisi === 0}
            className="shrink-0 rounded-md px-1 py-1 text-sm font-semibold text-blue-600 hover:underline enabled:cursor-pointer disabled:text-gray-400 disabled:no-underline"
          >
            Temizle
          </button>
        </div>

        {/*
          ARAMA PANELDE (22 Aralık 2026 tasarımı, yalnız /staj-ilanlari
          masaüstü): orta sütundaki büyük kutunun yerine; aynı `searchQuery`.

          27 Aralık 2026: öğrencide kalktı, üst çubuktaki arama aynı listeyi
          süzüyor. Şirket hesabının üst çubuğu ADAY arıyor (Header); orada
          kutu kalıyor, yoksa sayfa aramasız olurdu.
        */}
        {!anaGiris && Boolean(kendiSirketId) && (
          <div role="search" className="hidden border-t border-gray-100 px-5 pb-4 pt-3 lg:block">
            <label htmlFor="ilan-arama-genis" className="text-[15px] font-bold text-gray-900">
              Ara
            </label>
            <div className="relative mt-2">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="ilan-arama-genis"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Staj, pozisyon veya şirket ara"
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-2 text-sm text-slate-900 placeholder:text-ellipsis placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        )}

        {/*
          "BU ARAMAYI KAYDET" — FİLTRE VARKEN

          Süzgeç başlığının hemen altında: kullanıcı filtreyi kurduğu
          yerde kaydediyor. Boş filtrede bileşen kendini hiç çizmiyor
          (bkz. `filtreBosMu`) — "bütün ilanlar"ı kaydetmek her gün her
          ilanı e-postalamak olurdu.
        */}
        {/*
          ALAN SEÇİLİYKEN "KAYDET" ÇİZİLMİYOR

          Kayıtlı aramanın sözleşmesi (lib/kayitli-arama.mjs) ve onu okuyan
          günlük özet işçisi alanı henüz bilmiyor. Düğme kalsaydı kayıt alanı
          sessizce düşürür ve e-posta, ekrandaki listede olmayan ilanları
          getirirdi. Sözleşme alanı taşıyana kadar düğme yok. Son başvuru
          süzgeci ve "Sana Uygun" için de aynısı geçerli.

          /staj-ilanlari geniş ekranında düğme burada DEĞİL, "N ilan"
          satırında (28 Aralık 2026); ekranda tek tane. Orada düğme bu
          süzgeçlerle de duruyor, kaydedilemeyeni adıyla söylüyor.
        */}
        {onToast && (anaGiris || !genisEkran) && seciliAlanlar.length === 0 && sonBasvuruSecimi === 'all' && !uygunAcik && (
          <div className="px-3 pb-3">
            <AramayiKaydet
              sade={!anaGiris}
              filtreler={kanonikFiltreler}
              kaydedilemeyen={kaydedilemeyenSuzgecler}
              studentId={student?.id ?? null}
              onToast={onToast}
              onGirisGerekli={aramaKaydetGirisi}
              onNavigate={onNavigate}
            />
          </div>
        )}

        {/*
          Süzgeçler. Mobilde `filtreAcik` kapalıyken çizilmiyor; geniş ekranda
          `lg:block` her durumda gösteriyor.
        */}
        <div
          className={`${filtreAcik ? 'block' : 'hidden'} divide-y divide-gray-100 border-gray-100 lg:flex lg:flex-col lg:divide-y-0 lg:border-t`}
        >

        {/*
          Mobilde "Temizle" panelin içinde: başlık satırı orada olmadığı için
          süzgeçleri sıfırlamanın başka yolu kalmıyordu.
        */}
        {acikSuzgecSayisi > 0 && (
          <div className="lg:hidden flex items-center justify-between px-4 py-2.5">
            <span className="text-xs font-semibold text-gray-500">
              {acikSuzgecSayisi} süzgeç açık
            </span>
            <button
              type="button"
              onClick={suzgecleriTemizle}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Temizle
            </button>
          </div>
        )}

        {/*
          ---- alan ----

          YERİ: bölüm sorusunun hemen altı, konumun üstü. Alan ilanın NE İŞ
          olduğunu söylüyor; kişi önce hangi işe baktığını, sonra nerede
          olduğunu daraltıyor. Bölüm sorusu panelin başında kaldı (onaylanan
          düzen), ama o bir sıralama — ilan elemiyor. Bu blok eliyor.

          Çoklu seçim, "herhangi biri": iki alanlı ilan iki seçenekte de
          sayılıyor. Uzun liste şirket bloğundaki gibi kendi içinde
          kayıyor: 24 seçenek 44 piksellik satırlarla 1056 piksel eder ve
          konum, tür, tarih blokları o kadar aşağı itilirdi.
        */}
        {/* ---- bölüm: ilan metninde açıkça yazan bölüm (lib/ilan-bolumu) ---- */}
        {/*
          /staj-ilanlari MASAÜSTÜ SIRASI (22 Aralık 2026 tasarımı): Çalışma
          Türü, Şehir, Çalışma Modeli, Alan, Şirket, Üniversite Bölümü; sonra
          tasarımda karşılığı olmayan ama sitede çalışan süzgeçler (Tarih,
          Dönem, zorunlu/gönüllü) kaldırılmadan en alta; en sonda Ücretli
          anahtarı. Yalnız `lg:order`; telefondaki sıra ve ana sayfa aynı.
          Bloklar seçim yokken kapalı başlıyor (Çalışma Türü hariç): sekiz
          açık blok paneli ekranın birkaç katına uzatıyordu.
        */}
        <FiltreBlogu baslik="Bölüm" ikon={<BookOpen />} masaustuBaslik={anaGiris ? undefined : 'Üniversite Bölümü'} varsayilanAcik={acikBolumler.length > 0} sinif={SIRA.bolum}>
          <div className="relative">
            <select
              value={acikBolumler[0] ?? ''}
              onChange={(e) => bolumSec(e.target.value)}
              aria-label="Bölüm seç"
              className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:border-blue-600 appearance-none cursor-pointer"
            >
              <option value="">Tüm bölümler</option>
              {BOLUM_SECENEKLERI.map(([slug, ad]) => (
                <option key={slug} value={slug}>
                  {ad}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
            Başka bölüm isteyen ilanlar çıkar. Bölümünü yazan ilanlar önce gelir; bölüm yazmayan ilanlar "{BOLUM_YOK}" başlığıyla sonra, bölümüne yakın olanlar üstte.
          </p>
        </FiltreBlogu>

        {!anaGiris && (
          <div className="hidden px-5 py-3 lg:order-5 lg:block">
            <button
              type="button"
              aria-expanded={dahaFazlaFiltre}
              onClick={() => setDahaFazlaFiltre((o) => !o)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-bold text-blue-700 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {dahaFazlaFiltre ? 'Daha az filtre' : 'Daha fazla filtre'}
              {!dahaFazlaFiltre && gizliSecimSayisi > 0 && ` (${gizliSecimSayisi} seçili)`}
            </button>
          </div>
        )}

        {alanSecenekListesi.length > 0 && (
          <FiltreBlogu baslik="Alan" masaustuBaslik={anaGiris ? 'Alan / Departman' : 'Sektör'} ikon={<BookOpen />} sinif={anaGiris ? 'lg:-order-2' : SIRA.alan} varsayilanAcik={anaGiris || seciliAlanlar.length > 0}>
            <div className="relative mb-1 hidden lg:block">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={bolumAramasi}
                onChange={(e) => setBolumAramasi(e.target.value)}
                placeholder="Alan ara..."
                aria-label="Alan ara"
                className="w-full min-h-10 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            {/*
              Liste ve masaüstündeki "Daha fazla göster" TEK sarmalayıcıda:
              düğme telefonda gizli ama bloğun son çocuğu olsaydı `space-y`
              listenin altına 8 piksel ekliyordu (ölçüldü, 390 px).
            */}
            <div>
            <div className="space-y-0.5 max-h-56 overflow-y-auto -mr-1 pr-1 lg:max-h-none lg:overflow-visible lg:mr-0 lg:pr-0">
              {alanSecenekListesi.map((a, sira) => {
                const sorgu = bolumAramasi.trim().toLocaleLowerCase('tr-TR');
                const secili = seciliAlanlar.includes(a.id);
                const masaustundeGizli = sorgu
                  ? !a.ad.toLocaleLowerCase('tr-TR').includes(sorgu)
                  : !bolumTumu && sira >= BOLUM_ILK && !secili;
                return (
                <div key={a.id} className={masaustundeGizli ? 'lg:hidden' : undefined}>
                <SecenekSatiri
                  key={a.id}
                  tip="checkbox"
                  etiket={a.ad}
                  adet={a.adet}
                  secili={seciliAlanlar.includes(a.id)}
                  onChange={() => alanSec(a.id)}
                  satirKir
                />
                </div>
                );
              })}
            </div>
            {!bolumAramasi.trim() && alanSecenekListesi.length > BOLUM_ILK && (
              <button
                type="button"
                onClick={() => setBolumTumu((o) => !o)}
                aria-expanded={bolumTumu}
                className="hidden lg:inline-flex items-center gap-1 pt-1 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                {bolumTumu ? 'Daha az göster' : 'Daha fazla göster'}
                <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${bolumTumu ? 'rotate-180' : ''}`} />
              </button>
            )}
            </div>
          </FiltreBlogu>
        )}

        {/* ---- konum: Türkiye'de şehir, dışında ülke (A paketi, 26 Eylül 2026) ---- */}
        <FiltreBlogu
          baslik={seciliBolge === 'turkiye' ? 'Şehir' : 'Ülke'}
          masaustuBaslik={anaGiris ? 'Konum' : seciliBolge === 'turkiye' ? 'Şehir' : 'Ülke'}
          ikon={<MapPin />}
          sinif={anaGiris ? 'lg:-order-1' : SIRA.konum}
          varsayilanAcik={anaGiris || selectedCity !== 'all'}
        >
          {/*
            MASAÜSTÜ LOKASYON (17 Aralık 2026 tasarımı): bölge seçimi
            (varsayılan Türkiye) arama satırından buraya taşındı; Türkiye'de
            şehirler sayılarıyla tek seçimli liste, ilk dördü ve "Daha fazla
            göster". Telefonda bölge hapları ve şehir kutusu olduğu gibi.
          */}
          {/* /staj-ilanlari'da bölge orta sütundaki haplarda; aynı süzgeç ikinci kez çizilmiyor. */}
          <ul aria-label="Bölge" className={anaGiris ? 'hidden grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 lg:grid' : 'hidden'}>
            {[BOLGE_HAPLARI[1], BOLGE_HAPLARI[2], BOLGE_HAPLARI[0]].map((b) => {
              const aktif = seciliBolge === b.id && (b.id !== 'tumu' || selectedCompanies.length === 0);
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => bolgeSec(b.id)}
                    className={`flex min-h-8 w-full cursor-pointer items-center justify-center rounded-lg px-1 text-xs font-semibold transition-colors ${
                      aktif ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {b.id === 'tumu' ? 'Tümü' : b.etiket}
                  </button>
                </li>
              );
            })}
          </ul>
          {/*
            Ülke şehrin ÜSTÜNDE: kapsamı geniş olan önce geliyor. Kişi önce
            hangi ülkenin ilanlarına baktığını seçiyor, sonra o ülkenin
            içinden şehir daraltıyor.

            `onCountryChange` verilmemişse seçici hiç çizilmiyor: değiştirmesi
            bir işe yaramayan bir kutu göstermek yanıltıcı olur.
          */}
          {onCountryChange && seciliBolge !== 'turkiye' && (
            <ListingCountrySelector
              value={yurtdisiSecili ? 'yurtdisi' : countrySelection}
              countries={seciliBolge === 'yurtdisi' ? countryFacets.filter((u) => u.code !== 'TR') : countryFacets}
              yurtdisi={seciliBolge === 'yurtdisi'}
              onChange={ulkeDegistir}
            />
          )}
          {seciliBolge === 'turkiye' && (
            <div className="relative mt-2 hidden lg:block">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={sehirAramasi}
                onChange={(e) => setSehirAramasi(e.target.value)}
                placeholder="Şehir ara..."
                aria-label="Şehir ara"
                className="w-full min-h-10 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          )}
          {seciliBolge === 'turkiye' && (
            <div className="hidden lg:block">
              {[
                { id: 'all', etiket: 'Tüm Türkiye', adet: undefined as number | undefined },
                ...cityOptions,
                /* İlanı olmayan il seçiliyse (telefondaki kutudan) listede de görünsün. */
                ...(selectedCity !== 'all' && !cityOptions.some((c) => c.id === selectedCity)
                  ? [{ id: selectedCity, etiket: selectedCity, adet: 0 }]
                  : []),
              ].map((sehir, sira) => {
                const secili = selectedCity === sehir.id;
                const sehirSorgusu = sehirAramasi.trim().toLocaleLowerCase('tr-TR');
                if (sehirSorgusu) {
                  if (sehir.id === 'all' || !sehir.etiket.toLocaleLowerCase('tr-TR').includes(sehirSorgusu)) return null;
                } else if (!sehirTumu && sira > SEHIR_ILK && !secili) return null;
                return (
                  <SecenekSatiri
                    key={sehir.id}
                    tip="radio"
                    etiket={sehir.etiket}
                    adet={sehir.adet}
                    secili={secili}
                    onChange={() => setSelectedCity(sehir.id)}
                  />
                );
              })}
              {cityOptions.length > SEHIR_ILK && !sehirAramasi.trim() && (
                <button
                  type="button"
                  onClick={() => setSehirTumu((o) => !o)}
                  aria-expanded={sehirTumu}
                  className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  {sehirTumu ? 'Daha az göster' : 'Daha fazla göster'}
                  <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${sehirTumu ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          )}
          {/* Son tasarım: Konum'da "Uzaktan" kutusu; "Çalışma modeli"ndeki Remote ile aynı süzgeç. */}
          {/* /staj-ilanlari'da Uzaktan yalnız Çalışma Modeli'nde: aynı süzgeç iki yerde olmasın. */}
          <div className={anaGiris ? 'mt-1 hidden border-t border-gray-100 pt-1 lg:block' : 'hidden'}>
            <SecenekSatiri
              tip="checkbox"
              etiket="Uzaktan"
              adet={workTypeCounts['Remote'] ?? 0}
              secili={workTypes.includes('Remote')}
              onChange={() => calismaSec('Remote')}
            />
          </div>
          {seciliBolge === 'turkiye' && (
          <div className="relative lg:hidden">
            <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Şehir seç"
              className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 focus:outline-none focus:border-blue-600 appearance-none cursor-pointer"
            >
              <option value="all">Tüm Türkiye</option>
              {cityOptions.map((sehir) => (
                <option key={sehir.id} value={sehir.id}>
                  {sehir.etiket} ({sehir.adet})
                </option>
              ))}
              {ilansizIller.length > 0 && (
                <optgroup label="İlanı olmayan iller">
                  {ilansizIller.map((il) => (
                    <option key={il} value={il}>
                      {il}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          )}
        </FiltreBlogu>

        {/* ---- çalışma biçimi: "Uzaktan" burada, staj türünde değil ---- */}
        <FiltreBlogu
          baslik="Çalışma biçimi"
          masaustuBaslik="Çalışma modeli"
          ikon={<Home />}
          varsayilanAcik={workTypes.length > 0}
          sinif={SIRA.calisma}
        >
          <div className="space-y-0.5">
            {[
              { id: 'On-site', etiket: 'İş yerinde', masaustu: 'Ofiste' },
              { id: 'Remote', etiket: 'Uzaktan', masaustu: undefined },
              { id: 'Hybrid', etiket: 'Hibrit', masaustu: undefined },
            ].map((tur) => {
              const adet = workTypeCounts[tur.id] ?? 0;
              if (adet === 0 && !workTypes.includes(tur.id)) return null;
              return (
                <SecenekSatiri
                  key={tur.id}
                  tip="checkbox"
                  etiket={tur.etiket}
                  masaustuEtiket={tur.masaustu}
                  adet={adet}
                  secili={workTypes.includes(tur.id)}
                  onChange={() => calismaSec(tur.id)}
                />
              );
            })}
          </div>
        </FiltreBlogu>

        {/* ---- ilan türü ---- */}
        {/*
          VARSAYILAN SEÇİM YOK (kullanıcı kararı, 26 Eylül 2026): hiçbir
          tür önceden işaretli değil, liste her türü gösteriyor. Öğrenci
          buradan daraltıyor. Sınıflandırılmamış kayıtlar kendi
          seçeneğinde: kanıtsız kayda "staj" demek sınıfı uydurmak olurdu.

          Sayısı sıfır olan seçenek çizilmiyor (işaretliyse duruyor):
          boş bir kutu, orada bir şey olduğunu düşündürür.
        */}
        <FiltreBlogu
          baslik="Staj türü"
          masaustuBaslik="Çalışma Türü"
          ikon={<FileText />}
          sinif={anaGiris ? 'lg:-order-3' : SIRA.tur}
        >
          {/* Seçenekler ilanlarla geliyor: beklerken bir satırlık yer duruyor, alttaki süzgeçler kaymıyor. */}
          <div className={`space-y-0.5${yurtdisiBekleniyor && !anaGiris ? ' lg:min-h-[38px]' : ''}`}>
            {/*
              Son masaüstü tasarımı (17 Aralık 2026): Staj, Part-time, Tam
              zamanlı, MT Programı ve Yetiştirilmek Üzere masaüstünde her
              zaman listede (ilanı yoksa 0 yazıyor). Telefonda eskisi gibi
              yalnız ilanı olan türler. Başka süzgeç yokken sayı sunucunun
              tür dağılımından (bütün sayfalar), varsa yüklenen ilanlardan.
            */}
            {[
              { id: 'staj', etiket: 'Staj', masaustundeHep: true },
              { id: 'part_time', etiket: 'Part-time', masaustundeHep: true },
              { id: 'tam_zamanli', etiket: 'Tam zamanlı', masaustundeHep: true },
              { id: 'uzun_donem', etiket: 'Uzun dönem staj', masaustundeHep: false },
              { id: 'mt', etiket: 'Yönetici adayı (MT)', masaustu: 'MT Programı', masaustundeHep: true },
              { id: 'trainee', etiket: 'Trainee', masaustu: 'Yetiştirilmek Üzere', masaustundeHep: true },
              { id: 'erken_kariyer', etiket: 'Erken kariyer', masaustundeHep: false },
              { id: 'siniflandirilmadi', etiket: 'Sınıflandırılmadı', masaustundeHep: false },
            ].map((tur) => {
              const adet =
                tipFacets && !daraltmaVar
                  ? (tipFacets.find((satir) => satir.tip === tur.id)?.count ?? 0)
                  : (ilanTipiSayimlari[tur.id] ?? 0);
              const gorunur = adet > 0 || ilanTipleri.includes(tur.id);
              /*
                /staj-ilanlari (22 Aralık 2026): masaüstünde de yalnız ilanı
                olan tür; "Part-time 0" seçilince boş liste açan bir kutuydu.
                Ana sayfanın onaylı tasarımı (hep listede) değişmedi.
              */
              if (!gorunur && !(tur.masaustundeHep && anaGiris)) return null;
              /*
                "Sınıflandırılmadı" bizim iç durumumuz, öğrenciye bir şey
                söylemiyor (27 Aralık 2026): geniş ekranda yalnız seçiliyken
                duruyor ki kaldırılabilsin.
              */
              const dardaKalan = !anaGiris && tur.id === 'siniflandirilmadi' && !ilanTipleri.includes(tur.id);
              const satir = (
                <SecenekSatiri
                  key={tur.id}
                  tip="checkbox"
                  etiket={tur.etiket}
                  masaustuEtiket={'masaustu' in tur ? tur.masaustu : undefined}
                  adet={adet}
                  secili={ilanTipleri.includes(tur.id)}
                  onChange={() =>
                    setIlanTipleri((onceki) =>
                      onceki.includes(tur.id)
                        ? onceki.filter((x) => x !== tur.id)
                        : [...onceki, tur.id],
                    )
                  }
                />
              );
              if (dardaKalan) return <div key={tur.id} className="lg:hidden">{satir}</div>;
              return gorunur ? (
                satir
              ) : (
                <div key={tur.id} className="hidden lg:block">
                  {satir}
                </div>
              );
            })}
          </div>
        </FiltreBlogu>

        {/* ---- tarih ---- */}
        <FiltreBlogu baslik="Tarih" masaustuBaslik={anaGiris ? undefined : 'Eklenme Tarihi'} ikon={<Calendar />} varsayilanAcik={dateRange !== 'all'} sinif={SIRA.tarih}>
          <div className="space-y-0.5">
            {[
              { id: 'all', etiket: 'Tümü' },
              { id: '1', etiket: 'Son 24 saat' },
              { id: '3', etiket: 'Son 3 gün' },
              { id: '7', etiket: 'Son 7 gün' },
              { id: '30', etiket: 'Son 30 gün' },
            ].map((a) => (
              <SecenekSatiri
                key={a.id}
                tip="radio"
                etiket={a.etiket}
                /* Sayı yalnız geniş ekranda: telefondaki panel olduğu gibi. */
                adet={genisEkran ? zamanSayilari?.eklenme[a.id] : undefined}
                secili={dateRange === a.id}
                onChange={() => setDateRange(a.id as typeof dateRange)}
              />
            ))}
          </div>
        </FiltreBlogu>

        {/* ---- son başvuru tarihi: yalnız /staj-ilanlari masaüstü ---- */}
        {!anaGiris && (
          <FiltreBlogu baslik="Son Başvuru Tarihi" ikon={<Calendar />} varsayilanAcik={false} sinif={dahaFazlaFiltre ? 'hidden lg:order-8 lg:block' : 'hidden'}>
            <div className="space-y-0.5">
              <SecenekSatiri tip="radio" etiket="Tümü" secili={sonBasvuruSecimi === 'all'} onChange={() => setSonBasvuruSecimi('all')} />
              {SON_BASVURU_SECENEKLERI.map((a) => {
                const adet = zamanSayilari?.sonBasvuru[a.id];
                /* İlanı olmayan seçenek çizilmiyor (seçiliyse duruyor), diğer bloklarla aynı kural. */
                if (adet === 0 && sonBasvuruSecimi !== a.id) return null;
                return (
                  <SecenekSatiri
                    key={a.id}
                    tip="radio"
                    etiket={a.etiket}
                    adet={adet}
                    secili={sonBasvuruSecimi === a.id}
                    onChange={() => setSonBasvuruSecimi(a.id)}
                  />
                );
              })}
            </div>
          </FiltreBlogu>
        )}

        {/* ---- ilan özellikleri ---- */}
        {(mandatoryCount > 0 || voluntaryCount > 0 || paidCount > 0 || onlyMandatory || onlyVoluntary || onlyPaid) && (
          <FiltreBlogu
            baslik="İlan özellikleri"
            ikon={<ListChecks />}
            varsayilanAcik={onlyMandatory || onlyVoluntary || onlyPaid}
            sinif={
              anaGiris
                ? undefined
                : /* Ücretli masaüstünde kendi anahtarında; yalnız o kalırsa blok masaüstünde boş görünürdü. */
                  mandatoryCount > 0 || voluntaryCount > 0 || onlyMandatory || onlyVoluntary
                  ? SIRA.ozellik
                  : 'lg:hidden'
            }
          >
            <div className="space-y-0.5">
              {(mandatoryCount > 0 || onlyMandatory) && (
                <SecenekSatiri
                  tip="checkbox"
                  etiket="Zorunlu staja uygun"
                  adet={mandatoryCount}
                  secili={onlyMandatory}
                  onChange={() => setOnlyMandatory(!onlyMandatory)}
                />
              )}
              {(voluntaryCount > 0 || onlyVoluntary) && (
                <SecenekSatiri
                  tip="checkbox"
                  etiket="Gönüllü staja uygun"
                  adet={voluntaryCount}
                  secili={onlyVoluntary}
                  onChange={() => setOnlyVoluntary(!onlyVoluntary)}
                />
              )}
              {(paidCount > 0 || onlyPaid) && (
                <div className={anaGiris ? undefined : 'lg:hidden'}>
                  <SecenekSatiri
                    tip="checkbox"
                    etiket="Ücretli"
                    adet={paidCount}
                    secili={onlyPaid}
                    onChange={() => setOnlyPaid(!onlyPaid)}
                  />
                </div>
              )}
            </div>
          </FiltreBlogu>
        )}

        {/* ---- dönem: yalnız kaynakta açıkça yazan ve hâlâ açık ---- */}
        <FiltreBlogu baslik="Dönem" ikon={<Calendar />} varsayilanAcik={Boolean(donem)} sinif={SIRA.donem}>
          {donemSecenekleriListe.length > 0 || donem ? (
            <div className="space-y-0.5">
              {donemSecenekleriListe.map(([d, n]) => (
                <SecenekSatiri
                  key={d}
                  tip="radio"
                  etiket={d}
                  adet={n}
                  secili={donem === d}
                  onChange={() => setDonem(donem === d ? '' : d)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{hasMoreCountriesPage ? 'Dönemler yükleniyor…' : DONEM_YOK}</p>
          )}
        </FiltreBlogu>

        {/* ---- şirket ---- */}
        {companyOptions.length > 1 && (
          <FiltreBlogu baslik="Şirket" ikon={<Building2 />} varsayilanAcik={selectedCompanies.length > 0} sinif={SIRA.sirket}>
            {/*
              Arama kutusu yalnızca liste uzunsa. Sekiz şirket varken arama
              kutusu koymak, aramaya gerek olmayan bir yere kutu koymak olur.
            */}
            {companyOptions.length > 8 && (
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Şirket ara"
                  aria-label="Şirket ara"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600"
                />
              </div>
            )}
            <div className="space-y-0.5 max-h-56 overflow-y-auto -mr-1 pr-1">
              {gorunenSirketler.length === 0 ? (
                <p className="text-xs text-gray-600 py-1">Eşleşen şirket yok.</p>
              ) : (
                gorunenSirketler.map((s) => (
                  <SecenekSatiri
                    key={s.ad}
                    tip="checkbox"
                    etiket={s.ad}
                    adet={s.adet}
                    secili={selectedCompanies.includes(s.ad)}
                    onChange={() => sirketSec(s.ad)}
                  />
                ))
              )}
            </div>
          </FiltreBlogu>
        )}

        {/*
          ÜCRETLİ İLANLAR ANAHTARI — /staj-ilanlari masaüstü (22 Aralık 2026
          tasarımı). Aynı `onlyPaid` durumu; telefonda süzgeç "İlan
          özellikleri"ndeki kutuda kalıyor. Ücretli ilan yoksa (ve seçili
          değilse) çizilmiyor: basınca boş liste açan bir anahtar yanıltırdı.
        */}
        {!anaGiris && dahaFazlaFiltre && (paidCount > 0 || onlyPaid) && (
          <div className="hidden items-center gap-3 px-5 py-3 lg:order-11 lg:flex">
            <DollarSign aria-hidden className="h-5 w-5 shrink-0 text-gray-700" />
            <span id="ucretli-anahtari-etiket" className="flex-1 text-[15px] font-bold text-gray-900">
              Ücretli İlanlar
            </span>
            <span className="text-xs text-gray-600 tabular-nums">{paidCount}</span>
            <button
              type="button"
              role="switch"
              aria-checked={onlyPaid}
              aria-labelledby="ucretli-anahtari-etiket"
              onClick={() => setOnlyPaid(!onlyPaid)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                onlyPaid ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                aria-hidden
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  onlyPaid ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        )}

        {/*
          Mobilde paneli kapatan düğme.

          Kişi filtreyi ayarladıktan sonra sonuçları görmek istiyor; paneli
          elle kapatmak için yukarı kaydırmak zorunda kalmasın diye kaç ilan
          kaldığını da söyleyip burada kapatıyoruz.
        */}
        <div className="lg:hidden p-3">
          <button
            type="button"
            onClick={() => setFiltreAcik(false)}
            className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            {/*
              Başlık, şerit "Tümü" ve bu düğme aynı sayıyı söylemek zorunda.
              Burada yüklenmiş adet yazılınca (24) başlıktaki gerçek toplam
              (62) yalanlanıyor ve kişi listenin bittiğini sanıyordu — düzeltilen
              hatanın aynısı, sadece başka bir yerde. Tek kaynak:
              gosterilecekToplam, ikinci bir hesap yok.
            */}
            {sonucSayisi !== null ? `${sonucSayisi} ilanı göster` : 'Sonuçları göster'}
          </button>
        </div>
        </div>
        {/*
          MASAÜSTÜ "FİLTRELERİ UYGULA (N)" (16 Aralık 2026, bilgisayar tasarımı)

          Süzgeçler seçildiği anda uygulanıyor; düğme ikinci bir durum
          tutmuyor. Panelin altına yapışık duruyor, sayısı listeyle aynı
          (`sonucSayisi ?? gosterilecekToplam`, yan sütundaki "Açık İlan")
          ve basınca listenin başına götürüyor. Telefondaki düğme yukarıda.
        */}
        {/* /staj-ilanlari'da yok (22 Aralık 2026 tasarımı): süzgeçler zaten seçildiği anda uygulanıyor. */}
        <div className={`sticky bottom-0 hidden border-t border-gray-100 bg-white p-4${anaGiris ? ' lg:block' : ''}`}>
          <button
            type="button"
            onClick={() => siralamaCubuguRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <Filter aria-hidden className="h-4 w-4" />
            Filtreleri Uygula ({(sonucSayisi ?? gosterilecekToplam).toLocaleString('tr-TR')})
          </button>
        </div>
      </div>
        {/*
          "İlanlar nereden geliyor" kutusu sağ sütuna taşındı.

          Burada yalnızca giriş yapmamış ziyaretçiye gösteriliyordu; giriş
          yapan kişi aynı bilgiyi hiç görmüyordu. Üstelik başlığın altındaki
          paragraf da aynı şeyi söylüyordu — aynı cümle sayfada iki yerdeydi.
          Tek kopya kaldı ve herkese görünüyor.
        */}
        </div>

        <div className="min-w-0 lg:col-span-6">
          {/*
            BAŞLIK VE ŞERİTLER KENDİ RİTMİNDE

            Sütunun tamamı `space-y-4` idi ve liste de o ritmin bir
            üyesiydi: ilk karta 16 piksel üst boşluk düşüyordu, sonraki
            kartların arasında ise boşluk değil 1 pikselik çizgi vardı.
            Ölçüldü (375 px): şerit alt çizgisinden ilk kartın kurum
            satırına 43 piksel, sonrakilerde 27.

            Boşluk `space-y` ile MARGIN olarak veriliyordu; listeye
            `padding-top: 0` demek onu götürmüyor. Bu yüzden ritim
            bölündü: başlık ve şeritler kendi `space-y-4` kabında,
            liste onun dışında ve kendi üst boşluğunu açıkça veriyor
            (ui/tokens · LISTE_BLOGU). Negatif kenar boşluğu yok;
            listeye düşen bir margin de yok.
          */}
          {/*
            TELEFONDA ŞERİT ÜST ÇUBUĞA YASLI

            Onaylanan düzende üst çubuğun çizgisinin hemen altında küre
            şeridi başlıyor. Başlık satırı telefonda görünür bir şey
            taşımıyordu (başlık `sr-only`, not `sm:` üstünde) ama `pt-4` ve
            `space-y-4` ile 32 piksellik boş bir bant bırakıyordu; o satır
            telefonda gizli ve ritim `sm:` üstünde başlıyor. Ekran okuyucu
            için liste başlığı satırın DIŞINDA, her genişlikte erişilebilir.
          */}
          <div className="space-y-0 sm:space-y-4 lg:space-y-2.5">
          {/*
            KISA GİRİŞ (A paketi, 26 Eylül 2026) — hero değil, iki satır.

            Açıklama gerçek veriyle ölçüldü: yayındaki ilanların hepsi
            şirketlerin kariyer sayfalarından derleniyor (elle ya da
            otomatik) ve StajımVar'da yayımlanıyor. Kayıt ya da süzgeç
            istemiyor; ilk kart 390 px'te ilk ekranda kalıyor.
          */}
          {/*
            MASAÜSTÜ (10 Ekim 2026, referans tasarım): açık mavi tonlu bir
            başlık kartı ve sağda çanta simgesi. Telefon ve tablet (`sm:`)
            eskisi gibi iki satır — yeni sınıfların hepsi `lg:` önekli.
            Simge süs: `aria-hidden`, metin onsuz da eksiksiz.
          */}
          <div
            data-ana-kart={anaGiris ? '' : undefined}
            className={
              anaGiris
                ? 'relative mt-3 overflow-hidden rounded-3xl border border-blue-100 bg-[#eef4fc] shadow-xs sm:mt-0 lg:min-h-[10rem] lg:border-0 lg:bg-gradient-to-r lg:from-[#0b3fb8] lg:via-blue-600 lg:to-blue-500 lg:shadow-sm'
                : /*
                  /staj-ilanlari masaüstü (22 Aralık 2026 tasarımı): liste
                  büyük arama kutusuyla başlıyor; başlık kartı görselden
                  kalktı, h1 ve açıklama DOM'da (ön render'daki h1 ile aynı).
                */
                  'relative -mx-4 px-4 pb-2 pt-4 sm:mx-0 sm:px-0 sm:pb-0 sm:pt-0 lg:sr-only'
            }
          >
            {anaGiris && (
              /*
                Fotoğraf kullanıcının gönderdiği görselden (public/anasayfa-gorselleri,
                kaynak.json). Görseldeki yazılar kırpıldı; metin aşağıda gerçek
                HTML. Sol kenar maskeyle arka plana karışıyor, telefonda metin
                fotoğrafın üstüne binebiliyor.
              */
              <picture>
                <source
                  type="image/avif"
                  srcSet={ANASAYFA_FOTOGRAFI.avifSrcset}
                  sizes={ANASAYFA_FOTOGRAFI.sizes}
                />
                <img
                  src={ANASAYFA_FOTOGRAFI.webpSrc}
                  srcSet={ANASAYFA_FOTOGRAFI.webpSrcset}
                  sizes={ANASAYFA_FOTOGRAFI.sizes}
                  width={664}
                  height={670}
                  alt=""
                  aria-hidden
                  fetchPriority="high"
                  decoding="async"
                  className="pointer-events-none absolute bottom-0 right-0 h-full w-auto max-w-[58%] object-cover object-left-bottom [mask-image:linear-gradient(to_right,transparent,black_28%)] sm:max-w-[48%] lg:right-40 lg:max-w-[40%] xl:right-44 xl:max-w-[36%]"
                />
              </picture>
            )}
            <div
              className={
                anaGiris
                  ? 'relative max-w-[54%] px-4 pb-3 pt-5 sm:max-w-[56%] sm:px-7 sm:pt-8 lg:max-w-[50%] lg:pb-5 lg:pt-5 [&>h1]:sr-only'
                  : 'contents'
              }
            >
            <h1 className="text-lg font-extrabold leading-6 tracking-tight text-slate-900 max-sm:sr-only sm:text-xl sm:leading-7 lg:text-[28px] lg:leading-9">
            {giris?.baslik ?? ANA_SAYFA_H1}
            </h1>
            {anaGiris && (
              <>
                {/*
                  MASAÜSTÜNDE TEK SATIR (16 Aralık 2026, kullanıcının bilgisayar
                  tasarımı): `xl:` üstünde satır kırılmıyor ve yazı orta sütuna
                  sığacak ölçüde. Telefon ve tablet eskisi gibi iki satır.
                */}
                {/*
                  17 Aralık 2026 masaüstü tasarımı: mavi kart, beyaz yazı,
                  noktalı başlık, uzun alt satır ve "İlanları Keşfet" düğmesi
                  (listenin başına götürüyor). Hepsi `lg:`; telefon aynı.
                */}
                <p className="text-[27px] font-black leading-[1.08] tracking-tight text-slate-900 sm:text-4xl lg:text-[30px] lg:text-white 2xl:text-[36px]">
                  Kariyerine{' '}
                  <br className="lg:hidden" />
                  ilk adımı at<span className="hidden lg:inline">.</span>
                </p>
                <p className="mt-2 text-sm leading-5 text-slate-600 sm:text-base sm:leading-6 lg:text-[15px] lg:text-blue-50">
                  <span className="lg:hidden">{heroAltSatir}</span>
                  <span className="hidden lg:inline">{HERO_ALT_SATIR_GENIS}</span>
                </p>
                <button
                  type="button"
                  onClick={() => siralamaCubuguRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
                  className="mt-3 hidden min-h-10 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-blue-800 shadow-sm hover:bg-blue-50 lg:inline-flex"
                >
                  İlanları Keşfet
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </button>
              </>
            )}
            <p className={anaGiris ? 'sr-only' : 'mt-0.5 hidden text-sm leading-5 text-gray-600 lg:mt-1.5 lg:block'}>
            {giris?.aciklama ?? 'Şirketlerin kariyer sayfalarından derlenen ve StajımVar’da yayımlanan staj ilanlarını keşfet.'}
            </p>
            {giris && (
              /* Tablette üç satırlık açıklama yerine tek cümle; telefonun girişi MobilIlanGirisi. */
              <p className="relative mt-0.5 max-sm:hidden truncate text-sm leading-5 text-gray-600 lg:hidden">
                {uygunAcik && uygunluk ? 'Profiline uygun ilanlar.' : giris.kisa}
              </p>
            )}
            {!anaGiris && <MobilIlanGirisi arama={searchQuery} onArama={aramaDegisti} />}
            </div>
            {anaGiris && heroTurleri.length > 0 && (
              <ul aria-label="İlan türü" className="relative flex gap-2 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none] sm:px-7 sm:pb-6 lg:hidden">
                {heroTurleri.filter((t) => !t.yalnizMasaustu).map((t) => {
                  const secili = ilanTipleri.length === 1 && ilanTipleri[0] === t.id;
                  return (
                    <li key={t.id} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={secili}
                        onClick={() => setIlanTipleri(secili ? [] : [t.id])}
                        className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold shadow-xs transition-colors lg:min-h-9 lg:w-full lg:gap-2 lg:rounded-xl lg:text-[13px] ${
                          secili
                            ? 'bg-blue-600 text-white lg:bg-slate-900'
                            : 'bg-white/95 text-slate-800 ring-1 ring-blue-100 hover:bg-white lg:ring-white/40'
                        }`}
                      >
                        <t.ikon aria-hidden className={`h-4 w-4 ${secili ? 'text-white' : 'text-blue-600'}`} />
                        {t.etiket}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {anaGiris && (
              <ul aria-label="Bulabileceğin ilan türleri" className="absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col gap-2.5 lg:flex xl:right-8">
                {HERO_MASAUSTU_LISTESI.map((etiket) => (
                  <li key={etiket} className="flex items-center gap-2 text-sm font-semibold text-white">
                    <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-white" />
                    {etiket}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {anaGiris && (
            /*
              MASAÜSTÜ SAYI ŞERİDİ VE TÜR HAPLARI (17 Aralık 2026, kullanıcının
              bilgisayar tasarımı). Sayılar sağ sütundaki "Hızlı Özetin" ile
              aynı kaynaktan. Son tasarımdaki dördüncü kutu (başvuru) ilanların
              herkese açık başvuru sayılarının toplamı; alınamazsa çizilmiyor.
            */
            <>
              <div
                className={`hidden divide-x divide-gray-100 rounded-2xl border border-gray-200 bg-white py-2.5 shadow-xs lg:grid ${
                  yayindakiBasvuru ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {[
                  { etiket: 'Açık İlan', deger: sonucSayisi ?? gosterilecekToplam, ikon: Briefcase },
                  { etiket: 'Şirket', deger: gosterilecekSirket, ikon: Building2 },
                  { etiket: 'Şehir', deger: gosterilecekSehir, ikon: MapPin },
                  /* Son tasarım (17 Aralık 2026): ilanların herkese açık başvuru sayılarının toplamı. */
                  ...(yayindakiBasvuru ? [{ etiket: 'Başvuru', deger: yayindakiBasvuru, ikon: Send }] : []),
                ].map((kutu) => (
                  <div key={kutu.etiket} className="flex min-w-0 items-center justify-center gap-3 px-3">
                    <kutu.ikon aria-hidden className="h-7 w-7 shrink-0 text-blue-600" strokeWidth={1.75} />
                    <p className="min-w-0">
                      <span className="block text-2xl font-black leading-7 text-slate-900 tabular-nums">
                        {Number(kutu.deger).toLocaleString('tr-TR')}
                      </span>
                      <span className="block truncate text-xs font-medium text-slate-600">{kutu.etiket}</span>
                    </p>
                  </div>
                ))}
              </div>
              {/*
                Son tasarım (17 Aralık 2026): haplarda sayılar. "Tümü" bu
                ülkedeki bütün ilanlar; türlerin sayısı sunucunun tür
                dağılımından (`tipFacets`), türü olmayan ilanlar yalnız
                "Tümü"nde. Uzaktan hapı kaldırıldı (soldaki Konum'da).
              */}
              <ul aria-label="İlan türü" className="hidden flex-wrap gap-2 lg:flex">
                {[
                  {
                    id: 'tumu',
                    etiket: 'Tümü',
                    adet: tumIlanSayisi,
                    secili: ilanTipleri.length === 0,
                    sec: () => setIlanTipleri([]),
                  },
                  ...heroTurleri.map((t) => ({
                    id: t.id,
                    etiket: t.etiket,
                    adet: tipFacets ? (tipFacets.find((satir) => satir.tip === t.id)?.count ?? 0) : null,
                    secili: ilanTipleri.length === 1 && ilanTipleri[0] === t.id,
                    sec: () => setIlanTipleri(ilanTipleri.length === 1 && ilanTipleri[0] === t.id ? [] : [t.id]),
                  })),
                ].map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      aria-pressed={h.secili}
                      onClick={h.sec}
                      className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                        h.secili
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-200 bg-white text-slate-900 hover:bg-gray-50'
                      }`}
                    >
                      {h.etiket}
                      {h.adet !== null && (
                        <span className={`tabular-nums ${h.secili ? 'text-blue-100' : 'text-slate-500'}`}>
                          ({Number(h.adet).toLocaleString('tr-TR')})
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {anaGiris && (
            /*
              Tasarımdaki arama kutusu: üst çubuktaki aramayla aynı durum
              (`searchQuery`), ikinci bir arama yok.
              Geniş ekranda üst çubukta zaten açık bir arama kutusu var;
              orada ikincisi çizilmiyor.
            */
            <div className="mt-3 flex gap-2 sm:mt-0 lg:hidden">
              <div role="search" className="relative min-w-0 flex-1">
                <label htmlFor="ana-sayfa-arama" className="sr-only">
                  Staj veya şirket ara
                </label>
                <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  id="ana-sayfa-arama"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Staj veya şirket ara…"
                  autoComplete="off"
                  className="h-12 w-full rounded-2xl border border-gray-200 bg-white pl-12 pr-4 text-base text-slate-900 shadow-xs placeholder:text-slate-500 focus:border-blue-600 focus:outline-none"
                />
              </div>
              {/* Tasarımdaki süzgeç düğmesi: üst çubuktaki süzgeç simgesiyle aynı paneli açıyor. */}
              <button
                type="button"
                onClick={suzgecAcKapa}
                aria-label="Filtre seçenekleri"
                aria-expanded={filtreAcik}
                className="relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-gray-200 bg-white text-slate-800 shadow-xs hover:bg-gray-50"
              >
                <SlidersHorizontal aria-hidden className="h-5 w-5" />
                {aktifSuzgecler.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">
                    {aktifSuzgecler.length}
                  </span>
                )}
              </button>
            </div>
          )}
          {anaGiris && (
            /*
              MASAÜSTÜ ARAMA SATIRI (16 Aralık 2026, kullanıcının bilgisayar
              tasarımı): arama kutusu, içinde süzgeç düğmesi ve aynı satırda
              bölge hapları. Telefondaki satır (`lg:hidden`) olduğu gibi.
              17 Aralık 2026 tasarımı: aynı satırda ayrı süzgeç düğmesi,
              sıralama; bölge seçimi sol paneldeki
              Lokasyon bloğuna taşındı (varsayılan Türkiye aynı).
              Arama aynı `searchQuery`; süzgeç düğmesi masaüstünde hep açık
              olan sol paneli gösterip ilk kutusuna odaklanıyor. Sığmazsa
              haplar alt satıra iniyor, yatay taşma yok.
            */
            <div className="hidden items-center gap-2.5 lg:flex">
              <div role="search" className="flex h-11 min-w-0 flex-1 items-center rounded-2xl border border-gray-200 bg-white shadow-xs focus-within:border-blue-600">
                <label htmlFor="ana-sayfa-arama-genis" className="sr-only">
                  Staj veya şirket ara
                </label>
                <Search aria-hidden className="ml-4 h-5 w-5 shrink-0 text-slate-500" />
                <input
                  id="ana-sayfa-arama-genis"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="İlanlarda ara... (ör. yazılım stajyeri, pazarlama, İstanbul)"
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={suzgecPaneliniGoster}
                aria-label="Filtrelere git"
                className="relative flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs hover:bg-gray-50"
              >
                <SlidersHorizontal aria-hidden className="h-5 w-5" />
                <span aria-hidden>Filtreler</span>
                {aktifSuzgecler.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">
                    {aktifSuzgecler.length}
                  </span>
                )}
              </button>
              <div className="relative shrink-0">
                <label htmlFor="ana-sayfa-siralama-genis" className="sr-only">
                  İlanları sırala
                </label>
                <ArrowUpDown aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-800" />
                <select
                  id="ana-sayfa-siralama-genis"
                  value={sortBy}
                  onChange={(e) => siralamaDegistir(e.target.value)}
                  title={SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.etiket}
                  className="h-11 w-[10.5rem] cursor-pointer appearance-none truncate rounded-2xl border border-gray-200 bg-white pl-10 pr-8 text-sm font-semibold text-slate-900 shadow-xs focus:border-blue-600 focus:outline-none xl:w-[11.5rem]"
                >
                  {SIRALAMA_SECENEKLERI.map((x) => (
                    <option key={x.deger} value={x.deger}>
                      {x.etiket}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
              </div>
            </div>
          )}
          <h2 className={`${LISTE_BASLIGI_YAZISI} sr-only`}>
            İlanları keşfet ({gosterilecekToplam})
          </h2>
          <div className={`${LISTE_BASLIGI} sr-only`}>
            {/*
              Profili olmayan ziyaretçiye "sana uygun" ve "eşleşme puanına göre
              sıralı" demek yanlış: ortada kişiselleştirme yok.
            */}
            {/*
              ONAYLANAN TASARIM: "İlanları keşfet"

              Başlık "Sana Uygun Staj İlanları (108)" idi ve sayfanın
              kendi h1'i ("İlk adımın burada.") ile arka arkaya iki başlık
              gibi okunuyordu. Sayı kaybolmadı: listenin gerçek toplamı
              başlığın yanında duruyor.

              "Sana uygun" ibaresi profili olan kullanıcıda korunuyor —
              sıralamanın gerçekten eşleşmeye göre yapıldığı tek durum o;
              ziyaretçide bunu yazmak kişiselleştirme iddiası olurdu.
            */}
            {/*
              LİSTE BAŞLIĞI GÖRSELDEN KALKTI, METİNDEN KALKMADI

              Sayfanın kendi başlığı ("İlk adımın burada.") hemen üstünde
              duruyordu; ikisi arka arkaya iki başlık gibi okunuyor ve
              ilanları aşağı itiyordu (onaylanan tasarımda üstü çizili).

              `sr-only`: öğe ekrandan çıkıyor ama DOM'da ve erişilebilirlik
              ağacında kalıyor — ekran okuyucu listenin neyin listesi
              olduğunu ve kaç ilan olduğunu duymaya devam ediyor. Görünen
              sayı da kaybolmadı: şirket şeridindeki "Tümü — N ilan".
            */}
            {/*
              Açıklama metni mobilde gizli.

              Telefonda başlıkla yan yana sıkışıp ikisi de iki satıra
              bölünüyordu: solda "SANA UYGUN STAJ / İLANLARI (11)", sağda
              "Gerçek zamanlı eşleşme puanına / göre sıralı". Dört satırlık bir
              blok, hiçbiri okunmuyor.

              Bilgi olarak da ikincil: sıralamanın neye göre olduğunu bilmek
              hoş ama telefonda yeri ilan göstermek.
            */}
            <span className={LISTE_BASLIGI_NOTU}>
              {student
                ? 'Gerçek zamanlı eşleşme puanına göre sıralı'
                : 'Şirketlerin kendi kariyer sayfalarından derlendi'}
            </span>
          </div>

          {/*
            ŞİRKET ŞERİDİ

            Instagram akışının üstündeki hikâye şeridinin karşılığı. Mevcut
            şirket süzgecini kullanıyor: yeni bir durum eklemedik, var olanı
            bir tık uzağa taşıdık. Süzgeç panelindeki şirket listesi de
            çalışmaya devam ediyor, ikisi aynı seçimi paylaşıyor.
          */}
          {/*
            KAYDETTİKLERİM AÇIKKEN GÖRÜNÜR ÇIKIŞ

            Kategori çipleri kalktığı için bu görünüm profildeki
            "Kaydedilenler" kutusundan açılıyor ve başka hiçbir yerde
            yazmıyordu; kullanıcı listenin neden daraldığını göremez ve
            geri dönemezdi.
          */}
          {subTab === 'kaydettiklerim' && (
            <div className="-mx-4 flex items-center justify-between gap-3 border-b border-gray-200 bg-blue-50 px-4 py-2.5 sm:mx-0 sm:rounded-2xl sm:border">
              <p className="text-sm font-bold text-blue-900">
                Kaydettiğin ilanlar
                {hasMoreCountriesPage || kayitlilarOkunmadi ? '' : ` · ${filteredListings.length}`}
              </p>
              <button
                type="button"
                onClick={() => onSubTabChange?.('all')}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-sm font-bold text-blue-700 hover:bg-blue-100"
              >
                Tüm ilanlara dön
              </button>
            </div>
          )}
          {/*
            SIRALAMA ŞERİDİN İÇİNDE (2 Kasım 2026, kullanıcı çizimi)

            Seçici bölge haplarıyla aynı satırda, sağda; listenin üstündeki
            "N ilan" sayacı kalktı (toplam yan sütunda ve "Tüm ilanlar"
            hapının erişilebilir adında). Telefonda üç hap ile tam genişlikte
            bir seçici aynı satıra sığmıyor: orada yalnız simge görünen
            44×44'lük bir düğme, dokununca sistemin listesi açılıyor; seçim
            varsayılandan farklıysa simge mavi. Geniş ekranda seçili seçeneğin
            adı yazılı.
          */}
          {anaGiris ? (
            /*
              ANA SAYFA DÜZENİ (16 Aralık 2026, kullanıcının gönderdiği tasarım)

              Bölge hapları (+ Uzaktan), "Öne Çıkan Şirketler" kartı ve
              "N açık ilan · Son kontrol" kartıyla sıralama. Durumlar
              şeritle aynı: `bolgeSec`, `sirketSec`, `calismaSec`, `sortBy`;
              ikinci bir süzgeç yok. Diğer sayfalar şeridi kullanmaya devam
              ediyor.
            */
            <div className="mt-4 space-y-3 sm:space-y-4 lg:mt-0 lg:space-y-2.5">
              {bolgeHaplari('-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:hidden [&::-webkit-scrollbar]:hidden', false)}

              {seritSirketleri.length > 0 && (
                /*
                  17 Aralık 2026 masaüstü tasarımı: kartsız başlık satırı
                  (yıldız, "Öne Çıkan Şirketler", sağda "Tüm Şirketleri
                  Gör") ve altında altı logo + "+N şirket daha". Telefonda
                  dört logo, kart olduğu gibi.
                */
                <section aria-labelledby="one-cikan-sirketler" className="rounded-3xl border border-gray-100 bg-white p-4 shadow-xs lg:hidden lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id="one-cikan-sirketler" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                      <Star aria-hidden className="hidden h-5 w-5 text-blue-600 lg:inline" />
                      Öne Çıkan Şirketler
                    </h2>
                    {seritSirketleri.length > 4 && (
                      <button
                        type="button"
                        aria-expanded={tumSirketlerAcik}
                        onClick={() => setTumSirketlerAcik((o) => !o)}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
                      >
                        {tumSirketlerAcik ? (
                          'Daha az göster'
                        ) : (
                          <>
                            <span className="lg:hidden">Tümünü Gör</span>
                            <span className="hidden lg:inline">Tüm Şirketleri Gör</span>
                          </>
                        )}
                        <ArrowRight aria-hidden className={`h-4 w-4 transition-transform ${tumSirketlerAcik ? '-rotate-90' : ''}`} />
                      </button>
                    )}
                  </div>
                  <ul
                    aria-label="Şirket"
                    className="mt-2 grid grid-cols-5 gap-2 sm:gap-3 lg:grid-cols-7"
                  >
                    {(tumSirketlerAcik ? seritSirketleri : seritSirketleri.slice(0, 6)).map((sirket, sira) => {
                      const secili = selectedCompanies.includes(sirket.ad);
                      return (
                        <li key={sirket.ad} className={!tumSirketlerAcik && sira >= 4 ? 'hidden lg:block' : undefined}>
                          <button
                            type="button"
                            aria-pressed={secili}
                            aria-label={`${sirket.ad}, ${sirket.adet} ilan`}
                            title={sirket.ad}
                            onClick={() => sirketSec(sirket.ad)}
                            className={`flex aspect-[5/4] w-full cursor-pointer items-center justify-center rounded-2xl border bg-white p-1.5 shadow-xs transition-colors ${
                              secili ? 'border-blue-600 ring-2 ring-blue-600' : 'border-gray-100 hover:border-gray-300'
                            }`}
                          >
                            <ListingLogo
                              name={sirket.ad}
                              logoUrl={sirket.logo}
                              className="!h-full !w-full !rounded-xl !border-0 !p-1 !text-base"
                            />
                          </button>
                        </li>
                      );
                    })}
                    {!tumSirketlerAcik && seritSirketleri.length > 4 && (
                      <li className={seritSirketleri.length > 6 ? undefined : 'lg:hidden'}>
                        <button
                          type="button"
                          onClick={() => setTumSirketlerAcik(true)}
                          className="flex aspect-[5/4] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-1 text-center shadow-xs hover:border-gray-300"
                        >
                          <span className="text-lg font-extrabold leading-6 text-blue-600 sm:text-xl">
                            <span className="lg:hidden">+{seritSirketleri.length - 4}</span>
                            <span className="hidden lg:inline">+{Math.max(seritSirketleri.length - 6, 0)}</span>
                          </span>
                          <span className="text-[11px] leading-4 text-slate-700 sm:text-xs">şirket daha</span>
                        </button>
                      </li>
                    )}
                  </ul>
                  {selectedCompanies.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectedCompanies.forEach((ad) => sirketSec(ad))}
                      className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
                    >
                      <X aria-hidden className="h-4 w-4" />
                      {selectedCompanies.length === 1 ? 'Şirketi temizle' : `${selectedCompanies.length} şirketi temizle`}
                    </button>
                  )}
                </section>
              )}

              {/*
                17 Aralık 2026 masaüstü tasarımı: kart geniş ekranda listenin
                "N ilan" başlığına dönüşüyor; sıralama ve görünüm yukarıdaki
                arama satırında. Telefonda kart olduğu gibi.
              */}
              <div ref={siralamaCubuguRef} className="flex scroll-mt-24 items-center gap-3 rounded-3xl bg-blue-50/70 px-4 py-3 ring-1 ring-blue-100 lg:scroll-mt-28 lg:items-center lg:rounded-none lg:bg-transparent lg:px-1 lg:py-0 lg:ring-0">
                <Briefcase aria-hidden className="h-7 w-7 shrink-0 text-blue-600 lg:hidden" strokeWidth={1.75} />
                <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-3">
                  <p className="text-base font-extrabold leading-6 text-slate-900 sm:text-lg lg:text-xl lg:leading-7" data-sayac>
                    {gosterilecekToplam.toLocaleString('tr-TR')} <span className="lg:hidden">açık </span>ilan
                    <span className="hidden lg:inline"> bulundu</span>
                  </p>
                  {sayacTarihi(sonKontrolTarihi) && (
                    <p className="text-xs leading-4 text-slate-600 sm:text-sm lg:hidden">Son kontrol: {sayacTarihi(sonKontrolTarihi)}</p>
                  )}
                </div>
                {/* Son tasarım: "Sana özel öneriler" anahtarı (yalnız masaüstü). */}
                <div className="hidden shrink-0 items-center gap-2 lg:flex">
                  <span id="oneriler-anahtari-etiket" className="text-sm font-semibold text-slate-800">
                    Sana özel öneriler
                  </span>
                  <span
                    title="Profilindeki bölüm ve şehre göre seçilen ilanları listenin üstünde gösterir."
                    className="text-slate-400"
                  >
                    <Info aria-hidden className="h-4 w-4" />
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={onerilerAcik}
                    aria-labelledby="oneriler-anahtari-etiket"
                    onClick={() => (student?.id ? setSeninIcinAcik((acik) => !acik) : onRequireLogin?.())}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      onerilerAcik ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        onerilerAcik ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                <div className="relative shrink-0 border-l border-blue-100 pl-3 lg:hidden">
                  <label htmlFor="ana-sayfa-siralama" className="sr-only">
                    İlanları sırala
                  </label>
                  <ArrowUpDown aria-hidden className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-800" />
                  <select
                    id="ana-sayfa-siralama"
                    value={sortBy}
                    onChange={(e) => siralamaDegistir(e.target.value)}
                    title={SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.etiket}
                    className="h-11 w-[9.5rem] cursor-pointer appearance-none truncate rounded-2xl border border-white bg-white pl-9 pr-8 text-sm font-semibold text-slate-900 shadow-xs focus:border-blue-600 focus:outline-none sm:w-auto sm:max-w-[15.5rem]"
                  >
                    {SIRALAMA_SECENEKLERI.map((x) => (
                      <option key={x.deger} value={x.deger}>
                        {x.etiket}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
                </div>
              </div>
            </div>
          ) : (
          <>
          {/*
            /staj-ilanlari MASAÜSTÜ ÜST BÖLÜMÜ (22 Aralık 2026 tasarımı):
            TEK SATIR (28 Aralık 2026, kullanıcı isteği) — bölge hapları, "Sana
            Uygun" ve sıralama 430 piksellik sütuna sığsın diye haplarda simge yok,
            sıralama yalnız simge. Sayılar uzarsa son ikisi birlikte alta sarıyor.
            Süzgeç seçiliyken sonuç sayısı ve aramayı kaydet ikinci satırda;
            sayı ekran okuyucuda hep var. Eklenme tarihi ve arama sol
            panelde. Telefonda şerit (aşağıda) olduğu gibi.
          */}
          {/* `!mb-0`: gizli şeridin ritim boşluğu da eklenince ilk kart 26 piksel aşağıda kalıyordu (ölçüldü). */}
          <div className="hidden lg:!mb-0 lg:block">
            <p className="sr-only">{sonucSayisi === null ? (okumaHatasi ? 'İlan sayısı bilinmiyor' : 'İlan sayısı yükleniyor…') : `${sonucSayisi.toLocaleString('tr-TR')} ilan listeleniyor`}</p>
            <div className="flex flex-wrap items-center gap-1">
              <ul aria-label="Bölge" className="flex flex-wrap items-center gap-1">
                {BOLGE_HAPLARI.map((b) => {
                  const aktif = seciliBolge === b.id && (b.id !== 'tumu' || selectedCompanies.length === 0);
                  const sayi = bolgeSayi[b.id as IlanBolgesi];
                  const ad = b.id === 'tumu' ? 'Tümü' : b.id === 'yurtdisi' ? 'Yurt Dışı' : b.etiket;
                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        aria-pressed={aktif}
                        aria-label={sayi === null ? ad : `${ad}, ${sayi} ilan`}
                        onClick={() => bolgeSec(b.id)}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                          aktif ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-900 shadow-xs hover:bg-gray-50'
                        }`}
                      >
                        {ad}
                        {sayi !== null && (
                          <span aria-hidden className="text-xs tabular-nums">
                            ({sayi.toLocaleString('tr-TR')})
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex min-w-0 grow flex-wrap items-center justify-end gap-1">
              {uygunHapiVar && (
                /* Bölge listesinin dışında: bölge seçmiyor, seçili bölgeyi süzüyor. */
                <button
                  type="button"
                  aria-pressed={uygunAcik}
                  aria-label="Sana Uygun İlanlar"
                  title="Sana Uygun İlanlar: profilindeki bölüme ya da şehre uyanlar"
                  onClick={() => setUygunSecili((o) => !o)}
                  className={`mr-auto inline-flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    uygunAcik ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-900 shadow-xs hover:bg-gray-50'
                  }`}
                >
                  Sana Uygun
                </button>
              )}
              {/*
                YALNIZ SİMGE: seçili sıralamanın yazısı satırı ikiye bölüyordu. Hangi
                sıralamanın seçili olduğu `title`da ve etikette; varsayılan dışındaki
                mavi. Üstteki `select` saydam ama gerçek (klavye, ekran okuyucu ve
                sistem listesi aynı).
              */}
              <div
                className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-xs focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600 ${
                  sortBy === VARSAYILAN_SIRALAMA ? 'border-gray-200 bg-white text-slate-800' : 'border-blue-600 bg-blue-50 text-blue-700'
                }`}
              >
                <label htmlFor="ilan-siralama-genis" className="sr-only">
                  {`Sırala: ${SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.kisa}`}
                </label>
                <ArrowUpDown aria-hidden className="h-4 w-4" />
                <select
                  id="ilan-siralama-genis"
                  value={sortBy}
                  onChange={(e) => siralamaDegistir(e.target.value)}
                  title={`Sırala: ${SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.kisa}`}
                  className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
                >
                  {SIRALAMA_SECENEKLERI.map((x) => (
                    <option key={x.deger} value={x.deger} className="text-slate-900">
                      {x.etiket}
                    </option>
                  ))}
                </select>
              </div>
              </div>
              <div className="flex w-full flex-wrap items-center justify-end gap-1 empty:hidden">
              {/* Süzgeç ya da şirket seçiliyken haplar sayı yazmıyor; sonuç sayısı yalnız o zaman bu satırda. Profil yetersizken ölçülemiyor, "0 ilan" denmiyor. */}
              {(bolgeSayi[seciliBolge as IlanBolgesi] ?? null) === null && sonucSayisi !== null && !(uygunAcik && !uygunluk) && (
                <p aria-hidden className="px-1 text-[13px] font-semibold text-slate-700 tabular-nums">
                  {sonucSayisi.toLocaleString('tr-TR')} ilan
                </p>
              )}
              {kaydetSatiriVar && onToast && (
                <AramayiKaydet
                  hap
                  filtreler={kanonikFiltreler}
                  kaydedilemeyen={kaydedilemeyenSuzgecler}
                  studentId={student?.id ?? null}
                  onToast={onToast}
                  onGirisGerekli={aramaKaydetGirisi}
                  onNavigate={onNavigate}
                />
              )}
              </div>
            </div>
          </div>
          {/*
            Kaydırma hedefi şeridi saran öğe; masaüstünde şerit gizli ve
            hedef listenin başı (üst bölümün hemen altı).
          */}
          <div ref={siralamaCubuguRef} className="scroll-mt-24">
          <SirketSeridi
            /* Yalnız tablet: telefonda aynı durum MobilIlanSeridi'nde (25 Aralık 2026). */
            sinif="lg:hidden max-sm:hidden"
            sagda={
              <div className="relative">
                <label htmlFor="ilan-siralama" className="sr-only">
                  İlanları sırala
                </label>
                <ArrowUpDown
                  aria-hidden
                  className={`pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 sm:left-3 sm:translate-x-0 ${
                    sortBy === VARSAYILAN_SIRALAMA ? 'text-gray-500' : 'text-blue-600'
                  }`}
                />
                <select
                  id="ilan-siralama"
                  value={sortBy}
                  onChange={(e) => siralamaDegistir(e.target.value)}
                  title={SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.etiket}
                  className="h-11 w-11 cursor-pointer appearance-none truncate rounded-xl border border-gray-200 bg-white px-0 text-sm font-medium text-transparent focus:border-blue-600 focus:outline-none sm:w-auto sm:max-w-[15.5rem] sm:pl-9 sm:pr-8 sm:text-gray-900"
                >
                  {SIRALAMA_SECENEKLERI.map((x) => (
                    <option key={x.deger} value={x.deger} className="text-gray-900">
                      {x.etiket}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-gray-400 sm:block" />
              </div>
            }
            sirketler={seritSirketleri}
            secili={selectedCompanies}
            toplam={gosterilecekToplam}
            onSec={sirketSec}
            bolge={seciliBolge}
            onBolge={(b) => {
              setUygunSecili(false);
              bolgeSec(b);
            }}
            uygun={uygunHapiVar ? { acik: uygunAcik, onDegis: () => setUygunSecili((o) => !o) } : undefined}
            donuk={donukAnahtar}
            donukSayi={donukSayi}
            onCevir={kureCevir}
          />
          <MobilIlanSeridi
            bolge={seciliBolge}
            onBolge={(b) => {
              setUygunSecili(false);
              bolgeSec(b);
            }}
            uygun={uygunHapiVar ? { acik: uygunAcik, onDegis: () => setUygunSecili((o) => !o) } : undefined}
            sirketler={seritSirketleri}
            bekliyor={sonucBekleniyor && !okumaHatasi}
            secili={selectedCompanies}
            onSec={sirketSec}
            /* Profil yetersizken liste ölçülemiyor; "0 ilan" demek yanlış olurdu. */
            sayi={(uygunAcik && !uygunluk) || (sonucBekleniyor && okumaHatasi) ? undefined : sonucSayisi}
            siralama={sortBy}
            onSiralama={siralamaDegistir}
            /* "Senin İçin" ve bölüm süzgeci varsayılan sıranın önüne geçiyor; o an "En yeni" yazmak yanlış olurdu. */
            varsayilanAdi={uygunAcik ? 'Sana uygun' : acikBolumler.length > 0 ? 'Bölüme uygun' : 'En yeni'}
          />
          </div>
          </>
          )}

          {/*
            YURTDIŞI GÖRÜNÜMÜNDE MEVCUT REHBERLER — yalnız sitede gerçekten
            bulunan, konusu "yurtdışı" olan öğrenci rehberleri. Burs/fırsat
            listeleri buraya karışmıyor.
          */}
          {seciliBolge === 'yurtdisi' && yurtdisiRehberleri === null && (
            /* Başlıklar sonradan iniyor; yeri şimdiden ayrılıyor ki altındaki liste aşağı kaymasın. */
            <div aria-hidden className="-mx-4 border-b border-gray-200 bg-white px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border" data-rehber-yeri>
              <div className="flex h-4 items-center"><div className="h-3 w-48 rounded bg-gray-100" /></div>
              <div className="mt-1.5 space-y-1">
                {[0, 1, 2].map((n) => (
                  <div key={n} className="flex h-6 items-center"><div className="h-3.5 w-64 max-w-full rounded bg-gray-100" /></div>
                ))}
              </div>
            </div>
          )}
          {seciliBolge === 'yurtdisi' && yurtdisiRehberleri !== null && yurtdisiRehberleri.length > 0 && (
            <nav aria-label="Yurtdışında staj rehberleri" className="-mx-4 border-b border-gray-200 bg-white px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Yurtdışına başvurmadan önce</p>
              <ul className="mt-1.5 space-y-1">
                {yurtdisiRehberleri.map((r) => (
                  <li key={r.slug}>
                    <a
                      href={`/rehber/${r.slug}`}
                      onClick={(e) => {
                        if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        onNavigate(`/rehber/${r.slug}`);
                      }}
                      className="text-sm font-semibold text-blue-700 hover:underline"
                    >
                      {r.baslik}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/*
            ETKİN SÜZGEÇ SATIRI (A paketi, 26 Eylül 2026)

            Listenin üstündeki "N ilan" sayacı kaldırıldı (kullanıcı
            kararı, 26 Eylül 2026); toplam yan sütunda ("Açık ilan") ve
            filtre panelinin düğmesinde duruyor. Satır artık yalnız süzgeç
            etkinken çiziliyor: etkin süzgeçler tek tek kaldırılabiliyor,
            "Filtreleri temizle" panelin "Temizle"siyle aynı işlev
            (`suzgecleriTemizle`), ikinci bir durum yok.
          */}
          {filteredListings.length > 0 && aktifSuzgecler.length > 0 && (
            /* Telefonda "Senin İçin" hapı hemen üstte: aynı süzgeç burada ikinci kez çizilmiyor. */
            <div className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-2.5 sm:py-0 ${uygunAcik && aktifSuzgecler.length === 1 ? 'max-lg:hidden' : ''}`}>
              <ul aria-label="Etkin filtreler" className="flex flex-wrap gap-1.5">
                {aktifSuzgecler.map((f) => (
                  <li key={f.etiket} className={f.etiket === UYGUN_ETIKETI ? 'max-lg:hidden' : undefined}>
                    <button
                      type="button"
                      onClick={f.kaldir}
                      aria-label={`${f.etiket} filtresini kaldır`}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-gray-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-gray-50"
                    >
                      {f.etiket}
                      <X aria-hidden className="h-3.5 w-3.5 text-gray-500" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={suzgecleriTemizle}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                Filtreleri temizle
              </button>
            </div>
          )}

          </div>

          {/*
            LİSTE, SÜTUNUN `space-y-4` RİTMİNDEN ÇIKIYOR

            Kartlar o ritmin bir üyesiydi ve ilk karta 16 piksel üst boşluk
            düşüyordu; sonraki kartların arasında ise boşluk değil 1
            pikselik çizgi var. Ölçüldü (375 px): şerit alt çizgisinden ilk
            kartın kurum satırına 43 piksel, sonrakilerde 27.

            Şeridin alt çizgisi zaten ilk kartın ayırıcısı. Blok kendi üst
            boşluğunu telefonda sıfır, geniş ekranda 16 piksel olarak
            veriyor (ui/tokens · LISTE_BLOGU).
          */}
          {!anaGiris && ilkKartlarOncesi}
          <div className={LISTE_BLOGU}>
          {/* Aranan metin bir şirketin adıysa profili de çıkıyor (ilanı olmasa bile). */}
          <SirketSonuclari arama={searchQuery} onNavigate={onNavigate} />
          {/*
            Burs ve diğer fırsatlarda aynı terim (21 Aralık 2026, kullanıcı
            kararı): ana sayfa arama kutusu "staj, burs veya şirket" diyor.
            Ayrı blok; ilan listesi ve aşağıdaki fırsat SAYISI bundan
            etkilenmiyor. Eşleşme yoksa hiç çizilmiyor.
          */}
          <FirsatSonuclari arama={searchQuery} onNavigate={onNavigate} />
          {uygunAcik && !uygunluk ? (
            /* Profil yetersiz: "uygun ilan yok" demek yanlış olurdu, bilmiyoruz. */
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
              <p className="text-base font-bold text-gray-900">Sana uygun ilanları seçebilmemiz için bölümün ya da şehrin gerekli.</p>
              <p className="text-sm leading-relaxed text-gray-600">Profilinde ikisi de yazmıyor. Birini ekleyince bu listede bölümüne ve şehrine uyan ilanlar çıkar.</p>
              <div className="flex flex-wrap gap-2">
                {onGoToProfile && (
                  <button
                    type="button"
                    onClick={onGoToProfile}
                    className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Profilimi tamamla
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setUygunSecili(false)}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Tüm ilanlara dön
                </button>
              </div>
            </div>
          ) : sonucBekleniyor && (okumaHatasi || (kayitlilarOkunmadi && kayitDurumu === 'hata')) ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-base font-bold text-red-800">
                {okumaHatasi ? 'İlanların tamamı yüklenemedi.' : 'Kaydettiğin ilanlar okunamadı.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!okumaHatasi) setKayitDenemesi((n) => n + 1);
                  else if (yurtdisiToplu) onYurtdisiGerekli?.();
                  else onLoadMoreCountriesPage?.();
                }}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Tekrar dene
              </button>
            </div>
          ) : sonucBekleniyor ? (
            <IlanKartIskeleti
              metin={
                subTab === 'kaydettiklerim'
                  ? 'Kaydettiğin ilanlar yükleniyor…'
                  : uygunAcik
                    ? 'Sana uygun ilanlar aranıyor…'
                    : digerDaraltma || acikBolumler.length > 0
                      ? 'İlanlar aranıyor…'
                      : 'İlanlar yükleniyor…'
              }
            />
          ) : sonucYok && subTab === 'kaydettiklerim' && !searchQuery.trim() && aktifSuzgecler.length === 0 ? (
            /* Kayıt yok ile kayıtlı ilanın yayından kalkması ayrı durumlar. */
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs" data-kayit-bos>
              <p className="text-base font-bold text-gray-900">
                {kayitliIlanlar.size === 0 ? 'Henüz kaydettiğin ilan yok.' : 'Kaydettiğin ilanlar artık yayında değil.'}
              </p>
              <p className="text-sm leading-relaxed text-gray-600">
                {kayitliIlanlar.size === 0
                  ? 'İlan kartındaki yer imi simgesine basınca ilan bu listeye eklenir.'
                  : 'Yayından kalkan ilanlar bu listede görünmez.'}
              </p>
              <button
                type="button"
                onClick={() => onSubTabChange?.('all')}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                İlanlara göz at
              </button>
            </div>
          ) : sonucYok ? (
            /*
              Sıfır sonuç bir çıkmaz sokak değil: aynı kelimeyle eşleşen
              burslar, hangi filtrenin listeyi daralttığı ve ilan açmamış
              şirkete yazma yolu burada gösteriliyor.
            */
            <SonucYok
              bosIl={bosIl}
              aramaTerimi={searchQuery.trim()}
              suzgecler={aktifSuzgecler}
              /*
                Seçili ÜLKE VE BÖLÜME gerçekten uyanlar. Uyan yoksa boş
                dizi gidiyor ve blok hiç çizilmiyor.
              */
              /*
                ORTAK MODÜL — İKİNCİ LİSTE YOK

                Eskiden `lib/bos-sonuc-isverenler.mjs` çağrılıyordu: o
                modül kendi şirket listesini süzüyor VE durumu her
                kayıtta sabit 'bilinmiyor' yazıyordu. Yani boş sonuç
                ekranı, dizin sayfasından farklı bir durum hesabı
                gösteriyordu. Şimdi ikisi de `isveren-dizini.mjs`
                kullanıyor ve durum ölçümden geliyor.

                `isverenDizini` gelmemişse (ön render, ağ hatası)
                editoryal kayıtlar ölçümsüz birleştiriliyor: şirketler
                yine listelenir, durum satırı çizilmez.
              */
              isverenler={uygunIsverenler(
                isverenDizini ?? dizini(STAJ_PROGRAMLARI, []),
                kanonikFiltreler
              )}
              firsatSayisi={firsatSayisi}
              /*
                Adres de terimsiz: staj aramasını fırsat sayfasına
                taşımak, kullanıcıyı aramadığı bir sonuç kümesine
                göndermek olurdu.
              */
              onFirsatlaraGit={() => onNavigate?.('/firsatlar')}
              onTumunuTemizle={() => {
                setSearchQuery('');
                suzgecleriTemizle();
              }}
              onIsverenlereGit={() => onNavigate?.('/staj-programlari')}
              onRehbereGit={() => onNavigate?.('/rehber/staj-basvuru-epostasi')}
              onSablonAc={() => setSablonAcik(true)}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {/*
                KARTLAR SAYFANIN YAN BOŞLUĞUNDA (13 Ekim 2026)

                Kap telefonda `YUZEY.kap` (`-mx-4`) ile ekranın iki
                kenarına yaslanıyordu. Onaylanan kart ise yuvarlak köşeli
                ve kenarlıklı: kenara oturunca köşeleri ve yan çizgileri
                ekran kenarında kesik görünüyordu (canlı, 360 ve 375 px'te
                ölçüldü; kullanıcı "yatay taşma" diye bildirdi). Kartlar
                artık `main`in 16 px yan boşluğunda, üstteki şirket
                şeridiyle hizalı. Kart tasarımı değişmedi; aralarında
                küçük boşluk kaldı.
              */}
              {/*
                SENİN İÇİN ÜSTTE (16 Aralık 2026, kullanıcı kararı): giriş
                yapan öğrenci önce kendine uygun ilanları görüyor; uygun ilan
                3'ten azsa bölüm çizilmiyor ve "Yeni eklenenler" en üstte
                kalıyor. Bilgisayarda yalnız ilk sayfada.
              */}
              {seninIcin && (!sayfali || masaustuSayfa === 0) && (
                <section aria-labelledby="senin-icin-baslik" className="flex flex-col gap-2" data-senin-icin>
                  <div className="px-1">
                    <h2 id="senin-icin-baslik" className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                      Senin için seçtiklerimiz
                    </h2>
                    <p className="mt-0.5 text-sm text-gray-600">
                      {seninIcin.bolumVar && seninIcin.sehirVar
                        ? 'Bölümüne ve şehrine göre seçtik.'
                        : seninIcin.bolumVar
                          ? 'Bölümüne göre seçtik.'
                          : 'Şehrine göre seçtik.'}
                    </p>
                  </div>
                  <div className="grid gap-1.5 sm:gap-3">
                    {seninIcin.kayitlar.slice(0, seninIcinSiniri).map(({ listing, match, hasApplied }: { listing: InternshipListing; match: MatchBreakdown; hasApplied: boolean }) => (
                      <InternshipCard
                        key={`senin-icin-${listing.id}`}
                        listing={listing}
                        match={match}
                        hasApplied={hasApplied}
                        onViewDetails={() => onViewDetails(listing, match)}
                        onQuickApply={() => onQuickApply(listing, match)}
                        kayitli={kayitliIlanlar.has(listing.id)}
                        onToggleKayit={kayitSahibi ? () => kaydiDegistir(listing.id) : onRequireLogin}
                        girisGerekli={!kayitSahibi}
                        onGirisGerekli={onRequireLogin}
                        kendiIlanim={Boolean(kendiSirketId && listing.companyId === kendiSirketId)}
                        yuzey
                        cografyaEtiketi={seciliBolge === 'tumu'}
                        satir={anaGiris}
                      />
                    ))}
                  </div>
                  {seninIcinKalan > 0 && (
                    <button
                      type="button"
                      onClick={() => setSeninIcinSiniri((sinir) => sinir + SENIN_ICIN_ADIMI)}
                      className="min-h-11 w-full cursor-pointer rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
                      data-senin-icin-devami
                    >
                      Devamını gör ({seninIcinKalan} ilan daha)
                    </button>
                  )}
                </section>
              )}
              {anaSayfaListesi && !daraltmaVar && sortBy === VARSAYILAN_SIRALAMA && (
                <h2 className="-mb-2 px-1 text-base font-extrabold tracking-tight text-slate-900 sm:text-lg lg:sr-only" data-yeni-eklenenler>
                  Yeni eklenenler
                </h2>
              )}
              {sayfali && gorunenIlanlar.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-500">İlanlar yükleniyor…</p>
              )}
              <div className={`flex flex-col gap-1.5 sm:gap-3 lg:gap-2.5 ${anaGiris ? '' : 'max-sm:gap-2.5'}`}>
                {gorunenIlanlar.map(({ listing, match, hasApplied }, index) => (
                <React.Fragment key={listing.id}>
                  {/*
                    Bölüm seçiliyken bölümü yazmayan ilanların başladığı yer
                    (lib/ilan-bolumu): ilanlar gizlenmiyor, ayrı başlık altında.
                  */}
                  {bolumsuzBaslangici >= 0 && filteredListings[bolumsuzBaslangici]?.listing.id === listing.id && (
                    <p className="mt-3 px-1 text-sm font-bold text-gray-700" data-bolum-yok>
                      {BOLUM_YOK}: bu ilanlar bölüm yazmıyor, başvuru koşullarını ilanın kendisinde kontrol et.
                    </p>
                  )}
                  {yanAyrinti ? (
                  <KompaktIlanKarti
                    ilan={listing}
                    secim={secim}
                    onSec={ilanSec}
                    kayitli={kayitliIlanlar.has(listing.id)}
                    onKaydet={kartKaydet}
                    girisGerekli={girisGerekli}
                    basvuruldu={basvurdun(listing)}
                    onayli={sirketOnayli(listing)}
                  />
                  ) : (
                  <InternshipCard
                    listing={listing}
                    match={match}
                    hasApplied={hasApplied}
                    onViewDetails={() => onViewDetails(listing, match)}
                    onQuickApply={() => onQuickApply(listing, match)}
                    kayitli={kayitliIlanlar.has(listing.id)}
                    onToggleKayit={
                      kayitSahibi ? () => kaydiDegistir(listing.id) : onRequireLogin
                    }
                    girisGerekli={!kayitSahibi}
                    onGirisGerekli={onRequireLogin}
                    kendiIlanim={Boolean(kendiSirketId && listing.companyId === kendiSirketId)}
                    yuzey
                    satir={anaGiris}
                    yatay={!anaGiris}
                    sade={!anaGiris}
                    onayli={!anaGiris && sirketOnayli(listing)}
                    basvuruldu={!anaGiris && basvurdun(listing)}
                    cografyaEtiketi={seciliBolge === 'tumu'}
                  />
                  )}
                  {ilkKartlarSonrasi && index === Math.min(ANASAYFA_ILK_KART, gosterilenIlanlar.length) - 1 && ilkKartlarSonrasi}

                  {/*
                    AKIŞ İÇİ REKLAM KALDIRILDI

                    Ana sayfanın içeriği şirketlerin ilanları; bizim
                    yazdığımız metin değil. Başkasının içeriğinin arasına
                    reklam koymak, düşük değerli yüzeyden gelir üretmeye
                    en yakın duran şey. Reklam artık yalnız editoryal
                    değer kapısını geçen rehberlerde
                    (src/lib/reklam-kapisi.mjs).
                  */}
                </React.Fragment>
                ))}
              </div>
              {/*
                İNCE GEÇİŞ (16 Aralık 2026): sayfa numarası yok, sayfa başa
                atlamıyor. Ana sayfada kaç ilanın gösterildiği ince bir çubukla
                yazıyor; düğme aynı yerde 12 kart daha açıyor.
              */}
              {sayfali && (sonrakiSayfaVar || masaustuSayfa > 0) && (
                /*
                  SAYFA NUMARALARI — YALNIZ GENİŞ EKRANDA (16 Aralık 2026,
                  bilgisayar tasarımı). Telefonda ince ilerleme çizgisi ve
                  "Daha fazla" düğmesi duruyor. Sayfa 12 ilan. Katalog parça
                  parça geliyor: son sayfa ancak hepsi gelince biliniyor,
                  o zamana kadar sonda "…" duruyor; uydurma bir son sayı yok.
                */
                <nav aria-label="Sayfalar" className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => sayfayaGit(masaustuSayfa - 1)}
                    disabled={masaustuSayfa === 0}
                    aria-label="Önceki sayfa"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-slate-700 enabled:cursor-pointer enabled:hover:bg-gray-50 disabled:opacity-40"
                  >
                    <ChevronLeft aria-hidden className="h-4 w-4" />
                  </button>
                  {sayfaNumaralari.map((n, i) =>
                    n === null ? (
                      <span key={`bosluk-${i}`} aria-hidden className="px-1 text-sm font-semibold text-slate-500">
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        onClick={() => sayfayaGit(n)}
                        aria-current={n === masaustuSayfa ? 'page' : undefined}
                        aria-label={`${n + 1}. sayfa`}
                        className={`flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl px-3 text-sm font-semibold transition-colors ${
                          n === masaustuSayfa
                            ? 'bg-blue-600 text-white'
                            : 'border border-gray-200 bg-white text-slate-800 hover:bg-gray-50'
                        }`}
                      >
                        {n + 1}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    onClick={() => sayfayaGit(masaustuSayfa + 1)}
                    disabled={!sonrakiSayfaVar}
                    aria-label="Sonraki sayfa"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-slate-700 enabled:cursor-pointer enabled:hover:bg-gray-50 disabled:opacity-40"
                  >
                    <ChevronRight aria-hidden className="h-4 w-4" />
                  </button>
                </nav>
              )}
              {!sayfali && anaSayfaListesi && dahaFazlaVar && gosterilecekToplam > 0 && (
                <div className="px-1" data-liste-ilerleme>
                  <p className="text-center text-xs font-medium text-gray-500">
                    {gosterilecekToplam} ilandan {gorunenIlanlar.length} tanesini gördün
                  </p>
                  <div aria-hidden className="mx-auto mt-1.5 h-1 w-40 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-[width] duration-500"
                      style={{ width: `${Math.min(100, Math.round((gorunenIlanlar.length / gosterilecekToplam) * 100))}%` }}
                    />
                  </div>
                </div>
              )}
              {!sayfali && dahaFazlaVar && <button type="button" onClick={dahaFazlaGoster} className="min-h-11 w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-blue-700">Daha fazla ilan göster</button>}

              {/*
                CV REHBERİ KUTUSU — ONAYLANAN TASARIM

                Listenin altında: ilanlara bakıp "başvuracak neyim var?"
                sorusuna gelen kişiyi karşılıyor. Gerçek rehbere gidiyor
                (`/rehber/staj-cv-nasil-yazilir`).
              */}
              <a
                href="/rehber/staj-cv-nasil-yazilir"
                onClick={(olay) => {
                  if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.button !== 0) return;
                  olay.preventDefault();
                  onNavigate?.('/rehber/staj-cv-nasil-yazilir');
                }}
                className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 transition-colors hover:border-blue-300"
              >
                <BookOpen aria-hidden className="mt-0.5 h-6 w-6 shrink-0 text-blue-600" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700">
                    Daha iyi bir başvuru için
                  </span>
                  <span className="mt-0.5 block text-base font-extrabold text-gray-900">
                    Başvuruya hazır mısın?
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-gray-600">
                    Staj sürecinde öne çıkmana yardımcı olacak ipuçları, örnekler ve
                    profesyonel öneriler.
                  </span>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-blue-700">
                    CV rehberine göz at →
                  </span>
                </span>
              </a>

              {/*
                LİSTENİN SONU ÇIKMAZ DEĞİL

                Açık ilan sayısı düşük olduğunda liste bitiyor ve sayfa da
                bitiyordu. Sıfır sonuçta zaten SonucYok devreye giriyor;
                eksik olan, ilan BULUNAN ama az olan durumdu. Dört yol da
                gerçek veriden sayısını okuyor.
              */}
              <SonrakiAdim
                onNavigate={(yol) => onNavigate?.(yol)}
                onSablonAc={() => setSablonAcik(true)}
              />
            </div>
          )}
          </div>
        </div>

        {/*
          SAĞ SÜTUN — reklam alanı

          Şimdilik yalnızca yer tutuyor: AdSense anahtarı tanımlı değilken
          GoogleAdBanner hiçbir şey çizmiyor, dolayısıyla burada boş bir
          kutu görünmüyor, sütun sessizce daralıyor.

          Neden şimdiden ayrıldı: reklam sonradan araya sıkıştırılınca
          düzen kayıyor ve kullanıcı gördüğü sayfanın değiştiğini fark
          ediyor. Yer baştan ayrılırsa reklam geldiğinde sayfa oynamıyor.

          Yalnızca geniş ekranda. Mobilde sütunlar alt alta dizildiği için
          reklam ilanların arasına düşerdi; orada zaten akış içi reklam var.
        */}
        {yanAyrinti ? (
          listeVar && (
            <div className="min-w-0 sticky top-[88px]">
              <IlanYanAyrinti
                secim={secim}
                bul={(id) => matchedData.find((x) => x.listing.id === id)?.listing}
                onIlanaGit={seciliIlanaGit}
                kayitlilar={kayitliIlanlar}
                onKaydet={kartKaydet}
                girisGerekli={girisGerekli}
                onayliMi={sirketOnayli}
                adaylar={katalogIlanlari}
                onSec={ilanSec}
              />
            </div>
          )
        ) : (
        <div className="hidden lg:block lg:col-span-3 space-y-4 lg:sticky lg:top-[88px]">
          {/*
            Sayaçlar. Başlık sol sütuna inince üst şerit kalktı; sayaçlar da
            sağ sütunun en üstüne, bilgi kutusunun üzerine geçti. Kart görünümü
            korunuyor, altındaki kutuyla aynı genişlikte.
          */}
          {/*
            Referans tasarım (10 Ekim 2026): her sayının üstünde açık mavi
            kutuda bir simge, sütunlar arasında ince dikey çizgi. Sayılar
            değişmedi — aynı gerçek sorgular.
          */}
          {/*
            17 Aralık 2026 masaüstü tasarımı: "Hızlı Özetin" — aynı üç sayı
            satır satır (simge, sayı, ad). Sayılar değişmedi, aynı sorgular.
          */}
          {!anaGiris && sagSutunSirketleri.length > 0 && (
            /*
              ÖNE ÇIKAN ŞİRKETLER (22 Aralık 2026 tasarımı): bu görünümde en
              çok açık ilanı olan dört şirket, gerçek logolarıyla. Dokunuş
              şirket süzgecini açıyor (soldaki Şirket bloğuyla aynı durum).
              "Tümünü Gör" yok: sitede şirketleri listeleyen bir sayfa yok.
            */
            <section aria-labelledby="one-cikan-sirketler-sag" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <h2 id="one-cikan-sirketler-sag" className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-gray-900">
                <Building2 aria-hidden className="h-5 w-5 text-blue-600" />
                Öne Çıkan Şirketler
              </h2>
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {sagSutunSirketleri.map((sirket) => {
                  const secili = selectedCompanies.includes(sirket.ad);
                  return (
                    <li key={sirket.ad}>
                      <button
                        type="button"
                        aria-pressed={secili}
                        aria-label={`${sirket.ad}, ${sirket.adet} ilan`}
                        title={`${sirket.ad} · ${sirket.adet} ilan`}
                        onClick={() => sirketSec(sirket.ad)}
                        className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded-xl border bg-white p-1.5 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                          secili ? 'border-blue-600 ring-2 ring-blue-600' : 'border-gray-100 hover:border-gray-300'
                        }`}
                      >
                        <ListingLogo
                          name={sirket.ad}
                          logoUrl={sirket.logo}
                          className="!h-full !w-full !rounded-full !border-0 !p-1 !text-sm"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {!anaGiris && yaklasanBasvurular.length > 0 && (
            /*
              YAKLAŞAN SON BAŞVURULAR (22 Aralık 2026 tasarımı): son başvurusu
              bugün ya da sonra olan en yakın üç ilan. 0-7 gün kala kutu
              kırmızı tonda, gerisi nötr — ana sayfa çipiyle aynı sınır (#731).
              Son başvuru tarihi yazan ilan yoksa kart çizilmiyor.
            */
            <section aria-labelledby="yaklasan-son-basvurular" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <h2 id="yaklasan-son-basvurular" className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-gray-900">
                <Calendar aria-hidden className="h-5 w-5 text-blue-600" />
                Yaklaşan Son Başvurular
              </h2>
              <ul className="mt-2 divide-y divide-gray-100">
                {yaklasanBasvurular.map(({ ilan, gun, ay, yakin }) => (
                  <li key={ilan.id}>
                    <a
                      href={`/ilan/${listingSlug(ilan)}`}
                      onClick={(olay) => {
                        const kayit = matchedData.find((x) => x.listing.id === ilan.id);
                        if (!kayit || olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
                        olay.preventDefault();
                        onViewDetails(kayit.listing, kayit.match);
                      }}
                      className="flex min-h-11 items-center gap-3 rounded-lg py-2.5 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <span
                        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${
                          yakin ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <span className="sr-only">Son başvuru: </span>
                        <span className="text-lg font-black leading-5 tabular-nums">{gun}</span>
                        <span className="text-[11px] font-bold leading-3">{ay}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900" title={ilan.title}>
                          {ilan.title}
                        </span>
                        <span className="block truncate text-[13px] text-slate-600">{ilan.companyName}</span>
                      </span>
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-slate-400" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {anaGiris ? (
          <section aria-labelledby="hizli-ozet" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
            <h2 id="hizli-ozet" className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-gray-900">
              <BarChart3 aria-hidden className="h-5 w-5 text-blue-600" />
              Hızlı Özetin
            </h2>
            <dl className="mt-2 divide-y divide-gray-100">
              {/*
                Son tasarım (17 Aralık 2026): girişli öğrencide açık ilan,
                kaydettiği ilan ve kendi başvuru sayısı. Ziyaretçide kişisel
                sayı olmadığı için eski üç sayı (ilan, şirket, şehir).
              */}
              {(student?.id
                ? [
                    { etiket: 'Açık ilan', deger: String(sonucSayisi ?? gosterilecekToplam), ikon: Briefcase },
                    { etiket: 'Kaydettiğin ilan', deger: String(kayitliIlanlar.size), ikon: Bookmark },
                    ...(benimBasvurularim !== null
                      ? [{ etiket: 'Başvuruların', deger: String(benimBasvurularim), ikon: Send }]
                      : []),
                  ]
                : [
                    /* Listeyle aynı sayı (A paketi): kesinse `sonucSayisi`; değilse eski kural. */
                    { etiket: 'Açık İlan', deger: String(sonucSayisi ?? gosterilecekToplam), ikon: Briefcase },
                    { etiket: 'Şirket', deger: String(gosterilecekSirket), ikon: Building2 },
                    { etiket: 'Şehir', deger: String(gosterilecekSehir), ikon: MapPin },
                  ]
              ).map((kutu) => (
                <div key={kutu.etiket} className="flex items-center gap-3 py-2">
                  <kutu.ikon aria-hidden className="h-5 w-5 shrink-0 text-blue-600" />
                  <dd className="text-2xl font-black leading-7 text-gray-900 tabular-nums">{kutu.deger}</dd>
                  <dt className="ml-auto text-sm font-medium text-gray-600">{kutu.etiket}</dt>
                </div>
              ))}
            </dl>
          </section>
          ) : (
          /* Diğer sayfalar: Fırsatlar'la ortak sayaç kalıbı (tests/firsat-sayaclari). */
          <div className="grid grid-cols-3 divide-x divide-gray-100 bg-white rounded-2xl border border-gray-200 py-4 shadow-xs">
            {[
              { etiket: 'Açık İlan', deger: String(sonucSayisi ?? gosterilecekToplam), ikon: Briefcase },
              { etiket: 'Şirket', deger: String(gosterilecekSirket), ikon: Building2 },
              { etiket: 'Şehir', deger: String(gosterilecekSehir), ikon: MapPin },
            ].map((kutu) => (
              <div key={kutu.etiket} className="flex min-w-0 flex-col items-center px-2 text-center">
                <span aria-hidden className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <kutu.ikon className="h-[18px] w-[18px]" />
                </span>
                <p className="text-[28px] font-black text-gray-900 tabular-nums leading-none">
                  {kutu.deger}
                </p>
                <p className="text-xs font-medium text-gray-500 mt-1.5 truncate">
                  {kutu.etiket}
                </p>
              </div>
            ))}
          </div>
          )}
          {sayiKapsami && (
            <p className="-mt-2 px-1 text-center text-xs font-medium text-gray-500">{sayiKapsami}</p>
          )}

          {/*
            "Bugün N yeni ilan eklendi" (17 Aralık 2026 tasarımı): bugün
            siteye eklenen yayındaki ilan. Bugün eklenen yoksa satır eski
            kontrol sayısını söylüyor; ikisi de yoksa çizilmiyor.
          */}
          {typeof bugunEklenen === 'number' && bugunEklenen > 0 ? (
            <p className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <span>
                Bugün <span className="font-bold">{bugunEklenen}</span> yeni ilan eklendi
                {seciliBolge === 'tumu' ? '.' : ' (tüm ülkeler).'}
              </span>
            </p>
          ) : (
            typeof bugunDogrulanan === 'number' &&
            bugunDogrulanan > 0 && (
              <p className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <TrendingUp aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                {/* Bu sayı ülke ayırmıyor; Türkiye kapısındaki sayaçla karışmasın diye kapsam yazılıyor. */}
                <span>
                  Bugün <span className="font-bold">{bugunDogrulanan}</span> ilan kaynağından yeniden kontrol edildi
                  {seciliBolge === 'tumu' ? '.' : ' (tüm ülkeler).'}
                </span>
              </p>
            )
          )}
          {anaGiris && (
            <>
              {student?.id && <TakipEdilenSirketlerKarti kullaniciId={student.id} onNavigate={onNavigate} />}
              <SanaOzelOnerilerKarti
                onAc={() => {
                  if (!student?.id) {
                    onRequireLogin?.();
                    return;
                  }
                  setSeninIcinAcik(true);
                  siralamaCubuguRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                }}
              />
              {!kendiSirketId && (student?.id || UYE_GIRISI_ACIK) && <HaberdarOlKarti girisli={Boolean(student?.id)} onGirisGerekli={() => onRequireLogin?.()} />}
            </>
          )}
          {!anaGiris && (
          <>
          <aside className="bg-white rounded-2xl p-5 border border-gray-200 space-y-4 shadow-xs">
            {/* 16 Aralık 2026 bilgisayar tasarımı: mavi bilgi simgeli başlık. */}
            <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
              <Info aria-hidden className="h-5 w-5 shrink-0 fill-blue-600 text-white" />
              İlanlar Nereden Geliyor?
            </h2>

            {/*
              Metin ./lib/urun-metni dosyasından geliyor.

              Burada elle yazılıyken "her ilanda şirketin kendi başvuru
              bağlantısı var" diyordu. Şirketler artık ilanlarını doğrudan
              burada açıyor ve o ilanlarda başvuru siteden çıkmıyor — yani
              cümle canlıda yanlış bir iddiaya dönüşmüştü. Aynı cümlenin
              bölüm sayfalarında da bir kopyası vardı; ikisi tek kaynağa
              bağlandı.
            */}
            <p className="text-sm text-gray-600 leading-relaxed">
              {ILAN_KAYNAGI_PARCALI.once}
              <strong className="text-gray-900">{ILAN_KAYNAGI_PARCALI.vurgu}</strong>
              {ILAN_KAYNAGI_PARCALI.sonra}
            </p>

            {/*
              Açık ilan ve şirket sayıları buradan kaldırıldı.

              Sayaçlar başlığın yanına taşınınca aynı iki rakam ekranda iki
              yerde göründü — üstelik ikisi de aynı anda görünüyordu, aralarında
              300 piksel vardı. Aynı sayıyı iki yerde göstermek, ikisinin farklı
              şeyleri saydığını düşündürüyor.

              Sayılar başlıkta kaldı; bu kutuya anlatım kaldı.
            */}

            {/*
              Alttaki "Her ilanın başvuru adresi, şirketin kendi sayfasıdır."
              satırı kaldırıldı: üstteki paragraf zaten "her ilanda şirketin
              kendi başvuru bağlantısı var" diyor. Aynı cümle 200 piksellik
              bir kutuda iki kez yazıyordu.

              DİKKAT: burada bir zamanlar "kapanan ilanlar listeden
              düşürülüyor" da yazıyordu; otomatik pasifleştirme şalteri
              (ALLOW_DEACTIVATION) hâlâ kapalı olduğu için geri yazılmamalı.
            */}
          </aside>

          {/*
            "Kariyerine bir adım önde başla" tanıtım kartı /staj-ilanlari'dan
            kalktı (22 Aralık 2026 tasarımı): bilgi taşımıyordu ve sağ sütunun
            yerini artık gerçek veriyle dolu iki kart alıyor.
          */}
          </>
          )}

          {/* Altı reklam için ayrıldı; anahtar tanımlı değilken boş kalıyor. */}
        </div>
        )}
      </div>

      {/*
        Şablon üretici sıfır sonuç ekranından açılıyor ama görünümün
        tepesinde duruyor: modal, listenin içinde çizilirse liste
        kaydırıldığında altında kalıyor.
      */}
      <BasvuruSablonu
        acik={sablonAcik}
        onKapat={() => setSablonAcik(false)}
        ogrenci={student}
      />
    </div>
  );
};
