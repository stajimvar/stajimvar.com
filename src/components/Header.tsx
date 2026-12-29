import React, { useRef, useState, useEffect } from 'react';
import {
  Sparkles,
  Building2,
  CheckCircle2,
  FileText,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  UserCheck,
  UserSearch,
  BookOpen,
  LogOut,
  ArrowRight,
  Users,
  Search,
  SlidersHorizontal,
  X,
  UserRound,
  Heart,
  House,
} from 'lucide-react';
import { StudentProfile, CompanyAccount } from '../types';
import { SIRKET_KENAR_GUCLU, SIRKET_ROZET, SIRKET_VURGU_KOYU } from '../sirket/renk';
import { Logo } from './Logo';
import { adYazimi } from '../lib/ad';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import { ODAK_HALKASI } from '../lib/renk-token';

import { BildirimDugmesi } from './BildirimMerkezi';
import { MesajKutusuDugmesi } from './mesaj/MesajKutusuDugmesi';
import { useGenisEkran } from './sosyal/useGenisEkran';
import { useSayfaAramasi } from '../lib/sayfa-aramasi';
import { aramaAdresi } from '../lib/arama-url.mjs';
import { KullaniciAramaSonuclari } from './sosyal/KullaniciArama';
import { ProfilFotografi } from './sosyal/ProfilFotografi';

interface HeaderProps {
  /**
   * Profil düğmesindeki hesap türü yazısı. Verilmezse "Öğrenci hesabı".
   * İşveren niyetiyle kaydolup şirketi henüz onaylanmamış hesapta
   * "İşveren hesabı · onay bekleniyor" (7 Kasım 2026).
   */
  hesapEtiketi?: string;
  activeTab: 'internships' | 'badges' | 'applications' | 'profile' | 'company-portal';
  setActiveTab: (
    tab: 'internships' | 'badges' | 'applications' | 'profile' | 'company-portal'
  ) => void;
  activeSubTab: string;
  setActiveSubTab: (subTab: string) => void;
  userRole: 'student' | 'company';
  setUserRole: (role: 'student' | 'company') => void;
  /** Giriş yapılmamışsa null. */
  activeStudent: StudentProfile | null;
  activeCompany?: CompanyAccount;
  allCompanies?: CompanyAccount[];
  onSelectCompany?: (companyId: string) => void;
  /**
   * ARTIK OKUNMUYOR. Sayı hesap menüsündeki "Başvurularım (n)" satırında
   * yazıyordu; menü kalktı, sayı profil ekranının üst istatistiğinde.
   * Prop yalnızca src/dev/AccountSheetDevFixture.tsx hâlâ geçtiği için
   * duruyor (o dosya bu turun kapsamı dışında); fixture temizlenince
   * buradan ve App.tsx'ten silinmeli.
   */
  applicationsCount?: number;
  isLoggedIn?: boolean;
  onOpenLogin?: () => void;
  onOpenRegister?: () => void;
  onLogout?: () => void;
  /**
   * "Profilim ve CV" — birleşik profil ekranı (`/cv`).
   *
   * Sekme durumu (`setActiveTab('profile')`) YETMİYOR: kullanıcı bir alt
   * sayfadayken (rehber, ilan ayrıntısı…) sekmeyi değiştirmek adresi
   * değiştirmiyor ve ekranda hiçbir şey olmuyordu. Ekranın kendi adresi
   * olduğu için gezinme App'ten geliyor — üst çubuk rota bilmiyor.
   *
   * Verilmezse satır eski davranışına düşüyor (yalnız sekme): tek bir
   * prop unutulduğunda menü çalışmaz hâle gelmesin.
   */
  onOpenProfilVeCv?: () => void;
  /*
    ÜST ÇUBUKTAKİ AVATAR DA ORTAK KAYNAKTAN

    Buradaki avatar `activeStudent.avatarUrl` okuyordu — yani ESKİ alan
    (`profiles.avatar_url`). Fotoğraf ise sosyal profilde
    (`social_profiles.avatar_path`) duruyor ve tek kaynak o
    (`lib/profil-fotografi`). Sonuç: aynı kullanıcı solda fotoğrafını,
    sağ üstte baş harflerini görüyordu (ölçüldü: @stajimvar'da
    `avatar_url` null, `avatar_path` dolu).

    Yol App'ten geliyor; Header sosyal profili kendisi çekmiyor, çünkü
    üst çubuk her sayfada çiziliyor ve her açılışta fazladan bir sorgu
    açardı.
  */
  sosyalAvatarYolu?: string | null;
  /** Rehber merkezine geçiş. */
  onOpenGuides?: () => void;
  /** Öğrenci fırsatları merkezi. */
  onOpenOpportunities?: () => void;
  /** Masaüstü "Staj İlanları" sekmesi: /staj-ilanlari'na gider (ana sayfa artık vitrin). */
  onOpenStajIlanlari?: () => void;
  /** Masaüstü "Ana Sayfa" sekmesi: adresi / yapar. Yalnız sekme durumunu değiştirmek /staj-ilanlari'nda hiçbir şey yapmıyordu. */
  onOpenAnaSayfa?: () => void;
  /** İşveren kapısı: şirket sayfasını sahiplenme akışı. */
  onOpenEmployer?: () => void;
  /** İşveren metinleriyle açılan giriş penceresi. */
  onOpenEmployerLogin?: (kip: 'login' | 'register') => void;
  /**
   * Bulunulan adres.
   *
   * Alt menü hangi sekmenin seçili olduğunu `activeTab`'e bakarak
   * belirliyordu. Ama rehber ve bölüm sayfaları sekme değil ADRES: /rehber
   * açıkken activeTab hâlâ 'internships' kalıyor ve alt menüde "İlanlar"
   * mavi duruyordu — kullanıcı rehberdeyken ilanlarda görünüyordu.
   *
   * Verilmezse eski davranış sürüyor (yalnızca sekmeye bakılıyor).
   */
  bulunulanYol?: string;
  /**
   * İlan araması.
   *
   * Kutu eskiden sol sütundaydı; başlık çubuğunun ortası ise boştu. Arama
   * sitenin en çok kullanılan işi olduğu için oraya taşındı — Kariyer.net'te
   * de arama üst çubukta duruyor.
   *
   * Durum App'te; burası yalnızca çiziyor. Verilmezse kutu hiç çizilmiyor,
   * yani ilan listesi dışındaki sayfalarda üst çubuk eskisi gibi kalıyor.
   */
  searchQuery?: string;
  /** Şirket kabuğunda üst çubuktaki aday araması (Başvurular süzgeci). */
  sirketAramasi?: string;
  onSirketAramaDegis?: (terim: string) => void;
  onSearchChange?: (q: string) => void;
  /**
   * Kişi aramasının gezinmesi: sonuç satırı `/profil/<kullaniciadi>`
   * adresine gidiyor. Verilmezse sosyal sayfalarda üst çubuk arama kutusu
   * hiç çizmiyor — gidecek yeri olmayan bir liste çizmek, çalışmayan bir
   * özellik göstermek olurdu.
   */
  onNavigate?: (yol: string, secenek?: { degistir?: boolean }) => void;
  /*
    Yönetici menüsü. Bu bayrak yalnızca MENÜYÜ gösteriyor — yetkinin kendisi
    veritabanında. Tarayıcıda değerini değiştiren biri menüyü görebilir ama
    sayfayı açtığında boş kalır: veriyi getiren sorgular ve onay fonksiyonları
    is_admin() kontrolünden geçiyor.
  */
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  /** Şirket dunyasina gecis; yetki yoksa kapiya goturuyor. */
  onDunyaDegistir?: () => void;
  /*
    BİLDİRİM — kabuk yalnızca düğmeyi çiziyor.

    Liste, okunmamış sayısı ve okundu damgası App'te tek yerde duruyor:
    aynı kullanıcı işveren paneline geçtiğinde de aynı kayıtları görüyor,
    çünkü bildirim kullanıcıya ait, dünyaya değil.
  */
  okunmamisBildirim?: number | null;
  onBildirimAc?: () => void;
  /*
    ŞİRKET ÜYELİĞİ — GERÇEK SİNYAL

    `profiles.role` değil: bir kişi hem öğrenci hem şirket üyesi olabiliyor
    ve öğrenci görünümüne geçmek üyeliği düşürmüyor. Bu bayrak
    `company_members` kaydından geliyor (App.tsx → sirketBaglami).

    Yetki kapısı DEĞİL — asıl kapı RLS'te; burası yalnızca doğru bağlantıyı
    çizmek için. Üyelik çözülene kadar false, yani normal öğrenciye bir an
    bile görünmüyor.
  */
  sirketUyesiMi?: boolean;
  /*
    ŞİRKET KABUĞU (kullanıcı kararı, 18 Eylül 2026)

    `userRole === 'company'` artık eski "Şirket Portalı" sekmelerini
    değil, öğrenciyle AYNI kabuğu çiziyor: aynı üst çubuk, beş sekme.
    Şirkette ikinci sekme Fırsatlar değil BAŞVURANLAR (İlanlar ·
    Başvuranlar · Ağım · Rehber · Profil): Fırsatlar salt okunur bir
    burs listesiydi ve şirketin orada yapacağı iş yoktu; şirketler
    etkinlik de açmayacak. İlanlar /sirket/ilanlar'a, Başvuranlar
    /sirket/basvuranlar'a, Profil /sirket/profil'e gidiyor. Bu ad üst
    çubuktaki hesap bağlantısında yazıyor; App şirket bağlamından
    (company_members) veriyor, `profiles.role`dan değil.
  */
  sirketAdi?: string | null;
  /**
   * Şirketin logosu (`companies.logo_url`) — hesap çipinde bina simgesinin
   * yerinde; öğrencinin çipinde profil fotoğrafı ne ise şirkette logo o
   * (27 Eylül 2026). Yoksa ya da inmezse bina simgesi.
   */
  sirketLogosu?: string | null;
}

/*
  SEKMELER GERÇEK BAĞLANTI

  Üst gezinme <button> öğelerinden oluşuyordu. Görsel olarak çalışıyordu ama
  tarayıcı bir düğmeyi bağlantı saymıyor: orta tuşla yeni sekmede açma,
  "bağlantı adresini kopyala" ve ekran okuyucunun "bağlantı" demesi
  çalışmıyordu. Arama motoru da bu geçişleri görmüyordu.

  Şimdi gerçek <a href>. Tıklama yakalanıp uygulama içi geçişe çevriliyor,
  yani kullanıcı için hiçbir şey değişmiyor: tam sayfa yenilenmesi yok.
  Değiştirici tuşlar ve orta tuş dokunulmadan geçiyor.

  Aktif sekmede aria-current="page": ekran okuyucu hangi sayfada
  olunduğunu söylüyor; renk tek başına bunu anlatmıyor.
*/
/*
  MASAÜSTÜ ÜST MENÜ SEKMESİ — ÖĞRENCİ VE İŞVEREN AYNI DİL (10 Ekim 2026)

  Öğrenci menüsü #327 ile bağımsız sekmelere geçti: simge üstte, yazı
  altta; etkin sekmede mavi simge ve yazı, altta 3 px mavi çizgi (açık
  mavi zemin 27 Aralık 2026'da kalktı). İşveren menüsü gri kapsülde kalmıştı. İki menü artık
  sınıflarını BURADAN alıyor; biri değişince öteki geride kalmıyor.

  İki menü de yalnız masaüstünde çiziliyor (`hidden lg:flex`); telefonun
  alt menüsü ayrı bir bileşen ve bu sınıfları kullanmıyor.
*/
const MASAUSTU_MENU = 'hidden lg:flex items-stretch gap-1 shrink-0';
const MASAUSTU_SEKME =
  'relative flex flex-col items-center justify-center gap-1 min-w-[68px] xl:min-w-[84px] px-3 py-2 xl:px-4 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer select-none whitespace-nowrap shrink-0';
const MASAUSTU_SEKME_AKTIF =
  'text-blue-700 font-bold after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] after:rounded-full after:bg-blue-600';
const MASAUSTU_SEKME_PASIF = 'text-gray-600 hover:text-gray-900 hover:bg-gray-50';
const masaustuSekme = (aktif: boolean) =>
  `${MASAUSTU_SEKME} ${aktif ? MASAUSTU_SEKME_AKTIF : MASAUSTU_SEKME_PASIF}`;
const masaustuSekmeIkonu = (aktif: boolean) =>
  `w-5 h-5 shrink-0 transition-colors ${aktif ? 'text-blue-600' : 'text-gray-400'}`;

function baglantiTiklamasi(calistir: () => void) {
  return (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    calistir();
  };
}

export const Header: React.FC<HeaderProps> = ({
  hesapEtiketi = 'Öğrenci hesabı',
  activeTab,
  setActiveTab,
  activeSubTab,
  setActiveSubTab,
  userRole,
  setUserRole,
  activeStudent,
  activeCompany,
  allCompanies = [],
  onSelectCompany,
  isLoggedIn = true,
  onOpenLogin,
  onOpenRegister,
  onLogout,
  onOpenProfilVeCv,
  sosyalAvatarYolu = null,
  onOpenGuides,
  onOpenOpportunities,
  onOpenStajIlanlari,
  onOpenAnaSayfa,
  onOpenEmployer,
  onOpenEmployerLogin,
  bulunulanYol = '/',
  searchQuery,
  sirketAramasi,
  onSirketAramaDegis,
  onSearchChange,
  onNavigate,
  isAdmin = false,
  onOpenAdmin,
  onDunyaDegistir,
  okunmamisBildirim,
  onBildirimAc,
  sirketUyesiMi,
  sirketAdi = null,
  sirketLogosu = null,
}) => {
  const [sirketLogosuBozuk, setSirketLogosuBozuk] = useState(false);
  useEffect(() => setSirketLogosuBozuk(false), [sirketLogosu]);
  /*
    YÜZEN ÇUBUK AŞAĞI KAYDIRIRKEN ÇEKİLİYOR

    Çubuk ekranın dibinde duruyor ve okunan içeriğin üstünden geçiyor —
    yüzen tasarımın doğası bu. Sayfanın SONUNDA sorun yok (içeriğe çubuk
    kadar alt boşluk verildi) ama ortasında, örneğin başvuru listesinin
    süzgeç sekmeleri tam çubuğun arkasına denk geldiğinde, kullanıcı
    okumak için ileri geri kaydırmak zorunda kalıyordu.

    Aşağı kaydırmak "okumaya devam ediyorum" demek: çubuk çekiliyor.
    Yukarı kaydırmak "bir şey arıyorum" demek: geri geliyor. Gezinme
    her an bir parmak hareketi uzakta, ama okurken ekranı yemiyor.

    Eşik 8 piksel: eşiksiz kurulumda küçük dokunmatik titremeler çubuğu
    açıp kapatıyordu.
  */
  const [altMenuGorunur, setAltMenuGorunur] = useState(true);
  useEffect(() => {
    let sonY = window.scrollY;
    const kaydir = () => {
      const y = window.scrollY;
      const fark = y - sonY;
      if (Math.abs(fark) < 8) return;
      /* Sayfanın en tepesinde her zaman görünsün. */
      setAltMenuGorunur(fark < 0 || y < 80);
      sonY = y;
    };
    window.addEventListener('scroll', kaydir, { passive: true });
    return () => window.removeEventListener('scroll', kaydir);
  }, []);

  /*
    SEÇİLİ ÖĞE KENDİ GENİŞLİĞİNİ ALIYOR

    Beş öğenin hepsi `flex-1` iken 390 piksellik ekranda seçili öğenin
    yazısı kırpılıyordu: "İlanlar" yerine "İla...", "Fırsatlar" yerine
    "Fır...". Yazıyı yalnız seçilide göstermenin tek amacı hangi sayfada
    olunduğunu söylemek; kırpılınca o amaç boşa gidiyor.

    Seçili öğe artık `shrink-0`, kalanlar boşluğu paylaşıyor. Aynı kural
    işveren panelinde de var (src/ui/BottomNavigation).
  */
  /*
    ALT BAR EKRANIN TAM GENİŞLİĞİNDE

    Kenarlardan 12 piksel boşluklu, tam yuvarlak köşeli, gölgeli YÜZEN
    bir haptı. Beş sekmeye 375 piksellik ekranda 351 piksel kalıyordu,
    yani öğe başına 70 piksel; yazı sığmadığı için yalnız seçili öğede
    yazı vardı ve o öğe genişleyip komşularını itiyordu — sekme
    değiştirirken çubuğun içi oynuyordu.

    Çubuk artık ekranın iki kenarına yaslı, üstünde 1 piksellik bir
    çizgi var, gölgesi yok. Beş öğenin beşi de yazısını taşıyor.

    GÜVENLİ ALAN: alt dolgu `env(safe-area-inset-bottom)` kadar
    büyüyor; iPhone'da ana ekran çubuğu o kadar yer kaplıyor ve hesaba
    katılmazsa son sekmenin yazısı altında kalıyor. Sayfaların alt
    boşluğu (`pb-[calc(120px+env(safe-area-inset-bottom))]`) bu
    çubuktan yüksek: son kartın düğmesi çubuğun üstüne tamamen
    kaydırılabiliyor.
  */
  const altMenuClass =
    'lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-stretch justify-around gap-0.5 transition-transform duration-200';

  /*
    ÇUBUK ARTIK SAYDAM DEĞİL

    Zemin `bg-white/90` + bulanıklıktı. Yüzen bir çubuk zaten içeriğin
    üstünden geçiyor; yarı saydam olunca arkadaki yazı bulanık şekilde
    görünüyor ve ekran bozuk gibi duruyor — kullanıcı "düğmelerim kalmış"
    diyor. Opak zeminde örtme bir arayüz katmanı gibi okunuyor.

    Ölçüldü: sayfanın en dibinde son kartın düğmeleri 685. pikselde
    bitiyor, çubuğun üst kenarı 742'de — yani 57 piksel boşluk var ve
    hiçbir düğme erişilemez değil. Kaydırırken üstünden geçmesi ise yüzen
    tasarımın kendisi; onun için de aşağı kaydırınca çekiliyor.
  */

  /*
    Kayma değeri Tailwind sınıfıyla değil, satır içi biçemle veriliyor.
    `translate-y-[160%]` derlenen CSS'e HİÇ girmedi (canlıda doğrulandı:
    sınıf öğenin üzerindeydi ama computed `translate` 0% kalıyordu) —
    tarayıcı tarafında sessizce hiçbir şey yapmayan bir sınıf, çalışmayan
    bir özellik demek. Satır içi biçem tarama adımına bağlı değil.
  */
  const altMenuStil: React.CSSProperties = {
    transform: altMenuGorunur ? 'none' : 'translateY(160%)',
  };

  /*
    ALT BAR ÖĞESİ — İKON ÜSTTE, YAZI ALTTA, BEŞİNDE DE

    Yazı yalnız seçili öğedeydi ve o öğe `flex-1` yerine `shrink-0`
    olup genişliyordu: sekme değiştikçe beş öğenin genişliği yeniden
    dağılıyordu. Çubuk tam genişliğe inince öğe başına 75 piksel düştü
    ve 10 puntoluk en uzun etiket ("Fırsatlar") 48 piksel — hepsi
    sığıyor.

    Seçili öğeyi ayıran şey artık genişlik değil: renk ve ikonun
    arkasındaki hafif mavi kutu. Öğeler yerinden oynamıyor.
  */
  const altMenuOgesi = (secili: boolean) =>
    `flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-1 transition-colors ${
      secili ? 'text-blue-700' : 'text-gray-500 hover:text-gray-900'
    }`;
  const altMenuIkonu = (secili: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-xl transition-colors ${
      secili ? 'bg-blue-50 text-blue-600' : ''
    }`;
  const altMenuYazisi = (secili: boolean) =>
    `w-full truncate text-center text-[10px] leading-none ${secili ? 'font-bold' : 'font-medium'}`;

  const subMenuScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftPos, setScrollLeftPos] = useState(0);

  // Check scroll position to show/hide left-right helper buttons
  const checkScrollState = () => {
    const el = subMenuScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 5);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 5);
  };

  useEffect(() => {
    checkScrollState();
    window.addEventListener('resize', checkScrollState);
    return () => window.removeEventListener('resize', checkScrollState);
  }, [activeTab]);

  // Mouse wheel handler to convert vertical mouse wheel to horizontal scroll
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = subMenuScrollRef.current;
    if (!el) return;
    if (e.deltaY !== 0) {
      el.scrollLeft += e.deltaY;
      checkScrollState();
    }
  };

  // Drag-to-scroll with mouse
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = subMenuScrollRef.current;
    if (!el) return;
    setIsDragging(true);
    setStartX(e.pageX - el.offsetLeft);
    setScrollLeftPos(el.scrollLeft);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const el = subMenuScrollRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.5;
    el.scrollLeft = scrollLeftPos - walk;
    checkScrollState();
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Arrow buttons scrolling
  const scrollByAmount = (amount: number) => {
    const el = subMenuScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: amount, behavior: 'smooth' });
    setTimeout(checkScrollState, 250);
  };

  // Define dynamic contextual sub-menus for student tabs only (company has high-prominence top bar)
  const getSubMenuItems = () => {
    if (userRole === 'company' || activeTab === 'company-portal') {
      return [];
    }

    switch (activeTab) {
      case 'internships':
        // Embedded directly in the MatchedInternshipsView filter bar
        return [];
      case 'applications':
        // Embedded directly in the ApplicationsTrackerView banner
        return [];
      case 'badges':
        /*
          Kaldırıldı: sayfadaki gruplar zaten "Teknik yetenekler / Sosyal
          beceriler / Yabancı diller" başlıklarıyla ve test sayılarıyla
          duruyor. Şerit bunların birebir kopyasıydı — aynı seçimi iki
          ayrı yerde sunmak, ikisinin farklı şeyler olduğunu düşündürüyor.
        */
        return [];
      case 'profile':
        /*
          Kaldırıldı ve ARTIK ÇALIŞMIYORDU. Profil sayfası açılır bölümlere
          çevrildiğinde bu şeridin bağlandığı yapı ortadan kalktı;
          StudentProfileView `subTab` değerini hiç okumuyor. Yani sekmelere
          basmak görünüşte bir şey seçiyor ama sayfada hiçbir şey olmuyordu.
        */
        return [];
      default:
        return [];
    }
  };

  const subMenuItems = getSubMenuItems();

  /*
    İçerik sayfaları: rehber merkezi, tek rehber, bölümler, tek bölüm,
    hesaplama araçları ve işveren rehberi. Hepsi alt menüde "Rehber"
    altında toplanıyor — kullanıcı için hepsi aynı yerin parçası.
  */
  const rehberdeMi = /^\/(rehber|bolum|bolumler|araclar|isveren)(\/|$)/.test(bulunulanYol);
  const firsatlardaMi = /^\/(firsatlar|burslar|kyk|yurtdisi-firsatlari|yarismalar|firsat-takvimi|bana-uygun|kaydedilen-firsatlar)(\/|$)/.test(bulunulanYol);
  /*
    AĞIM = /baglantilar ve /takip

    Sosyal ağın girişi bugün bağlantılar sayfası (bağlantılar, gelen ve
    giden istekler). /profil/* BURAYA GİRMİYOR: başkasının profili bir
    sayfa, sekme değil; Profil de değil (o /cv). Orada hiçbir sekme
    yanmıyor, kurumsal sayfalardaki kuralla aynı.

    /takip 19 Eylül 2026'da eklendi. Profil kartındaki "takip" sayacının
    açtığı liste; kümeye girmeden önce 390'da ölçüldü — alt çubukta
    İLANLAR yanıyordu (activeTab 'internships' kalıyor ve adres onu
    ezmiyordu), 1280'de de üst sekme "Staj İlanları" idi. Kullanıcı Ağım
    dünyasındayken İlanlar'ın yanması onu yanlış yere ait hissettirir.
  */
  /*
    /takip ve /baglantilar profilin listeleri (1 Aralık 2026): profilden
    açılıyorlar, alt menüde Profil seçili kalıyor. Mesaj kapısı ve üst
    çubuk kuralları için eski küme `agimAilesi` olarak duruyor.
  */
  const agimAilesi = /^\/(agim|baglantilar|takip)(\/|$)/.test(bulunulanYol);
  const profilListesindeMi = /^\/(baglantilar|takip)(\/|$)/.test(bulunulanYol);
  const agimdaMi = agimAilesi && !profilListesindeMi;
  /*
    AKIŞIN KENDİ BAŞLIĞI VAR.

    `/agim` telefonda kompakt bir başlık çiziyor (paylaş · Senin için ·
    bağlantılar · bildirimler). Sitenin büyük üst çubuğu da çizilseydi
    ekranın üstünde iki başlık üst üste binerdi ve akışa kalan yer
    azalırdı. Geniş ekranda üst çubuk DURUYOR: orada akış ortalanmış bir
    sütun ve sayfanın gezinmesi hâlâ üstten yapılıyor.

    YALNIZ `/agim`, ALTI DEĞİL

    Kalıp önce `/agim/*` idi ve `/agim/baglantilar` de üst çubuksuz
    kalıyordu — ama o sayfanın kendi başlığı YOK. Sonuç: telefonda
    sayfanın tepesinde hiçbir çubuk, hiçbir geri dönüş yolu
    görünmüyordu (bildirildi, ekran görüntüsüyle). Yalnız akışın kendi
    başlığı var, o yüzden yalnız akış dışlanıyor.
  */
  /*
    `!sirketKabugu`: şirket hesabında /agim akış değil tek bir boş-durum
    kartı ve o kartın kendi başlığı yok. Üst çubuk telefonda gizlenseydi
    şirket o ekranda markasız ve zilsiz kalırdı (fikstürde ölçüldü:
    390 px'te "İşveren" rozeti ve zil yok).
  */
  /* Alanım ve Keşfet de akışın kabuğunda (Faz C): aynı kompakt başlık. */
  const akistaMi = /^\/agim(\/(alanim|kesfet))?$/.test(bulunulanYol) && userRole !== 'company';

  /*
    SAYFA ARAMASI ÜST ÇUBUKTA — TELEFONDA.

    İlanlar, Fırsatlar ve Rehber telefonda sayfanın içinde geniş birer
    arama kutusu çiziyordu; kutular kalktı, yerlerini buradaki iki simge
    aldı (`/agim` başlığındaki düzenle aynı).

    Metin BURADA, yerel durumda: bağlamda tutulsaydı her tuş vuruşu
    uygulamanın kökünü yeniden çizerdi. Sayfa kendi durumunu
    `onDegisti` ile güncellemeye devam ediyor — iki durum değil, tek
    yönlü akış (bkz. lib/sayfa-aramasi).
  */
  const sayfaAramasi = useSayfaAramasi();
  const [aramaAcik, setAramaAcik] = React.useState(false);

  /*
    ÜST BAŞLIK YALNIZ PROFİL ÇUBUĞU AÇIKKEN GİZLENİYOR (29 Aralık 2026)

    Telefonda kendi profilinde kaydırınca ad ve sekmeler üstte sabit kalıyor
    (`ProfilYapiskanCubuk`). İkisi birden dursaydı ekranın üstünü iki bar
    kaplardı; aşağı kayarken başlık çekiliyor, yukarı kayınca geliyor. Kural
    alt menününkiyle aynı değer. Çubuk olmayan sayfada olay hiç gelmiyor.
  */
  const baslikRef = React.useRef<HTMLElement>(null);
  const [profilCubugu, setProfilCubugu] = useState(false);
  useEffect(() => {
    const dinle = (olay: Event) => setProfilCubugu(Boolean((olay as CustomEvent<boolean>).detail));
    window.addEventListener('stajimvar:profil-cubugu', dinle);
    return () => window.removeEventListener('stajimvar:profil-cubugu', dinle);
  }, []);
  const baslikGizli = profilCubugu && !altMenuGorunur && !aramaAcik;
  React.useLayoutEffect(() => {
    if (!profilCubugu) return;
    const kok = document.documentElement;
    const boy = baslikRef.current?.offsetHeight ?? 0;
    kok.style.setProperty('--site-basligi', `${baslikGizli ? 0 : boy}px`);
    kok.style.setProperty('--site-basligi-boyu', `${boy}px`);
    kok.dataset.siteBasligi = baslikGizli ? 'gizli' : 'acik';
    return () => {
      kok.style.removeProperty('--site-basligi');
      kok.style.removeProperty('--site-basligi-boyu');
      delete kok.dataset.siteBasligi;
    };
  }, [profilCubugu, baslikGizli]);
  const [aramaMetni, setAramaMetni] = React.useState('');

  /* Sayfa değişince kutu kapanıyor: önceki sayfanın terimi burada kalmasın. */
  React.useEffect(() => {
    setAramaAcik(false);
    setAramaMetni('');
  }, [bulunulanYol]);
  /*
    ARAMA BAĞLAMI

    Üstteki kutu yalnızca STAJ İLANLARINDA arıyor: odaklanınca sekmeyi
    "internships"e çeviriyor. Yer tutucusu "Pozisyon, şirket veya burs
    ara" diyordu — burs yazan biri ilan listesine düşüyor ve hiçbir şey
    bulamıyordu.

    Burslar sayfasının kendi araması var ve o gerçekten bursları arıyor;
    orada üstteki kutu hiç çizilmiyor, yoksa aynı ekranda iki arama
    kutusu farklı şeyleri arardı.
  */
  const burslardaMi = /^\/burslar(\/|$)/.test(bulunulanYol);

  /*
    Kurumsal ve yasal sayfalar üçünden hiçbiri değil.

    Gizlilik ya da Hakkımızda açıkken alt menüde "İlanlar" yanıyordu; oysa
    kullanıcı ilanlarda değil. Hiçbiri seçili olmaması doğru bilgi.
  */
  const kurumsalSayfada = /^\/(hakkimizda|iletisim|gizlilik|cerez-politikasi|kvkk-aydinlatma-metni|kullanim-kosullari|ilan-kurallari|ilan-bildir)$/.test(
    bulunulanYol
  );

  /* İşveren tarafı: rehber ve sahiplenme sayfaları. */
  /*
    İşveren tarafı: /isveren, /isveren/ilan-ver, /stajyer-nasil-alinir
    ve şirket sayfaları. Üst çubuktaki düğmeler bu bayrağa bakıyor.
  */
  const isverendeMi = /^\/(isveren|stajyer-nasil-alinir|sirket)(\/|$)/.test(bulunulanYol);

  /*
    Yalnızca rehber merkezi ve rehber yazıları. `rehberdeMi` bölüm, araç ve
    işveren sayfalarını da kapsıyor; oralarda arama hâlâ ilan listesine
    götürüyor, çünkü o sayfaların arayacak kendi içeriği yok.
  */
  const rehberSayfasindaMi = /^\/rehber(\/|$)/.test(bulunulanYol);
  /*
    SOSYAL SAYFALARDA ÜST ARAMA KİŞİ ARIYOR

    /cv sağ sütununda ayrı bir "Kullanıcı adıyla ara" kutusu vardı ve üst
    çubukta aynı anda "Pozisyon veya şirket ara" duruyordu: aynı ekranda
    iki arama kutusu, ikisi farklı şey arıyor. Burslarda ve rehberde aynı
    sorun aynı yolla çözülmüştü — tek kutu, bulunulan sayfaya göre
    davranıyor. Sosyal sayfalar (birleşik profil, profil sayfaları,
    topluluklar, bağlantılar) da o kalıba girdi.

    Yazılan metin `onSearchChange`e GİTMİYOR: o çağrı App'te ilan
    listesini süzüyor ve boş olmayan her terimde ana sayfaya götürüyor.
    Kişi araması kendi yerel durumunda; /cv'de yazılan ad ilan süzgecini
    kirletmiyor ve kullanıcıyı sayfadan atmıyor.
  */
  /*
    `agim` DE BU KÜMEDE — ALT ÇUBUKTA İKİ SEKME BİRDEN YANIYORDU

    Akışa girildiğinde `activeTab` 'internships' olarak kalıyor ve
    `ilanlardaMi` yalnız bu kümeyi dışlıyor; küme /agim'i saymadığı için
    alt çubukta hem Ağım hem İlanlar yanıyordu. Bulunulan adres sekmeyi
    ezmeli: her an tek sekme.

    Yan etkisi de doğru: üst çubuktaki arama /agim'de de kişi arıyor —
    akışın kendi arama panelinin aradığı şeyle aynı.

    /takip de bu kümede (19 Eylül 2026): takip ettiklerinin listesi bir
    kişi listesi ve orada üst çubuğun "Pozisyon veya şirket ara" olması
    ölçüldü — /baglantilar ile aynı ekran, aynı arama olmalı.
  */
  const sosyaldeMi = /^\/(agim|cv|profil|topluluklar|baglantilar|takip)(\/|$)/.test(bulunulanYol);
  /*
    Kişi araması yalnız oturumu olan öğrenci hesabına: `sosyal_kullanici_ara`
    çağıranın görebildiği profilleri tarıyor, oturumsuz çağrı boş döner ve
    boş liste "kimse yok" gibi okunurdu. Yönetici hesabı arayüzde öğrenci
    görünümünü kullanıyor (`userRole` 'student', ayrıca `isAdmin`), yani
    bu koşul onu dışarıda bırakmıyor. Şirket hesabı ve şirket portalı
    sekmesi, ilan araması gibi burada da dışarıda.
  */
  const kisiAramasiCizilsin =
    sosyaldeMi && isLoggedIn && userRole === 'student' && activeTab !== 'company-portal' && Boolean(onNavigate);
  const [kisiSorgusu, setKisiSorgusu] = useState('');
  const [kisiListesiAcik, setKisiListesiAcik] = useState(false);
  const kisiAramaKabi = useRef<HTMLDivElement>(null);
  /*
    "ARA" DÜĞMESİ VE ENTER (27 Aralık 2026)

    Kutu yazarken süzüyor ama ana sayfada ve rehber yazısında süzülecek
    liste yok: terim adrese yazılıyor, ekranda bir şey değişmiyordu.
    Gönderince terim, listesi olan sayfaya taşınıyor. Listenin kendisindeyken
    sonuç zaten ekranda; adres değişmiyor ki açık süzgeçler düşmesin.
  */
  const ustAramaGonder = (olay: React.FormEvent) => {
    olay.preventDefault();
    if (sosyaldeMi) {
      if (kisiSorgusu) setKisiListesiAcik(true);
      return;
    }
    const liste = rehberSayfasindaMi ? '/rehber' : '/staj-ilanlari';
    if (bulunulanYol.replace(/\/+$/, '') === liste) {
      window.scrollTo(0, 0);
      return;
    }
    onNavigate?.(aramaAdresi(liste, '', searchQuery ?? ''));
  };
  /* Sayfadan çıkınca sorgu sıfırlanıyor: /cv'de yazılan ad /topluluklar'da liste açmasın. */
  useEffect(() => {
    setKisiSorgusu('');
    setKisiListesiAcik(false);
  }, [bulunulanYol]);
  /*
    Dışarı tıklama listeyi kapatıyor; dişli menüsündeki kalıp
    (`ProfilAyarMenusu`). Kutu ve liste aynı kabın içinde, ikisine
    basmak kapatmıyor.
  */
  useEffect(() => {
    if (!kisiListesiAcik) return;
    const disariTikla = (olay: MouseEvent) => {
      if (kisiAramaKabi.current?.contains(olay.target as Node)) return;
      setKisiListesiAcik(false);
    };
    document.addEventListener('mousedown', disariTikla);
    return () => document.removeEventListener('mousedown', disariTikla);
  }, [kisiListesiAcik]);
  /*
    `sosyaldeMi` de dışlanıyor: /cv'de activeTab hâlâ 'internships'
    kalıyor (sosyal rotalar sekme değil adresle çiziliyor), İlanlar ile
    Profil aynı anda basılı görünüyordu. Alt çubukta her an tek sekme.
  */
  /*
    /kampusum (25 Eylül 2026): telefonda sol üstteki Kampüsüm düğmesinin
    sayfası. Alt çubuktaki beş sekmenin hiçbiri değil; `activeTab`
    'internships' ya da 'profile' kalıyor ve adres onu ezmezse İlanlar
    ya da Profil yanardı. Seçili görünen tek şey düğmenin kendisi.
  */
  const kampustaMi = /^\/kampusum(\/|$)/.test(bulunulanYol);
  /*
    /staj-ilanlari DA "ilanlar" SEKMESİ

    Sekme artık oraya götürüyor; koşul yalnız `activeTab`e bakınca sayfa
    açıkken hiçbir sekme yanmıyordu — kullanıcı nerede olduğunu üst
    çubuktan okuyamıyordu.
  */
  /*
    /mesajlar da adresle çiziliyor: `activeTab` 'internships' (ya da
    'profile') kaldığı için "İlanlar" seçili görünüyordu.
  */
  const mesajlardaMi = /^\/mesajlar(\/|$)/.test(bulunulanYol);
  const stajIlanlarindaMi = bulunulanYol === '/staj-ilanlari';
  const ilanlardaMi =
    stajIlanlarindaMi ||
    (!mesajlardaMi &&
      (!rehberdeMi && !firsatlardaMi && !kurumsalSayfada && !sosyaldeMi && !kampustaMi && activeTab === 'internships'));
  /*
    MASAÜSTÜ "ANA SAYFA" SEKMESİ (17 Aralık 2026, kullanıcı kararı)

    Geniş ekranda ana sayfa artık ilan listesi değil, dinamik vitrin
    (components/anasayfa/AnaSayfaVitrini). Masaüstünde "/" kendi
    sekmesinde yanıyor; "Staj İlanları" yalnız ilan listesinde. Telefonun
    alt menüsü değişmedi: orada "İlanlar" hâlâ "/" ve `ilanlardaMi`.
  */
  const anaSayfadaMi = bulunulanYol === '/' && ilanlardaMi && !stajIlanlarindaMi;
  const masaustuIlanlardaMi = ilanlardaMi && !anaSayfadaMi;
  /*
    Birleşik profil ekranının KENDİ ADRESİ var (/cv, /cv/yazdir). Alt
    menüdeki Profil oraya gidiyor ama seçili vurgusu yalnızca
    `activeTab === 'profile'`e bakıyordu: kullanıcı Profil'e basıp /cv'ye
    gidiyor, alt menüde hiçbir şey yanmıyordu — bastığı düğme sönük
    kalıyordu. Adres de sekme kadar geçerli bir sinyal.
  */
  const cvEkranindaMi = /^\/cv(\/|$)/.test(bulunulanYol);
  /*
    `!agimdaMi`: sekme durumu 'profile' iken /baglantilar'a geçilirse
    activeTab değişmiyor; adres sekmeyi eziyor ki Profil ile Ağım aynı
    anda yanmasın. Alt çubukta her an tek sekme.
  */
  const profildeMi = cvEkranindaMi || profilListesindeMi || (!mesajlardaMi && !rehberdeMi && !kurumsalSayfada && !agimdaMi && !kampustaMi && activeTab === 'profile');

  /*
    MESAJ DÜĞMESİ TELEFONDA SOLDA (kullanıcı isteği, 25 Eylül 2026:
    "Mesaj logosu tüm sayfalarda sol tarafa geçsin").

    Tek bileşen, tek yer: düğme rozetini kendisi okuyor ve her örnek ayrı
    bir abonelik açıyor, o yüzden CSS ile iki kopya çizip birini gizlemek
    yerine matchMedia ile hangi kümede çizileceği seçiliyor. Geniş ekranda
    yeri değişmedi (sağ küme, zilin solu).

    Yan kazanç: telefonda sağda zil + arama kaldı. Oturumlu öğrencide ilan
    sayfasında sağda üç düğme (mesaj, zil, arama) 28 px ortalı logoya
    10 px biniyordu (ölçüldü); her yanda en çok iki düğme sığıyor.
  */
  const genisEkran = useGenisEkran();
  /*
    MESAJ DÜĞMESİ İŞVERENDE DE (28 Eylül 2026)

    Koşul `userRole === 'student'` idi: mesajlaşma yalnız öğrenciler
    arasındaydı. İşveren artık aday listesinden site içi mesaj
    başlatabiliyor (20261116010000) ve girişi olmayan bir kutuya yazmak,
    adayın yanıtını okuyamamak demekti — düğme hem kapı hem okunmamış
    rozeti.

    Alt menüye sekme EKLENMEDİ. Çubuk 28 Eylül 2026'da kullanıcı
    kararıyla DÖRDE indirildi (İlanlar · Başvurular · Rehber · Şirketim);
    oraya Mesajlar koymak o kararı geri almak olurdu. Kapı üst çubukta,
    öğrencideki yerin aynısında — ve telefonda şirket paneli mesaj
    kümesinde olduğu için her panel ekranında görünüyor.
  */
  const mesajDugmesiCizilsin =
    isLoggedIn && (userRole === 'student' || userRole === 'company') && Boolean(onNavigate);
  /*
    SOLDA EN ÇOK BİR BAĞLAMSAL AKSİYON (mobil sadeleştirme, 25 Eylül 2026)

    Telefonda sol küme sayfaya göre TEK düğme taşıyor; sağda zil ve arama,
    ortada logo her sayfada aynı:
      İlanlar                 → süzgeç
      Ana Sayfa (28 Aralık 2026), Ağım (/agim, /baglantilar, /takip) ve
      /mesajlar → mesajlar
      diğerleri               → boş
    Önce /cv'de Kampüs + mesaj, ilanlarda süzgeç + mesaj yan yana
    çiziliyordu. Mesajların kapısı artık Ağım (Ağım'ın kendi üst çubuğunda
    da solda); geniş ekranda sağ kümedeki yeri değişmedi.

    PROFİLDE SOL BOŞ (son rötuş, 25 Eylül 2026): Kampüs simgesi profil
    üst çubuğundan kalktı. Kampüs'ün telefondaki kapısı profildeki OKUL
    satırı (ProfilBasligi ve ziyaretçi görünümü: okul adı `/kampusum` ya
    da `/kampusum/<ad>` bağlantısı); geniş ekranda panel profilin içinde.
  */
  /*
    ŞİRKET PANELİ DE MESAJ KÜMESİNDE (28 Eylül 2026)

    Telefonda sol küme tek bağlamsal aksiyon taşıyor ve mesaj yalnız Ağım
    ailesinde + /mesajlar'da çiziliyordu. İşveren artık aday listesinden
    mesaj başlatıyor; kapı o ekranlarda hiç görünmeseydi gönderdiği
    mesajın yanıtına telefondan ulaşamazdı — ölçülebilir bir çıkmaz.

    Şirket panelinde solda başka aksiyon YOK (süzgeç ilan listesine ait),
    yani "en çok bir aksiyon" kuralı bozulmuyor.
  */
  const sirketPanelindeMi = /^\/sirket(\/|$)/.test(bulunulanYol);
  const mesajKumesindeMi =
    agimAilesi ||
    (userRole === 'student' && anaSayfadaMi) ||
    /^\/mesajlar(\/|$)/.test(bulunulanYol) ||
    (userRole === 'company' && sirketPanelindeMi);
  const solAksiyon: 'suzgec' | 'mesaj' | null =
    ilanlardaMi && sayfaAramasi?.onSuzgec
      ? 'suzgec'
      : mesajKumesindeMi && mesajDugmesiCizilsin
        ? 'mesaj'
        : null;
  /*
    PROFİLDE ARAMA = KİŞİ ARAMASI (son rötuş, 25 Eylül 2026): /cv ve
    /profil/<ad> telefonda sayfa araması kaydetmiyor, sağda yalnız zil
    kalıyordu. Simge sitenin çalışan kişi aramasını açıyor — geniş
    ekrandaki üst çubuk kutusu ve Ağım'ın araması ile aynı parça
    (`KullaniciAramaSonuclari`), aynı yetki (`kisiAramasiCizilsin`).
  */
  const profilKisiAramasi =
    !sayfaAramasi && kisiAramasiCizilsin && /^\/(cv|profil)(\/|$)/.test(bulunulanYol);

  /*
    ŞİRKET KABUĞUNUN SEKMELERİ ADRESLE YANIYOR

    İlanlar sekmesi /sirket/ilanlar ve ilan formu /sirket/ilan/*;
    Başvuranlar /sirket/basvuranlar (18 Eylül 2026'ya kadar İlanlar'ın
    ikinci görünümüydü, artık kendi sekmesi — iki sekme aynı anda
    yanmasın diye İlanlar kümesinden çıktı); Profil /sirket/profil.
    Herkese açık şirket sayfası (/sirket/<slug>) BU KÜMEDE DEĞİL: orası
    bir sayfa, sekme değil — öğrenci kabuğundaki kurumsal sayfa
    kuralıyla aynı.
  */
  const sirketKabugu = userRole === 'company';
  const sirketIlanlarindaMi = /^\/sirket\/(ilanlar|ilan)(\/|$)/.test(bulunulanYol);
  const sirketBasvuranlarindaMi = /^\/sirket\/basvuranlar(\/|$)/.test(bulunulanYol);
  /*
    ADAY KEŞFİ ŞİRKETİM'E AİT (6 Ekim 2026): keşfin girişi artık Şirketim
    kartındaki "Adayları keşfet" bağlantısı. Keşif (/sirket/adaylar) ve
    oradan açılan aday profili (/sirket/aday/<id>) Şirketim sekmesini
    yakıyor; Başvurular yalnız /sirket/basvuranlar'da seçili.
  */
  const sirketProfilindeMi = /^\/sirket\/profil(\/|$)/.test(bulunulanYol);
  /*
    ADAYLAR KENDİ SEKMESİNDE (10 Kasım 2026): keşif Şirketim kartındaki
    bağlantının arkasında kalınca dışarıdan değerlendiren bulamadı. Keşif
    ve aday profili artık Adaylar sekmesini yakıyor.
  */
  const sirketAdaylardaMi = /^\/sirket\/(adaylar|aday)(\/|$)/.test(bulunulanYol);
  /* Şirket ana adresi: marka buraya götürüyor. */
  const anaAdres = sirketKabugu ? '/sirket/ilanlar' : '/';

  /*
    TELEFONDA ARAMA ZİLİN YANINDA

    Marka telefonda ortada. Arama her zaman en sağda (bkz. aşağıdaki
    `{aramaDugmesi}`); solda yalnız Kampüsüm (İlanlar ve Fırsatlar
    dışında) ve İlanlar'daki süzgeç.
    Masaüstünde düğme zaten `lg:hidden`.
  */
  const zilVarMi = Boolean(isLoggedIn && onBildirimAc);
  /*
    ANA SAYFADA ÜST ARAMA SİMGESİ YOK (kullanıcı isteği, 16 Aralık 2026)

    İlanlar ana sayfası (/) telefonda üst kartın hemen altında kendi geniş
    arama kutusunu çiziyor; sağ köşedeki simge aynı aramayı ikinci kez
    sunuyordu. Orada simge çizilmiyor; süzgeç simgesi solda kalıyor.
    Diğer sayfalarda (/staj-ilanlari dahil) simge yerinde.
  */
  const anaSayfaKendiAramasiVar = bulunulanYol === '/' && activeTab === 'internships' && !profilKisiAramasi;
  /* /staj-ilanlari telefonunda arama kutusu sayfanın kendisinde (MobilIlanUstu); tablette simge duruyor. */
  const telefondaSayfaKutusuVar = stajIlanlarindaMi && !profilKisiAramasi;
  const aramaDugmesi = sayfaAramasi || profilKisiAramasi ? (
    <button
      type="button"
      onClick={() => {
        setAramaAcik((a) => {
          if (a) {
            setAramaMetni('');
            sayfaAramasi?.onDegisti('');
            setKisiSorgusu('');
          }
          return !a;
        });
      }}
      aria-label={aramaAcik ? 'Aramayı kapat' : (sayfaAramasi?.yerTutucu ?? 'Kişi ara')}
      aria-expanded={aramaAcik}
      className={`relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-gray-100 lg:hidden ${telefondaSayfaKutusuVar ? 'max-sm:hidden' : ''}`}
    >
      {aramaAcik ? <X className="h-6 w-6" /> : <Search className="h-6 w-6" />}
    </button>
  ) : null;

  return (
    <>
      <header
        ref={baslikRef}
        inert={baslikGizli}
        style={baslikGizli ? { transform: 'translateY(-110%)' } : undefined}
        /* `akistaMi` → telefonda gizli; gerekçesi tanımın yanında. */
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-2xs transition-[color,background-color,transform] duration-200 motion-reduce:transition-none ${
          akistaMi ? 'hidden lg:block' : ''
        }`}
      >
        <div className={`${SAYFA_GENISLIGI} mx-auto px-4 sm:px-6 lg:px-8 xl:px-10`}>
        {/* Main Nav Bar */}
        <div className="relative flex items-center justify-between h-14 sm:h-18 gap-2 sm:gap-4">
          {/*
            TELEFONDA DİZİLİM: SİMGELER · MARKA · SİMGELER

            MARKA AKIŞTA, MUTLAK KONUMDA DEĞİL (26 Aralık 2026). Mutlak
            ortalama yan simgelerin genişliğini bilmiyordu: profili yüklenmeyen
            hesapta sağa çıkış düğmesi eklenince marka zilin altına giriyordu.
            Şimdi iki yan küme boşluğu eşit bölüşüyor (`flex-1`), marka yine
            tam ortada; bir küme payından genişse marka öteki yana kayıyor,
            yer yetmezse punto küçülüyor. Simgeler küçülmüyor.

            `lg:` altında bu kap `contents`: üç parça doğrudan çubuğun
            çocuğu. `lg:` üstünde eski kap ve eski sıra (marka, menü).
          */}
          <div className="min-w-0 max-lg:contents lg:flex lg:flex-none lg:items-center lg:gap-6">
            {/*
              KAP HER İKİ KABUKTA DA `flex items-center`; şirkette ayrıca
              `gap-2` (rozet markanın yanına dizilsin diye).

              Önce `flex` yalnız şirkette vardı. Öğrencide kap sıradan bir
              blok kutu olduğu için içindeki satır içi bağlantının altına
              satır kutusu boşluğu ekleniyordu: kap 31 piksel, bağlantı 28
              piksel, bağlantı kabın tepesine yapışıyordu. Kap çubuğun
              ortasına oturduğunda bile bağlantının merkezi 1,5 piksel
              yukarıda kalıyordu (1280'de 34,5'e karşı pil 36). `flex` ile
              kabın yüksekliği bağlantıya eşitleniyor ve fark 0 oluyor.
            */}
            <div className={`order-2 flex min-w-0 items-center lg:order-none lg:shrink-0 ${sirketKabugu ? 'gap-2' : ''}`}>
              {/*
                ŞİRKET KABUĞUNDA LOGO 44 PİKSEL DOKUNMA ALANI (26 Eylül 2026):
                bağlantı yalnız yazının kendisi kadardı (127×28). `min-h-11`
                yalnız kutuyu uzatıyor; yazı boyutu `Logo`nun kendi
                sınıflarında, değişmedi. Öğrenci kabuğundaki logo aynı kaldı.
              */}
              {/*
                PUNTO YERE GÖRE: kutu 28 pikselin sığdığı 8.6rem; daralınca
                yazı kutunun genişliğiyle küçülüyor. `sm:` üstünde kutu yok.
              */}
              <div className="flex min-w-0 items-center justify-center max-sm:w-[8.6rem] max-sm:[container-type:inline-size] max-sm:[--logo-punto:min(28px,20.4cqw)]">
                <Logo
                  href={anaAdres}
                  className={sirketKabugu ? 'min-h-11' : ''}
                  onClick={() => {
                    if (sirketKabugu) {
                      onNavigate?.('/sirket/ilanlar');
                      return;
                    }
                    setUserRole('student');
                    setActiveTab('internships');
                  }}
                />
              </div>
              {/*
                "İŞVEREN" ROZETİ — eski şirket kabuğundan korunan tek işaret.
                Monospace YALNIZCA etikette; gövde metninde kullanmak
                çubuğu terminal taklidine çevirirdi. Kontrast: #1D4ED8 /
                #EFF6FF = 6.16:1 (sirket/renk.ts'de hesaplandı).
              */}
              {sirketKabugu && (
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: SIRKET_ROZET, color: SIRKET_VURGU_KOYU }}
                >
                  İşveren
                </span>
              )}
            </div>
            {/* SOL KÜME — TELEFONDA MARKANIN SOLU; boşken de payını alıyor ki marka ortada kalsın. */}
            <div className="order-1 flex flex-1 items-center gap-1 sm:gap-2 lg:hidden">
            {/*
              ANA SAYFA VE FOTOĞRAF PAYLAŞMA SİMGELERİ KALDIRILDI
              (kullanıcı isteği, 25 Eylül 2026).

              Ana sayfa düğmesi (ev simgesi, 17 Eylül 2026) logoyla AYNI
              adrese gidiyordu: logo zaten `href={anaAdres}` ve telefonda
              ortada. Aynı yere giden iki öğe köşeyi boşa harcıyordu.

              Fotoğraf paylaşma simgesi yalnız `/cv`de çiziliyordu. `/cv`de
              aynı iş telefonda da görünen bir düğmeyle duruyor: "Paylaşımlar"
              başlığının yanındaki "Fotoğraf paylaş" (`SosyalProfilSayfasi`,
              koşulu sunucunun önkoşulu — `yayinda_mi` + `sector_id`). Önkoşul
              yokken simge de bir şey yapmıyordu (`onOnKosulEksik` boştu),
              yani kaybolan bir yol yok. Sahibin `/profil/<ad>` kartındaki
              ikon hap ve Ağım'ın kendi üst çubuğundaki giriş yerinde. Simge
              bu kümenin içindeydi ve küme `lg:hidden`: geniş ekranda zaten
              görünmüyordu.
            */}

            {/*
              ARAMA VE SÜZGEÇ — YALNIZ TELEFONDA VE YALNIZ KAPSAM VARSA.

              `lg:hidden`: geniş ekranda sayfanın kendi arama kutusu
              ve süzgeç paneli yerinde duruyor, masaüstü düzeni
              değişmedi. Kapsam yoksa (örneğin hukuki sayfalar) hiç
              çizilmiyor — çalışmayan bir simge göstermek olmayan
              bir özelliği vaat etmek olurdu.
                */}

            {/*
              SÜZGEÇ SİMGESİ ÜST ÇUBUKTA (onaylanan tasarım)

              Bir süre kaldırılmıştı ve paneli sayfadaki "Filtrele" çipi
              açıyordu. Onaylanan İlanlar tasarımında çip satırı yok: panelin
              tek girişi yine burası. Rozet açık süzgeç sayısını söylüyor.
            */}
            {/*
              YALNIZ İLANLAR'DA. Fırsatlar ve Rehber de süzgeç tutamağı
              kaydediyor; simge onlarda çizilseydi o sayfaların başlığı da
              değişirdi. Onaylanan düzen yalnız İlanlar'ın.
            */}
            {solAksiyon === 'suzgec' && sayfaAramasi?.onSuzgec && (
              <button
                type="button"
                onClick={sayfaAramasi.onSuzgec}
                aria-expanded={sayfaAramasi.suzgecAcik ?? false}
                aria-label={
                  sayfaAramasi.acikSuzgec
                ? `Filtreler (${sayfaAramasi.acikSuzgec} açık)`
                : 'Filtreler'
                }
                className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-gray-100 lg:hidden"
              >
                <SlidersHorizontal className="h-6 w-6" />
                {/* Rozet GERÇEK sayı; sıfırken hiç çizilmiyor. */}
                {Boolean(sayfaAramasi.acikSuzgec) && (
                  <span className="absolute right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {sayfaAramasi.acikSuzgec}
                  </span>
                )}
              </button>
                )}

            {/* MESAJLAR — telefonda sol kümenin sonunda (gerekçe `mesajDugmesiCizilsin`de). */}
            {!genisEkran && solAksiyon === 'mesaj' && onNavigate && (
              <MesajKutusuDugmesi onNavigate={onNavigate} />
            )}

            </div>

            {/* Desktop Student Navigation Bar */}
            {/*
              SEKMELER BAĞIMSIZ (10 Ekim 2026, referans tasarım)

              Dört sekme gri bir hap grubunun içindeydi. Artık her biri kendi
              başına duruyor: simge üstte, yazı altta; etkin sekmede mavi
              simge, mavi yazı, açık mavi zemin ve altta mavi çizgi. Bu menü
              yalnız masaüstünde çiziliyor (`hidden lg:flex`), telefonun alt
              menüsü ayrı ve dokunulmadı. Bağlantılar, `aria-current` ve
              tıklama işleyicileri aynı.
            */}
            {userRole === 'student' && activeTab !== 'company-portal' && (
              <nav className={MASAUSTU_MENU}>
                {/*
                  1. İş & Staj İlanları

                  Seçili görünme koşulu yalnızca `activeTab` idi. Rehber ya da
                  burs sayfasına geçildiğinde o durum değişmediği için sekme
                  ilanlarda takılı kalıyordu: kullanıcı rehberi okurken üstte
                  hâlâ "İş & Staj İlanları" yanıyordu. Artık bulunulan yol da
                  hesaba katılıyor (ilanlardaMi).
                */}
                {/*
                  SEKME ARTIK /staj-ilanlari'na GİDİYOR

                  Ölçüldü (Search Console): "staj" içeren sorgularda ana
                  sayfa 137 gösterim alıyor, TEK tıklama yok; tam "staj
                  ilanları" sorgusunda hiç gösterim almıyor. Ana sayfa
                  markayı ve ürünün tamamını anlatıyor — arama motoru onu
                  "StajımVar nedir"e eşliyor.

                  Süzgeçli GERÇEK liste ana sayfada duruyor ve
                  kaybolmadı: /staj-ilanlari'nın en üstünde "Tüm staj
                  ilanlarını filtrele" düğmesi oraya götürüyor. Telefonun
                  alt menüsündeki "İlanlar" sekmesi de ana sayfada kaldı;
                  o uygulamanın kabuğu, arama motorundan gelen
                  ziyaretçinin menüsü değil.
                */}
                {/* 0. Ana Sayfa — yalnız masaüstü (bkz. anaSayfadaMi). */}
                <a
                  id="nav-tab-home"
                  href="/"
                  aria-current={anaSayfadaMi ? 'page' : undefined}
                  onClick={baglantiTiklamasi(() => {
                    if (onOpenAnaSayfa) {
                      onOpenAnaSayfa();
                      return;
                    }
                    setActiveTab('internships');
                    setActiveSubTab('all');
                  })}
                  className={masaustuSekme(anaSayfadaMi)}
                >
                  <House className={masaustuSekmeIkonu(anaSayfadaMi)} />
                  <span>Ana Sayfa</span>
                </a>

                <a
                  id="nav-tab-internships"
                  href="/staj-ilanlari"
                  aria-current={masaustuIlanlardaMi ? 'page' : undefined}
                  onClick={baglantiTiklamasi(() => {
                    if (onOpenStajIlanlari) {
                      onOpenStajIlanlari();
                      return;
                    }
                    setActiveTab('internships');
                    setActiveSubTab('all');
                  })}
                  className={masaustuSekme(masaustuIlanlardaMi)}
                >
                  <Briefcase
                    className={masaustuSekmeIkonu(masaustuIlanlardaMi)}
                  />
                  <span>İlanlar</span>
                </a>

                {/*
                  BURS VE REHBER SEKMELERİ HERKESE AÇIK

                  Bu iki sekme `isLoggedIn` koşulunun içindeydi. Koşul, artık
                  var olmayan "Başvurularım" ve "Yetenek Doğrulama" sekmeleri
                  için konmuştu (ziyaretçi kendisine ait sanacağı örnek veri
                  görüyordu); onlar kaldırılınca koşul geride kaldı.

                  Sonuç: gizli sekmede açan bir ziyaretçi yalnızca "İş & Staj
                  İlanları"nı görüyordu — burs listesi ve rehber, sitenin
                  arama motorundan gelen ziyaretçiye açılan iki kapısı olduğu
                  hâlde menüde yoktu. İkisi de giriş istemeyen genel içerik.
                */}
                <>
                {/*
                  "Yetenek Doğrulama" sekmesi kaldırıldı.

                  Test çözmek ayrı bir iş değil, profil doldurmanın parçası:
                  kişi yeteneğini yazıyor, sonra o yeteneği doğruluyor. İkisini
                  ayrı sekmelere bölmek aynı işi iki yere dağıtıyordu — kullanıcı
                  yeteneğini profile ekliyor, doğrulamak için başka sekmeye
                  gidiyordu.

                  Testler artık Özgeçmiş & Profil sayfasının içinde, eklenen
                  yeteneklerin hemen altında.
                */}

                {/*
                  Fırsatlar sekmesi üst menüden kalktı (18 Aralık 2026, kullanıcı kararı):
                  fırsatlara ana sayfadaki kategori kartları ve bannerlardan ulaşılıyor;
                  /firsatlar sayfası ve alt bilgideki bağlantılar yerinde (arama motoru için).
                */}

                {/*
                  3. Ağım — sosyal ağın girişi.

                  Buradaki "Etkinlikler" (Keşfet, /kesfet) sekmesi 11 Eylül
                  2026'da kalktı: sayfadaki 163 kaydın hiçbiri kariyer
                  etkinliği değildi (konser 57, festival 52, sergi 29,
                  tiyatro 19, atölye 5, müze 1 — göç 20260926120000) ve
                  bölüm arşive alındı. Boşalan yere sosyal ağ geldi;
                  adres bugün için bağlantılar sayfası. Akış ayrı bir iş,
                  gelince aynı sekmenin altına girecek.
                */}
                <a
                  id="nav-tab-network"
                  href="/baglantilar"
                  aria-current={agimdaMi ? 'page' : undefined}
                  onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/agim')) : undefined}
                  className={masaustuSekme(agimdaMi)}
                >
                  <Users className={masaustuSekmeIkonu(agimdaMi)} />
                  <span>Topluluk</span>
                </a>

                {/*
                  Rehber sekmesi. Boşalan yere içerik geldi: staj sürecinin
                  bilinmeyen kısımları (belge, sigorta, CV, mülakat). Aynı
                  zamanda sitenin keşif kanalı — davet e-postası
                  gönderemediğimiz için hem öğrenci hem işveren bize arama
                  motorundan, bu sayfalar üzerinden geliyor.
                */}
                <a
                  id="nav-tab-guides"
                  href="/rehber"
                  aria-current={rehberdeMi && !isverendeMi ? 'page' : undefined}
                  onClick={baglantiTiklamasi(() => onOpenGuides?.())}
                  className={masaustuSekme(rehberdeMi && !isverendeMi)}
                >
                  <BookOpen
                    className={masaustuSekmeIkonu(rehberdeMi && !isverendeMi)}
                  />
                  <span>Rehber</span>
                  {/*
                    SEKMELERDEKİ MAVİ NOKTA KALDIRILDI

                    Seçili sekmeyi zaten dolu hap (beyaz zemin + mavi yazı)
                    gösteriyordu; yanındaki nokta ikinci bir işaretti ve
                    bildirim rozeti gibi okunuyordu — "Rehber'de okunmamış
                    bir şey var" sanılıyordu.
                  */}
                </a>

                {/*
                  "Başvurularım" sekmesi kaldırıldı.

                  Aynı gerekçe "Yetenek Doğrulama"da olduğu gibi: başvuru takibi
                  ayrı bir iş değil, kişinin kendi dosyasının parçası. Kullanıcı
                  profilini dolduruyor, başvuruyor, sonra ne olduğuna bakıyor —
                  bunlar tek bir yerde olmalı. Üç sekme arasında gidip gelmek
                  aynı işi bölüyordu.

                  Başvurular artık Özgeçmiş & Profil sayfasının en üstünde;
                  sayaç da o sekmenin üstünde duruyor.
                */}

                {/*
                  "Özgeçmiş & Profil" SEKMESİ KALDIRILDI.

                  Sağdaki avatar düğmesi zaten aynı yere götürüyordu: aynı
                  hedefe iki ayrı düğme, üstelik yan yana. Kullanıcı hangisine
                  bastığını değil, ikisinin farklı bir şey yapmasını bekliyor.

                  Başvuru sayacı kaybolmadı — avatarın üstüne taşındı. Sekmeyi
                  silip sayacı da silmek, düğmeyi kaldırmakla kalmayıp bilgiyi
                  de kaldırmak olurdu.
                */}

                </>

              </nav>
            )}

            {/*
              MASAÜSTÜ ŞİRKET GEZİNMESİ — ÖĞRENCİYLE AYNI KAPSÜL

              Eski "Şirket Portalı" sekmeleri (Başvuranlar, Aday Havuzu,
              Kanban, Yeni İlan) kalktı; hiçbiri artık bir ekrana
              bağlanmıyordu. Dört sekme öğrenci kapsülüyle birebir aynı
              sınıflarda; yalnız İlanlar şirketin kendi ilanlarına gidiyor.
              Profil sağdaki hesap bağlantısında (öğrencide de öyle).
            */}
            {sirketKabugu && (
              <nav className={MASAUSTU_MENU}>
                <a
                  id="nav-tab-sirket-ilanlar"
                  href="/sirket/ilanlar"
                  aria-current={sirketIlanlarindaMi ? 'page' : undefined}
                  onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/ilanlar')) : undefined}
                  className={masaustuSekme(sirketIlanlarindaMi)}
                >
                  <Briefcase className={masaustuSekmeIkonu(sirketIlanlarindaMi)} />
                  <span>İlanlar</span>
                </a>
                {/*
                  BAŞVURANLAR — FIRSATLAR'IN YERİNDE (kullanıcı kararı, 18 Eylül 2026)

                  Şirkette Fırsatlar salt okunur bir burs listesiydi;
                  tıklayanın yapacağı iş yoktu. Başvuranlar ise İlanlar
                  sekmesinin içinde ikinci bir görünümdü: bulmak için
                  önce İlanlar'a, sonra bölümlü kontrole basmak
                  gerekiyordu. Şirketin asıl işi olan ekran artık bir
                  dokunuş uzakta. İkon `Users` (aday listesi); ikon tek
                  başına bilgi taşımıyor, etiket yanında.
                */}
                <a
                  id="nav-tab-sirket-basvuranlar"
                  href="/sirket/basvuranlar"
                  aria-current={sirketBasvuranlarindaMi ? 'page' : undefined}
                  onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/basvuranlar')) : undefined}
                  className={masaustuSekme(sirketBasvuranlarindaMi)}
                >
                  <Users className={masaustuSekmeIkonu(sirketBasvuranlarindaMi)} />
                  <span>Başvurular</span>
                </a>
                <a
                  id="nav-tab-sirket-adaylar"
                  href="/sirket/adaylar"
                  aria-current={sirketAdaylardaMi ? 'page' : undefined}
                  onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/adaylar')) : undefined}
                  className={masaustuSekme(sirketAdaylardaMi)}
                >
                  <UserSearch className={masaustuSekmeIkonu(sirketAdaylardaMi)} />
                  <span>Adaylar</span>
                </a>
                {/*
                  TAKİPÇİLER SEKMESİ KALKTI (11 Ekim 2026, kullanıcı kararı):
                  masaüstü menüsünde yalnız İlanlar, Başvurular ve Rehber.
                  /agim sayfası, takipçi sayacı ve altyapı duruyor; telefon
                  menüsüne dokunulmadı.
                */}
                <a
                  id="nav-tab-sirket-rehber"
                  href="/rehber"
                  aria-current={rehberdeMi && !isverendeMi ? 'page' : undefined}
                  onClick={baglantiTiklamasi(() => onOpenGuides?.())}
                  className={masaustuSekme(rehberdeMi && !isverendeMi)}
                >
                  <BookOpen className={masaustuSekmeIkonu(rehberdeMi && !isverendeMi)} />
                  <span>Rehber</span>
                </a>
              </nav>
            )}
          </div>

          {/*
            Orta: arama kutusu.

            `flex-1` ile logo/sekmeler ile profil arasındaki tüm boşluğu
            alıyor; ekran genişledikçe kutu da genişliyor, boşluk kalmıyor.
            Yalnızca lg ve üstü: mobilde burada yer yok, orada kutu ilan
            listesinin başında duruyor.
          */}
          {/*
            Şirket kabuğunda kutu YALNIZ rehberde: orada terim rehberleri
            süzüyor ve sayfanın kendi kutusu yok. Öteki sayfalarda kutu ilan
            listesine götürürdü — şirketin İlanlar sekmesi kendi ilanları,
            oraya "ara" demek yanlış yere götürmek olurdu.
          */}
          {!burslardaMi &&
            (userRole === 'student' || rehberSayfasindaMi) &&
            activeTab !== 'company-portal' &&
            (sosyaldeMi ? kisiAramasiCizilsin : Boolean(onSearchChange)) && (
            <div className="hidden lg:block flex-1 min-w-0 max-w-xl mx-2 xl:mx-4">
              <div
                ref={kisiAramaKabi}
                className="relative"
                /*
                  Escape listeyi kapatıyor, odak kutuda kalıyor: kullanıcı
                  yazdığını düzeltip devam edebilsin. Odak Tab ile kabın
                  dışındaki bir öğeye geçince de kapanıyor; sonuç satırları
                  kabın içinde olduğundan onlara Tab'lamak kapatmıyor.
                  `relatedTarget` boşken KAPATILMIYOR: Safari bağlantıya
                  basınca ona odak vermiyor ve blur boş hedefle geliyor —
                  burada kapatsaydık satır, tıklama daha işlenmeden
                  ağaçtan kalkardı. O durumu dışarı tıklama dinleyicisi
                  (`mousedown`) karşılıyor.
                */
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && kisiListesiAcik) setKisiListesiAcik(false);
                }}
                onBlur={(e) => {
                  const yeniOdak = e.relatedTarget as Node | null;
                  if (!yeniOdak || kisiAramaKabi.current?.contains(yeniOdak)) return;
                  setKisiListesiAcik(false);
                }}
              >
                <form role="search" className="relative" onSubmit={ustAramaGonder}>
                  {/* lg-xl arası kutu ~180 px: büyüteç orada çizilmiyor, yer tutucuya yer kalsın ("Ara" zaten söylüyor). */}
                  <Search className="hidden xl:block w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  {/*
                    ARAMA BULUNULAN SAYFAYA GÖRE DAVRANIYOR

                    Kutu her sayfada ilan listesine götürüyordu: Rehber
                    sayfasında bir şey aramak, kullanıcıyı rehberden atıp ilan
                    listesine düşürüyordu. Rehberin kendi arama kutusu vardı ve
                    aynı ekranda iki arama kutusu "hangisi neyi arıyor"
                    sorusunu doğuruyordu — o kutu kaldırıldı, işi bu üstlendi.

                    Rehberdeyken sekme değiştirilmiyor ve metin de öyle diyor:
                    yazılan şeyin nerede aranacağı yazının kendisinden belli
                    olmalı. Sosyal sayfalarda aynı kutu kişi arıyor; bkz.
                    `sosyaldeMi`.
                  */}
                  <input
                    type="search"
                    value={sosyaldeMi ? kisiSorgusu : (searchQuery ?? '')}
                    onChange={(e) => {
                      if (sosyaldeMi) {
                        setKisiSorgusu(e.target.value);
                        setKisiListesiAcik(true);
                        return;
                      }
                      onSearchChange?.(e.target.value);
                    }}
                    onFocus={() => {
                      if (sosyaldeMi) {
                        if (kisiSorgusu) setKisiListesiAcik(true);
                        return;
                      }
                      if (rehberSayfasindaMi) return;
                      // Arama yapan kişi ilan listesini görmek istiyor.
                      if (activeTab !== 'internships') setActiveTab('internships');
                    }}
                    autoComplete={sosyaldeMi ? 'off' : undefined}
                    aria-controls={sosyaldeMi ? 'ust-kisi-arama-sonuclari' : undefined}
                    placeholder={
                      sosyaldeMi
                        ? 'Kullanıcı adıyla ara'
                        : rehberSayfasindaMi
                          ? 'Rehberlerde ara'
                          : 'Pozisyon veya şirket ara'
                    }
                    aria-label={
                      sosyaldeMi
                        ? 'Kişi ara'
                        : rehberSayfasindaMi
                          ? 'Rehberlerde ara'
                          : 'Staj ilanlarında ara'
                    }
                    className="h-[46px] w-full text-ellipsis pl-3 pr-14 xl:pl-10 xl:pr-[76px] rounded-2xl border border-slate-400 bg-white text-sm font-medium text-gray-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                  />
                  {/* Sağ iç boşluk düğmeyi ve tarayıcının temizleme çarpısını ayırıyor. */}
                  <button
                    type="submit"
                    className="absolute right-1 top-1 bottom-1 px-2.5 xl:px-4 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Ara
                  </button>
                </form>
                {/*
                  Sonuçlar kutunun altında açılır listede. Liste yalnız
                  bir şey yazılmışken açık: boş kutuya odaklanınca "en az 3
                  harf yaz" ipucu belirmesin, o ipucu ilk harften sonra
                  anlamlı. Mantık (geciktirme, dört durum, satırlar)
                  `KullaniciAramaSonuclari`nda; mobildeki kutu da aynı
                  parçayı çiziyor. Kutu sonuca gidince temizleniyor:
                  yeni sayfada eski aramanın listesi asılı kalmasın.
                */}
                {sosyaldeMi && onNavigate && kisiListesiAcik && kisiSorgusu !== '' && (
                  <div
                    id="ust-kisi-arama-sonuclari"
                    role="region"
                    aria-label="Kişi arama sonuçları"
                    className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[70vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-2 shadow-lg"
                  >
                    <KullaniciAramaSonuclari
                      sorgu={kisiSorgusu}
                      onNavigate={onNavigate}
                      onSecildi={() => {
                        setKisiSorgusu('');
                        setKisiListesiAcik(false);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/*
            ŞİRKET ARAMASI (11 Ekim 2026, kullanıcı isteği): şirket kabuğunun
            rehber dışındaki sayfalarında üst çubukta da arama kutusu var.
            Şirketin arayacağı şey kendi adayları: kutu Başvurular sayfasındaki
            aday süzgecini (ad, okul, bölüm, şehir, yetenek) yönetiyor;
            başka sayfadayken yazınca Başvurular'a gidiliyor. Rehberde öğrenci
            kalıbındaki kutu rehberi arıyor (yukarıda). Yalnız lg ve üstü;
            telefon menüsüne dokunulmadı.
          */}
          {sirketKabugu && !rehberSayfasindaMi && onSirketAramaDegis && (
            <div className="hidden lg:block flex-1 min-w-0 max-w-xl mx-4">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={sirketAramasi ?? ''}
                  onChange={(e) => {
                    onSirketAramaDegis(e.target.value);
                    if (e.target.value && !sirketBasvuranlarindaMi) onNavigate?.('/sirket/basvuranlar');
                  }}
                  placeholder="Aday ara: ad, okul, bölüm veya yetenek"
                  aria-label="Başvuran adaylarda ara"
                  className="w-full pl-10 pr-3 py-2.5 rounded-2xl border border-gray-200 bg-gray-50/80 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
                />
              </div>
            </div>
          )}

          {/* Sağ taraf: rol değiştirici ve profil */}
          <div className="order-3 flex items-center gap-1.5 sm:gap-2.5 max-lg:flex-1 max-lg:justify-end lg:order-none lg:shrink-0 lg:ml-auto">
            {/*
              Auth Buttons or User Profile / Logout
              onOpenLogin/onOpenRegister verilmediyse kayıt akışı henüz hazır
              değil demektir; çalışmayan düğme göstermek yerine hiç çizmiyoruz.
            */}
            {!isLoggedIn ? (
              onOpenLogin || onOpenRegister ? (
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                {/*
                  İŞVEREN KAPISI

                  Şirket tarafına giden tek bağlantı alt bilginin en altındaydı;
                  "şirketim nasıl profil açar" sorusunun cevabı üst menüde hiç
                  görünmüyordu. Burada duruyor ve gerçek akışın adıyla:
                  sayfa şirket sayfasını sahiplenmeyi anlatıyor.
                */}
                {/*
                  İŞVEREN SAYFASINDA İŞVEREN DÜĞMELERİ

                  Her sayfada aynı üçlü duruyordu: soluk bir "İşveren
                  misiniz?" ve yanında öğrenci akışına ait güçlü "Giriş
                  Yap"/"Kayıt Ol". İşveren tarafındaki bir sayfada en
                  belirgin düğme öğrenci kaydıysa, işveren o düğmeye basıp
                  "Öğrenci Hesabı Oluşturun" penceresiyle karşılaşıyor.

                  İşveren sayfalarında ikili değişiyor: "Giriş yap" ve ana
                  düğme olarak "Ücretsiz İlan Ver". Öğrenci kaydı oradan
                  kalkıyor — kaldırılan bir kapı değil, yanlış kapıya
                  konmuş bir tabela. (23 Eylül 2026: giriş etiketi de
                  "İşveren Girişi" değil, çünkü ayrı bir işveren hesabı
                  yok; pencere herkeste aynı.)

                  Belirsiz "İşveren misiniz?" ifadesi de gitti: öğrenci
                  tarafında düğme artık ne yapacağını söylüyor.
                */}
                {isverendeMi ? (
                  <>
                    <button
                      id="header-employer-login-btn"
                      onClick={() => onOpenEmployerLogin?.('login')}
                      /* Telefonda gizli: logo ile yan yana sığmıyordu (şirket profilinde ölçüldü, 390 px). */
                      className="hidden sm:inline-flex px-2.5 sm:px-4 py-1.5 rounded-full text-xs font-bold text-gray-700 hover:text-blue-600 hover:bg-gray-100 transition-all cursor-pointer whitespace-nowrap"
                    >
                      {/*
                        TEK KAPI (23 Eylül 2026): "İşveren Girişi" yazıyordu
                        ama açtığı pencere herkesle aynı; ayrı bir işveren
                        hesabı yok. Ayrı tabela, olmayan bir kapıyı işaret
                        ediyordu.
                      */}
                      Giriş yap
                    </button>
                    <button
                      id="header-employer-post-btn"
                      onClick={() => onOpenEmployer?.()}
                      className="px-3 sm:px-4.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {/* Telefonda kısa: ortadaki logoya değmesin. */}
                      <span className="sm:hidden">İlan ver</span>
                      <span className="hidden sm:inline">Ücretsiz ilan ver</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      id="header-employer-btn"
                      onClick={() => onOpenEmployer?.()}
                      className="hidden sm:inline-flex px-2.5 py-1.5 rounded-full text-xs font-bold text-gray-600 hover:text-blue-700 hover:bg-gray-100 transition-all cursor-pointer whitespace-nowrap"
                    >
                      İşverenler için
                    </button>
                    <button
                      id="header-login-btn"
                      onClick={onOpenLogin}
                      aria-label="Giriş Yap"
                      /*
                        TELEFONDA SİMGE: yazılı düğme (69 px) ile arama simgesi
                        sağda ortadaki markaya çarpıyordu. `sm:` üstünde yazı.
                      */
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-gray-800 hover:bg-gray-100 transition-all cursor-pointer whitespace-nowrap sm:h-auto sm:w-auto sm:rounded-full sm:px-4 sm:py-1.5 sm:text-xs sm:font-bold sm:text-gray-700 sm:hover:text-blue-600"
                    >
                      <UserRound aria-hidden className="h-6 w-6 sm:hidden" />
                      <span className="hidden sm:inline">Giriş Yap</span>
                    </button>
                    <button
                      id="header-register-btn"
                      onClick={onOpenRegister}
                      /*
                        "Kayıt Ol" TELEFONDA GİZLİ.

                        Arama ve süzgeç simgeleri üst çubuğa gelince satır
                        360 pikselde 42 piksel taşıyordu (ölçüldü).
                        Kaydolma yolu kapanmıyor: "Giriş Yap"ın açtığı
                        pencerede "Kayıt Ol" sekmesi zaten var, yani eylem
                        bir dokunuş uzakta ve aynı pencerede.
                      */
                      className="hidden sm:inline-flex px-3 sm:px-4.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Kayıt Ol
                    </button>
                  </>
                )}
              </div>
              ) : null
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                {/*
                  İŞVEREN PANELİNE DÖNÜŞ

                  Şirket üyesi öğrenci görünümüne geçtiğinde geri dönecek
                  görünür bir yol yoktu: geçiş yalnızca profil menüsünün
                  içindeydi ve kullanıcı çıkış yapmak ya da tarayıcı geri
                  tuşuna basmak zorunda kalıyordu.

                  İkincil eylem: mavi öğrenci CTA'sıyla yarışmıyor, yeşilden
                  yalnızca metin ve kenar rengi kadar ipucu alıyor.

                  DAR EKRANDA DA ÇİZİLİYOR

                  Önce `hidden sm:inline-flex` idi ve mobildeki karşılığı
                  hesap menüsündeki "İşveren paneline geç" satırıydı. Ama o
                  menü yalnızca ÖĞRENCİ PROFİLİ OLAN kullanıcıda çiziliyor
                  (`activeStudent`); şirket hesabının çoğunda öğrenci
                  profili yok ve orada header yalnızca çıkış düğmesini
                  gösteriyor. Sonuç: telefonda şirket paneline dönmenin
                  hiçbir yolu kalmıyordu — bildirilen hata tam olarak buydu.

                  Artık her genişlikte var; dar ekranda yalnızca ikon,
                  dokunma hedefi 44px.
                */}
                {sirketUyesiMi && onDunyaDegistir && (
                  <button
                    type="button"
                    onClick={onDunyaDegistir}
                    data-testid="header-isveren-paneli"
                    title="İşveren paneline dön"
                    aria-label="İşveren paneline dön"
                    className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-bold transition-colors cursor-pointer"
                    style={{ borderColor: SIRKET_KENAR_GUCLU, color: SIRKET_VURGU_KOYU }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = SIRKET_ROZET)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
                    <Building2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">İşveren paneli</span>
                  </button>
                )}

                {/*
                  ZARF GİTTİ, ZİL GELDİ

                  Buradaki ikon bir zarftı ve başlığı "Mesajlar ve
                  Bildirimler" diyordu. Ölçüldü: mesajlaşma diye bir şey
                  YOK ve düğmenin yaptığı tek şey sekme değiştirmekti —
                  öğrenciyi Başvurularım'a, şirketi aday havuzuna
                  götürüyordu. Yani ikon var olmayan bir kutuyu vaat
                  ediyordu.

                  Zil, gerçekten var olan şeyi anlatıyor: okunmamış
                  bildirimler. Rozet yalnız sayı SUNUCUDAN geldiğinde
                  çiziliyor.

                  MESAJ İKONU (24 Eylül 2026): mesajlaşma artık VAR
                  (20261107010000) ve kendi adresinde (`/mesajlar`). Zarf
                  geri gelmedi: bildirimlerle mesajlar AYRI iki ikon,
                  ikisi de kendi rozetiyle. Yalnız oturum açık öğrencide —
                  mesajlaşma şimdilik öğrenciler arasında. Rozet sayısını
                  bileşen kendisi okuyor (`MesajKutusuDugmesi`).
                */}
                {/* Geniş ekranda burada; telefonda sol kümede (bkz. `mesajDugmesiCizilsin`). */}
                {genisEkran && mesajDugmesiCizilsin && onNavigate && (
                  <MesajKutusuDugmesi onNavigate={onNavigate} yazili={userRole === 'student'} />
                )}
                {onBildirimAc && (
                  <BildirimDugmesi
                    okunmamis={okunmamisBildirim ?? null}
                    renk="#2563EB"
                    onAc={onBildirimAc}
                    yazili={genisEkran && userRole === 'student'}
                  />
                )}
                {/*
                  ☰ KALDIRILDI (mobil sadeleştirme, 25 Eylül 2026): ayarlar ve
                  hareketler menüsü artık profilin kendisinde, açıkça
                  "Ayarlar" yazan düğmeyle açılıyor (ProfilBasligi). Üst
                  çubuğun sağında her sayfada yalnız zil ve arama kalıyor.
                */}

                {/*
                  GÜVENLİK AĞI: profil herhangi bir sebeple yüklenemezse
                  (ağ hatası, eksik satır, rol değişikliği) kullanıcı giriş
                  yapmış halde kilitli kalmasın diye tek başına bir çıkış
                  düğmesi çiziliyor. Bu bir kez gerçekten yaşandı: hesap
                  yönetici yapılınca öğrenci profili yüklenmedi ve menüyle
                  birlikte çıkış düğmesi de kayboldu.
                */}
                {userRole === 'student' && !activeStudent && onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer shrink-0 max-sm:min-h-11 max-sm:min-w-11 max-sm:justify-center"
                    title="Çıkış yap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Çıkış</span>
                  </button>
                )}

                {/*
                  HESAP DÜĞMESİ MENÜ AÇMIYOR, DOĞRUDAN /cv'YE GİDİYOR

                  Burada bir açılır menü vardı: "Profilim ve CV",
                  "Başvurularım (n)", "Rozetler ve testler", "Yönetim
                  paneli", "Çıkış Yap". Beş satırın beşinin de karşılığı
                  zaten birleşik profil ekranında (/cv) duruyor: sayfanın
                  kendisi, sol karttaki başvuru sayacı, "Yetkinlik
                  testleri" kartı ve sayfanın altındaki iki düğme
                  (StudentProfileView, yönetim paneli yalnız yöneticide).
                  Menü, her satırı için bir sayfa ileride bir kez daha
                  gösterilen bir ara duraktı.

                  YALNIZCA MASAÜSTÜNDE: alt gezinme çubuğu `lg:hidden`,
                  yani geniş ekranda hiç çizilmiyor. Bu bağlantı oradaki tek
                  profil kapısı; çıkış ve yönetim paneli de o sayfada.
                  Dar ekranda alt çubuktaki "Profil" aynı adrese gidiyor.

                  GERÇEK BAĞLANTI: üst sekmelerle aynı gerekçe — orta tuş,
                  "yeni sekmede aç" ve ekran okuyucunun "bağlantı" demesi
                  bir <button> ile çalışmıyor. Ok simgesi de gitti: aşağı
                  bakan ok "altında bir menü var" der, artık yok.

                  YALNIZ İLK AD (28 Aralık 2026, onaylanan tasarım): hesap
                  türü satırı öğrencide kalktı. İşveren niyetli hesapta
                  duruyor: onay beklediğini başka yerden göremez. 1280 px
                  altında yalnız son parçası, arama kutusuna yer kalsın.
                */}
                {userRole === 'student' && activeStudent && (
                  <a
                    href="/cv"
                    id="user-profile-menu-btn"
                    data-testid="header-hesap-baglantisi"
                    aria-label={`Profilim ve CV — ${adYazimi(activeStudent.fullName)}, ${hesapEtiketi}`}
                    aria-current={cvEkranindaMi ? 'page' : undefined}
                    title={`Profilim ve CV · ${hesapEtiketi}`}
                    onClick={baglantiTiklamasi(() => {
                      if (onOpenProfilVeCv) {
                        onOpenProfilVeCv();
                        return;
                      }
                      /* Prop verilmezse eski sekme davranışı yedekte. */
                      setActiveTab('profile');
                      setActiveSubTab('all');
                    })}
                    className={`hidden min-h-11 shrink-0 select-none items-center gap-2 rounded-2xl border px-2 py-1.5 text-left text-gray-800 transition-all duration-200 sm:gap-2.5 sm:px-3 lg:flex ${ODAK_HALKASI} ${
                      cvEkranindaMi
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {/*
                      AVATARDAKİ YEŞİL SAYI KALDIRILDI

                      Orada basvuru sayisi duruyordu ve bildirim rozeti gibi
                      goruunuyordu. Arayuzde avatarin kosesindeki sayi belirli
                      bir sey soyler: "senin gormedigin yeni bir sey var".
                      Başvuru sayısı ogrencinin kendi bildigi, okunacak bir
                      sey olmayan bir sayiydi; her acilista bosuna dikkat
                      cekiyordu.

                      Sayi kaybolmadi: profil ekraninin ust istatistiginde
                      duruyor.
                    */}
                    <ProfilFotografi
                      ad={activeStudent.fullName}
                      yol={sosyalAvatarYolu}
                      yedekAdres={activeStudent.avatarUrl || null}
                      className="h-8 w-8 shrink-0 rounded-full text-xs ring-1 ring-gray-200 sm:h-9 sm:w-9"
                    />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="max-w-[7rem] truncate text-sm font-bold text-gray-900">
                        {adYazimi(activeStudent.fullName).split(' ')[0]}
                      </span>
                      {hesapEtiketi !== 'Öğrenci hesabı' && (
                        <>
                          <span className="hidden max-w-[13rem] truncate text-[13px] text-gray-600 xl:block">{hesapEtiketi}</span>
                          <span className="max-w-[7rem] truncate text-[13px] text-gray-600 xl:hidden">{hesapEtiketi.split(' · ').pop()}</span>
                        </>
                      )}
                    </span>
                  </a>
                )}

                {/*
                  ŞİRKET HESABI BAĞLANTISI — öğrencideki avatar bağlantısının
                  karşılığı. Eski açılır menü (Başvuranlar, Kanban, "Şirket
                  Portalından Çıkış") kalktı; satırlarının hiçbiri bir ekrana
                  bağlanmıyordu. Çıkış Profil sekmesinin sonunda.

                  Ad yoksa (bağlam henüz çözülmedi ya da şirket kaydı yok)
                  "İşveren hesabı" tek başına; ad uydurulmuyor.
                */}
                {sirketKabugu && (
                  <a
                    href="/sirket/profil"
                    data-testid="header-sirket-hesabi"
                    aria-label={`Şirket profili${sirketAdi ? ` — ${sirketAdi}` : ''}, işveren hesabı`}
                    aria-current={sirketProfilindeMi ? 'page' : undefined}
                    onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/profil')) : undefined}
                    className={`hidden min-h-11 shrink-0 select-none items-center gap-2 rounded-2xl border px-2 py-1.5 text-left text-gray-800 transition-all duration-200 sm:gap-2.5 sm:px-3 lg:flex ${ODAK_HALKASI} ${
                      sirketProfilindeMi
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {sirketLogosu && !sirketLogosuBozuk ? (
                      <span
                        aria-hidden
                        className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white sm:h-9 sm:w-9"
                      >
                        <img
                          src={sirketLogosu}
                          alt=""
                          onError={() => setSirketLogosuBozuk(true)}
                          className="h-full w-full object-contain p-0.5"
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9"
                        style={{ background: SIRKET_ROZET, color: SIRKET_VURGU_KOYU }}
                      >
                        <Building2 className="h-4 w-4" />
                      </span>
                    )}
                    <span className="hidden min-w-0 max-w-[11rem] flex-col leading-tight md:flex">
                      {sirketAdi && (
                        <span className="truncate text-sm font-bold text-gray-900">{sirketAdi}</span>
                      )}
                      <span className="truncate text-[11px] text-gray-600">İşveren hesabı</span>
                    </span>
                  </a>
                )}
              </div>
            )}
            {/*
              ARAMA TELEFONDA EN SAĞDA (kullanıcı isteği, 17 Eylül 2026) —
              zilin, ☰'ın ya da giriş simgesinin sağında, her sekmede aynı yer.
            */}
            {!anaSayfaKendiAramasiVar && aramaDugmesi}
          </div>
        </div>

        {/*
          ARAMA ALANI — simgeye basılınca çubuğun ALTINDA açılıyor.

          Kutuyu doğrudan çubuğa koymak logoyu ve simgeleri sıkıştırırdı;
          bu satır tam genişlik veriyor ve kapalıyken hiç yer kaplamıyor.
        */}
        {aramaAcik && profilKisiAramasi && onNavigate && (
          <div className="py-2 lg:hidden">
            <label className="relative block">
              <span className="sr-only">Kişi ara</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                autoFocus
                autoComplete="off"
                value={kisiSorgusu}
                onChange={(olay) => setKisiSorgusu(olay.target.value)}
                placeholder="Kullanıcı adıyla ara"
                className="w-full rounded-2xl border border-gray-200 bg-white py-3 pl-10 pr-3 text-sm font-medium text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <div className="mt-2">
              <KullaniciAramaSonuclari
                sorgu={kisiSorgusu}
                onNavigate={onNavigate}
                onSecildi={() => {
                  setKisiSorgusu('');
                  setAramaAcik(false);
                }}
                gomuluBaslik="Kişiler"
              />
            </div>
          </div>
        )}
        {aramaAcik && sayfaAramasi && (
          <div className={`py-2 lg:hidden ${telefondaSayfaKutusuVar ? 'max-sm:hidden' : ''}`}>
            <label className="relative block">
              <span className="sr-only">{sayfaAramasi.yerTutucu}</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                autoFocus
                value={aramaMetni}
                onChange={(olay) => {
                  setAramaMetni(olay.target.value);
                  sayfaAramasi.onDegisti(olay.target.value);
                }}
                placeholder={sayfaAramasi.yerTutucu}
                className="w-full rounded-2xl border border-gray-200 bg-white py-3 pl-10 pr-3 text-sm font-medium text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>
        )}
        {/* Dynamic Contextual Sub-Menu Bar (for Student views) */}
        {subMenuItems.length > 0 && (
          <div className="relative border-t border-gray-100 flex items-center py-2 group/subnav">
            <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wider shrink-0 mr-2 hidden sm:inline">
              {/* Şu an hiçbir sekme alt menü üretmiyor; şerit de çizilmiyor. */}
            </span>

            {/* Left Scroll Arrow */}
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollByAmount(-220)}
                className="absolute left-0 z-10 p-1.5 rounded-full bg-white/95 shadow-md border border-gray-200 text-gray-700 hover:text-blue-600 hover:bg-gray-50 transition-all cursor-pointer"
                title="Sola Kaydır"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            {/* Horizontal Scrollable container with overflow-x: auto and touch-action: pan-x */}
            <div
              ref={subMenuScrollRef}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              onScroll={checkScrollState}
              /*
                min-w-0 şart: flex öğelerinin varsayılan min-width'i `auto`,
                yani içerikten daha dar olmayı reddediyorlar. Bu yüzden
                overflow-x-auto olmasına rağmen kutu içerik kadar genişliyor,
                taşma dışarı vuruyor ve mobil tarayıcı tüm sayfayı
                küçültüyordu. (375px ekranda belge 500px oluyordu.)
              */
              className={`flex items-center gap-2 overflow-x-auto py-1 no-scrollbar select-none cursor-grab active:cursor-grabbing w-full min-w-0 ${
                isDragging ? 'cursor-grabbing' : ''
              }`}
              style={{
                touchAction: 'pan-x',
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: 'smooth',
              }}
            >
              {subMenuItems.map((item) => {
                const isActive = activeSubTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`submenu-tab-${item.id}`}
                    onClick={() => setActiveSubTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs font-bold'
                        :'bg-gray-100 text-gray-600 hover:text-gray-900 hover:bg-gray-200/80'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Scroll Arrow */}
            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollByAmount(220)}
                className="absolute right-0 z-10 p-1.5 rounded-full bg-white/95 shadow-md border border-gray-200 text-gray-700 hover:text-blue-600 hover:bg-gray-50 transition-all cursor-pointer"
                title="Sağa Kaydır"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>

    {/*
      ALT MENÜDE SEÇİLİ ÖĞE

      Adres sekmeden önce geliyor: /rehber, /bolum/... ve /araclar birer
      sayfa, sekme değil. Bunlara girildiğinde activeTab hâlâ 'internships'
      kalıyordu ve alt menüde "İlanlar" mavi duruyordu — kullanıcı
      rehberdeyken ilanlarda görünüyordu.

      Profil ve ilanlar hâlâ sekmeyle belirleniyor; onlar gerçekten sekme.
    */}
    {/*
      ALT MENÜ: YÜZEN KAPSÜL

      Ekranın dibine yapışık şerit yerine kenarlardan boşluklu, tam yuvarlak
      köşeli bir çubuk. Seçili öğe açık mavi bir hapın içinde duruyor.

      YAZI YALNIZ SEÇİLİ ÖĞEDE
      Her öğede yazı dururken beş sekme 375 piksellik ekranda sıkışıyordu.
      Seçili olanın yazısı görünüyor, diğerleri yalnız ikon — hangi sayfada
      olduğun zaten seçili olanda yazılı.
    */}
    {/* Mobile Bottom Navigation Bar (Rendered outside header to avoid backdrop-filter containing block issues) */}
    {userRole === 'student' ? (
      <nav
        aria-label="Mobil Alt Navigasyon"
        data-alt-menu
        className={altMenuClass}
        style={altMenuStil}
      >
        {/*
          ERİŞİLEBİLİR AD HER ZAMAN VAR

          Alt bardaki yazı yalnızca seçili öğede görünüyor; yerden kazanmak
          için böyle. Ama ekran okuyucu ve sesle kontrol için ad yazının
          görünürlüğüne bağlı olamaz — etiketsiz bir ikon "düğme" diye
          okunuyor ve nereye gittiği bilinmiyor. `aria-label` görünürden
          bağımsız olarak adı taşıyor.
        */}
        {/* 1. İlanlar */}
        {/*
          ALT MENÜ = MASAÜSTÜ ÜST MENÜSÜ (21 Aralık 2026, kullanıcı kararı):
          Ana Sayfa · İlanlar · Topluluk · Rehber · Profil. Fırsatlar masaüstü
          üst menüsünden 18 Aralık'ta kalkmıştı; alt menüden de kalktı
          (/firsatlar adresi ve ana sayfadaki girişleri duruyor).
        */}
        <a
          href="/"
          aria-label="Ana sayfa"
          aria-current={anaSayfadaMi ? 'page' : undefined}
          onClick={baglantiTiklamasi(() => {
            if (onOpenAnaSayfa) {
              onOpenAnaSayfa();
              return;
            }
            setActiveTab('internships');
            setActiveSubTab('all');
          })}
          className={altMenuOgesi(anaSayfadaMi)}
        >
          <span className={altMenuIkonu(anaSayfadaMi)}>
            <House className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(anaSayfadaMi)}>Ana Sayfa</span>
        </a>

        <a
          href="/staj-ilanlari"
          aria-label="Staj ilanları"
          aria-current={masaustuIlanlardaMi ? 'page' : undefined}
          onClick={baglantiTiklamasi(() => {
            if (onOpenStajIlanlari) {
              onOpenStajIlanlari();
              return;
            }
            setActiveTab('internships');
            setActiveSubTab('all');
          })}
          className={altMenuOgesi(masaustuIlanlardaMi)}
        >
          <span className={altMenuIkonu(masaustuIlanlardaMi)}>
            <Briefcase className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(masaustuIlanlardaMi)}>İlanlar</span>
        </a>

        <a
          href="/baglantilar"
          aria-label="Topluluk"
          aria-current={agimdaMi ? 'page' : undefined}
          onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/agim')) : undefined}
          className={altMenuOgesi(agimdaMi)}
        >
          <span className={altMenuIkonu(agimdaMi)}>
            <Users className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(agimdaMi)}>Topluluk</span>
        </a>

        {/*
          4. Rehber — giriş şartı yok, herkese açık.

          `!isverendeMi`: işveren rehberi masaüstünde "Rehber" başlığının
          altında sayılıyor, ama alt barda İşveren'in kendi öğesi var. İkisi
          birden yanarsa hangisinde olunduğu belirsiz kalıyor.
        */}
        <a
          href="/rehber"
          aria-label="Öğrenci rehberi"
          aria-current={rehberdeMi && !isverendeMi ? 'page' : undefined}
          onClick={baglantiTiklamasi(() => onOpenGuides?.())}
          className={altMenuOgesi(rehberdeMi && !isverendeMi)}
        >
          <span className={altMenuIkonu(rehberdeMi && !isverendeMi)}>
            <BookOpen className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(rehberdeMi && !isverendeMi)}>Rehber</span>
        </a>

        {/*
          İŞVEREN KAPISI (yalnızca giriş yapılmamışken)

          Telefonda şirket tarafına giden tek bağlantı alt bilginin dibindeydi.
          Üst çubuktaki "İşveren misiniz?" düğmesi dar ekranda gizli olduğu
          için mobil ziyaretçi hiç göremiyordu. Giriş yapılınca yerini Profil
          alıyor: alt barda dörtten fazla öğe sıkışık duruyor.
        */}
        {!isLoggedIn && (
          <button
            id="mobil-isveren-btn"
            aria-label="İşveren tarafı"
            onClick={() => onOpenEmployer?.()}
            className={altMenuOgesi(isverendeMi)}
          >
            <span className={altMenuIkonu(isverendeMi)}>
              <Building2 className="h-5 w-5" />
            </span>
            <span className={altMenuYazisi(isverendeMi)}>İşveren</span>
          </button>
        )}

        {isLoggedIn && (
          <>
        {/*
          PROFİL DOĞRUDAN AÇILIYOR

          Bu düğme `openMobileAccountSheet()` çağırıyordu, yani sağ üstteki
          avatarla BİREBİR aynı şeyi yapıyordu: alttan bir menü açılıyor,
          menüdeki "Profilim ve CV" ise zaten bu sayfaya götürüyordu. İki
          ayrı düğme, aynı hedefe, arada gereksiz bir durak.

          Menüdeki diğer satırlar da profilin kendi bölümleriydi
          ("Başvurularım", "Rozetler ve testler" sayfanın içinde duruyor).
          Geriye yalnızca çıkış ve yönetim paneli kalıyordu; ikisi de
          profil sayfasının en altına indi.
        */}
        <button
          aria-label="Profilim"
          aria-current={profildeMi ? 'page' : undefined}
          onClick={() => {
            /*
              Üst çubuktaki hesap bağlantısıyla AYNI yolu kullanıyor. Alt
              menü `setActiveTab('profile')` yaptığında ekran `/`
              adresinde çiziliyordu; birleşik profil ekranının kendi adresi
              (/cv) olduğu için aynı ekranın iki adresi vardı. İkinci bir
              yol açmamak için aynı prop burada da geçiyor.

              Prop verilmezse eski sekme davranışı yedekte: tek bir prop
              unutulduğunda alt menüdeki Profil ölmesin.
            */
            if (onOpenProfilVeCv) {
              onOpenProfilVeCv();
              return;
            }
            setActiveTab('profile');
            setActiveSubTab('all');
          }}
          className={altMenuOgesi(profildeMi)}
        >
          {/*
            YEŞİL SAYI BURADAN DA KALKTI

            Üst çubuktaki avatarın köşesindeki sayıyla aynı sayıydı ve aynı
            şeyi yanlış söylüyordu: rozet "senin görmediğin yeni bir şey
            var" demek, oysa bu öğrencinin kendi bildiği başvuru sayısı.
            İkisinden birini bırakmak, aynı yanlışı yarım düzeltmek olurdu.

            Sayı kaybolmadı: profil ekranının üst istatistiğinde duruyor.
          */}
          <span className={altMenuIkonu(profildeMi)}>
            <UserCheck className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(profildeMi)}>Profil</span>
        </button>
          </>
        )}

      </nav>
    ) : (
      /*
        ŞİRKET ALT MENÜSÜ — DÖRT SEKME

        Sıra ve adlar: İlanlar · Başvurular · Rehber · Şirketim.
        "Başvuranlar" "Başvurular" oldu (ekranın başlığıyla aynı),
        "Profil" "Şirketim". Adresler DEĞİŞMEDİ
        (/sirket/basvuranlar, /sirket/profil): paylaşılmış bağlantılar ve
        bildirimler bu adreslere gidiyor.

        TAKİPÇİLER ÇIKTI (28 Eylül 2026, kullanıcı kararı): beş sekmeydi.
        Liste kaybolmadı — kapısı Şirketim'deki "N takipçi" sayacı ve
        geniş ekranda üst çubuktaki sekme; `/agim` adresi duruyor.
      */
      <nav
        aria-label="Mobil Alt Şirket Navigasyon"
        className={altMenuClass}
        style={altMenuStil}
      >
        <a
          href="/sirket/ilanlar"
          aria-label="İlanların"
          aria-current={sirketIlanlarindaMi ? 'page' : undefined}
          onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/ilanlar')) : undefined}
          className={altMenuOgesi(sirketIlanlarindaMi)}
        >
          <span className={altMenuIkonu(sirketIlanlarindaMi)}>
            <Briefcase className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(sirketIlanlarindaMi)}>İlanlar</span>
        </a>

        {/*
          En uzun etiket "Başvurular" (10 harf; önceki "Başvuranlar" 11
          idi). BEŞ sekmeyle ölçülmüştü (Chromium, 26 Eylül 2026): 320 ve
          360 px'te hiçbiri kesilmiyordu. Sekme sayısı dörde inince her
          hücre genişledi, yani ölçüm daha da rahat tarafta kaldı.
        */}
        <a
          href="/sirket/basvuranlar"
          aria-label="Başvurular"
          aria-current={sirketBasvuranlarindaMi ? 'page' : undefined}
          onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/basvuranlar')) : undefined}
          className={altMenuOgesi(sirketBasvuranlarindaMi)}
        >
          <span className={altMenuIkonu(sirketBasvuranlarindaMi)}>
            <Users className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(sirketBasvuranlarindaMi)}>Başvurular</span>
        </a>

        {/* Adaylar (10 Kasım 2026): beşinci sekme; beş sekme 320/360 px'te ölçülmüştü. */}
        <a
          href="/sirket/adaylar"
          aria-label="Adaylar"
          aria-current={sirketAdaylardaMi ? 'page' : undefined}
          onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/adaylar')) : undefined}
          className={altMenuOgesi(sirketAdaylardaMi)}
        >
          <span className={altMenuIkonu(sirketAdaylardaMi)}>
            <UserSearch className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(sirketAdaylardaMi)}>Adaylar</span>
        </a>

        {/*
          TAKİPÇİLER ALT MENÜDEN KALKTI (28 Eylül 2026, kullanıcı kararı)

          Şirket çubuğu dört sekme: İlanlar · Başvurular · Rehber ·
          Şirketim. Takipçi listesi kaybolmadı — kapısı artık Şirketim
          sayfasındaki "N takipçi" sayacı, yani sayının kendisi. Adres
          (`/agim`) DEĞİŞMEDİ: paylaşılmış bağlantılar ve üst çubuktaki
          geniş ekran sekmesi çalışmayı sürdürüyor.

          Gerekçe: şirket hesabında takipçi listesi günlük bir iş değil,
          arada bakılan bir sayı; çubuktaki yeri her gün kullanılan üç
          ekranla eşit ağırlıktaydı.
        */}

        <a
          href="/rehber"
          aria-label="İşveren rehberi"
          aria-current={rehberdeMi && !isverendeMi ? 'page' : undefined}
          onClick={baglantiTiklamasi(() => onOpenGuides?.())}
          className={altMenuOgesi(rehberdeMi && !isverendeMi)}
        >
          <span className={altMenuIkonu(rehberdeMi && !isverendeMi)}>
            <BookOpen className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(rehberdeMi && !isverendeMi)}>Rehber</span>
        </a>

        <a
          href="/sirket/profil"
          aria-label="Şirketim"
          aria-current={sirketProfilindeMi ? 'page' : undefined}
          onClick={onNavigate ? baglantiTiklamasi(() => onNavigate('/sirket/profil')) : undefined}
          className={altMenuOgesi(sirketProfilindeMi)}
        >
          <span className={altMenuIkonu(sirketProfilindeMi)}>
            <Building2 className="h-5 w-5" />
          </span>
          <span className={altMenuYazisi(sirketProfilindeMi)}>Şirketim</span>
        </a>
      </nav>
    )}
  </>
  );
};
