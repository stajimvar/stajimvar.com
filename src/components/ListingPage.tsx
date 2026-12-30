import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import { ilanKonumEtiketi, konumEtiketi } from '../lib/sehir';
import { kararSeridi } from '../lib/karar-seridi.mjs';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Bookmark, MapPin, Calendar, ChevronRight, ShieldCheck, ExternalLink,
  Building2, Clock, AlertTriangle, GraduationCap, Laptop, Share2, Check, Lock, FileText, Info, CheckCircle2, Wallet,
  type LucideIcon,
} from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../lib/renk-token';
import type { InternshipListing } from '../types';
import { ilanBellegi } from '../lib/ilan-ayrinti';
import { bakilanIlanlar } from '../lib/bakilan-ilanlar-kancasi';
import { ilaniPaylas } from '../lib/ilan-paylas';
import { ilkVeriKullanildi, ilkVeriyiBekle } from '../lib/ilk-veri';
import { ListingLogo } from './ListingLogo';
import { TakvimeEkle } from './TakvimeEkle';
import { basvuruYolu } from '../lib/basvuru-yolu.mjs';
import { DIS_BASVURU_UYELIK_ISTER, SITE_ICI_BASVURU_ACIK, UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import { basvuruEpostasiGetir } from '../lib/basvuru-epostasi';
import { basvuruKapanisNedeni, ETIKET_ILAN_KAPALI, ETIKET_SURE_DOLDU } from '../lib/basvuru-devam.mjs';
import { istanbulGunBaslangici } from '../lib/kontrol-nabzi.mjs';
import { ilanHedefi } from '../lib/ilan-hedefi.mjs';
import { OZET_NOTU, ilanOzeti } from '../lib/ilan-ozeti.mjs';
import { EDITOR_OZETI_NOTU, ILAN_REHBERLERI, editorOzeti, ilanReklamUygun } from '../lib/ilan-editor-ozeti.mjs';
import { GoogleAdBanner } from './GoogleAdBanner';
import { tarihMetni } from '../lib/tarih.mjs';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { ilanSayfaBasligi, ilanMetaAciklamasi, basvurmadanOnce, sonBasvuruDurumu, ilanInceMi } from '../lib/seo/ilan-sayfasi.mjs';
import { ilanYolu } from '../lib/seo/metin.mjs';
import { ilanSehirBaglantisi } from '../lib/seo/sehir-sayfalari.mjs';
import { ilanBolumBaglantilari } from '../lib/ilan-bolum-baglantisi.mjs';
import { sonKontrolMetni } from '../lib/zaman';
/*
  Ücret, staj türü ve sigorta kararları kartla AYNI dosyadan geliyor.
*/
import {
  kaynaktakiDonem,
  sigortaMetni,
  stajTuruSatirlari,
  ucretMetniHesapla,
} from '../lib/staj-turu.mjs';
import { Logo } from './Logo';
import { DisBaglanti } from '../ui/DisBaglanti';
import { disBasvuruBildir } from '../lib/izleme.mjs';
import { listingSlug, slugify } from '../lib/slug';
import { benzerIlanlar } from '../lib/benzer-ilanlar.mjs';
import { ilanBilgileri } from '../lib/ilan-bilgi-cipleri.mjs';
import { sonBasvuruDurumu as sonGunDurumu } from '../lib/ilan-kart-etiketleri.mjs';
import { useKayitliIlanlar } from '../lib/kayitli-ilanlar';
import { sirketGorseli } from '../data/sirket-gorselleri';
import { UlkeRozeti } from './UlkeRozeti';

/**
 * Tek ilan sayfası.
 *
 * Modal yerine gerçek bir adres olmasının üç sebebi var: ilan paylaşılabiliyor,
 * arama motoru indeksleyebiliyor, ve şirkete "ilanınız bizde şöyle görünüyor"
 * diye doğrudan link atılabiliyor.
 */

interface ListingPageProps {
  /**
   * Sitenin kabuğunda mı (üst çubuk ve alt gezinme App'ten). Öyleyse kendi
   * başlığını çizmiyor, genişliği sitenin öteki sayfalarıyla aynı ve
   * telefondaki sabit başvuru çubuğu alt gezinmenin ÜSTÜNDE duruyor.
   */
  gomulu?: boolean;
  idPrefix: string;
  onBack: () => void;
  onNavigate: (path: string) => void;
  /** Platform içi başvuru (internal / email_application). */
  onApply: (listing: InternshipListing) => void;
  /**
   * "BAŞVURDUĞUMU İŞARETLE" — GERÇEK BAŞVURU DEĞİL
   *
   * Harici ilanlarda başvuru şirketin kendi sayfasından alınıyor ve
   * o başvuru bizde YOK. Bu işlem yalnız öğrencinin takip defterine
   * kayıt düşüyor.
   *
   * Ölçüldü: bu düğme eskiden `onApply`i çağırıyordu ve üretimde 4
   * `external` başvuru `applications` tablosuna yazılmıştı —
   * göndermediğimiz başvuruyu göndermiş gibi kaydetmek.
   */
  onTrack: (listing: InternshipListing) => void;
  /**
   * Bu ilana StajımVar üzerinden başvurdu mu (App'in başvuru listesi).
   * Başvurduysa "StajımVar ile Başvur" yerine "Başvurdun" ve Başvurularım
   * bağlantısı çiziliyor (9 Kasım 2026: başvurudan sonra düğme aynı kalıyordu).
   */
  basvurduMu?: (ilanId: string) => boolean;
  onBasvurulariAc?: () => void;
  /** Misafir mi: dış başvuru bağlantısı kayıt penceresini açıyor (ui/DisBaglanti). */
  girisGerekli?: boolean;
  onGirisGerekli?: (niyet: { tur: 'dis' | 'ic'; ilanId: string; yol: string; disAdres?: string; baslik?: string }) => void;
  /**
   * Elde hazır duran ilan — verilirse sunucudan OKUNMUYOR.
   *
   * Yalnız geliştirme fikstürü (`src/dev/IlanDetayDevFixture.tsx`)
   * kullanıyor: sayfanın dört başvuru durumu (iç açık, iç kapanmış,
   * dış, adressiz) aynı anda tek bir canlı ilanda bulunmuyor ve
   * fikstür canlı Supabase'e bağlanmadan GERÇEK bileşeni çizmeli,
   * kopyasını değil. Uygulama (`App.tsx`) bu alanı vermiyor; üretimde
   * davranış eskisi gibi `idPrefix` ile okuma.
   */
  hazirIlan?: InternshipListing;
  /** Kaydetme öğrenci hesabına bağlı; misafirde boş. */
  ogrenciId?: string | null;
  /** Öğrenci olmayan hesapta (şirket) kaydedilecek liste yok: düğme çizilmiyor. */
  kaydedilebilir?: boolean;
  onKayitGirisi?: () => void;
  /** Benzer ilanların seçildiği, uygulamanın zaten elinde olan katalog; yeni sorgu yok. */
  adaylar?: readonly InternshipListing[];
}

const BOS_ADAYLAR: readonly InternshipListing[] = [];
const REHBER_YOLU = '/rehber/staj-cv-nasil-yazilir';

const KART = 'rounded-2xl border border-gray-200 bg-white p-5 sm:p-6';
const BASLIK = 'text-lg sm:text-xl font-extrabold tracking-tight text-gray-950';

/** Bilinen tek bir bilgi. Bilinmeyenin çipi yok; onlar "İlanda yazmayanlar" satırında. */
const Cip: React.FC<{ Ikon: LucideIcon; acil?: boolean; children: React.ReactNode }> = ({ Ikon, acil = false, children }) => (
  <li
    className={`inline-flex max-w-full items-start gap-1.5 rounded-2xl px-3 py-1.5 text-sm font-semibold leading-5 ${
      acil ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-800'
    }`}
  >
    <Ikon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
    <span className="min-w-0 break-words">{children}</span>
  </li>
);

const CIP_IKONU: Record<string, LucideIcon> = {
  calisma: Laptop,
  ucret: Wallet,
  sure: Clock,
  donem: Calendar,
  departman: Building2,
  bolum: GraduationCap,
};

const IKINCIL_DUGME = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`;

/** Başvurduktan sonra: tekrar başvur düğmesi yerine durum ve Başvurularım bağlantısı. */
const BasvurdunDurumu: React.FC<{ onBasvurulariAc?: () => void }> = ({ onBasvurulariAc }) => (
  <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
    <p className="flex items-center gap-2 text-sm font-bold text-emerald-900">
      <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-600" />
      Bu ilana başvurdun
    </p>
    {onBasvurulariAc && (
      <button
        type="button"
        onClick={onBasvurulariAc}
        className={`min-h-11 cursor-pointer rounded-lg bg-white px-3 text-sm font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100 ${ODAK_HALKASI}`}
      >
        Başvurularımda gör
      </button>
    )}
  </div>
);

export const ListingPage: React.FC<ListingPageProps> = ({
  gomulu = false, idPrefix, onBack, onNavigate, onApply: basvuruyuAc, onTrack, hazirIlan,
  girisGerekli: misafir = false, onGirisGerekli, basvurduMu, onBasvurulariAc,
  ogrenciId = null, kaydedilebilir = false, onKayitGirisi, adaylar = BOS_ADAYLAR,
}) => {
  const { kayitlilar, kaydet } = useKayitliIlanlar(ogrenciId, () => onKayitGirisi?.());
  /*
    İLK AÇILIŞTA VERİ ÖN RENDER EKRANDAYKEN BEKLENİYOR (lib/ilk-veri)

    Eskiden önce iskelet ve "Yükleniyor…" çiziliyordu; sayfa kısa kalınca
    alt bilgi yukarı çıkıyor, ilan gelince aşağı itiliyordu (ölçüldü,
    telefon: CLS 0,19). Artık ilk açılışta ön render edilen ilan sayfası
    veri gelene kadar ekranda kalıyor.
  */
  const ilk = hazirIlan ? undefined : ilkVeriyiBekle(`ilan:${idPrefix}`, () => ilanBellegi.ayrinti(idPrefix));
  /*
    UYGULAMA İÇİNDEN GELİNCE BEKLEME YOK (23 Aralık 2026, lib/ilan-bellek)

    Kartın katalog satırı elde: sayfanın üstü ilk çizimde onunla geliyor.
    `tam` false iken StajımVar özeti ve ilan metninin yeri bekliyor; özet
    metnin ÜSTÜNDE durduğu için metni önce çizmek, okunan yazıyı aşağı iterdi.
  */
  const [acilis] = useState(() => (hazirIlan || ilk ? null : ilanBellegi.oku(idPrefix)));
  const [tam, setTam] = useState(Boolean(hazirIlan || ilk || acilis?.tam));
  const [listing, setListing] = useState<InternshipListing | null>(ilk?.deger ?? acilis?.ilan ?? null);
  const [durum, setDurum] = useState<'yukleniyor' | 'hazir' | 'yok' | 'hata'>(
    !ilk ? (acilis ? 'hazir' : 'yukleniyor') : ilk.hata ? 'hata' : ilk.deger ? 'hazir' : 'yok',
  );
  const ilkOnek = useRef<string | null>(ilk ? idPrefix : null);

  useEffect(() => {
    ilkVeriKullanildi();
  }, []);
  /* Listedeki "Baktın" işareti (lib/bakilan-ilanlar); yalnız bu cihazda. */
  const acilanId = listing?.id;
  useEffect(() => {
    if (acilanId) bakilanIlanlar.ekle(acilanId);
  }, [acilanId]);
  const [paylasimDurumu, setPaylasimDurumu] = useState<'hazir' | 'kopyalandi'>('hazir');

  /**
   * Paylaşım. Mobilde işletim sisteminin kendi paylaşım menüsü açılır
   * (WhatsApp, mesaj, e-posta); masaüstünde adres panoya kopyalanır.
   */
  const paylas = async (ilan: InternshipListing) => {
    if (!(await ilaniPaylas(ilan, window.location.href))) return;
    setPaylasimDurumu('kopyalandi');
    setTimeout(() => setPaylasimDurumu('hazir'), 2500);
  };

  useEffect(() => {
    if (hazirIlan) {
      setListing(hazirIlan);
      setTam(true);
      setDurum('hazir');
      return;
    }
    /* İlk çizim veriyle geldi: aynı isteği ikinci kez açma. */
    if (ilkOnek.current === idPrefix) {
      ilkOnek.current = null;
      return;
    }
    ilkOnek.current = null;
    let iptal = false;
    const bilinen = ilanBellegi.oku(idPrefix);
    setListing(bilinen?.ilan ?? null);
    setTam(Boolean(bilinen?.tam));
    setDurum(bilinen ? 'hazir' : 'yukleniyor');
    ilanBellegi.ayrinti(idPrefix)
      .then((row) => {
        if (iptal) return;
        /* Yayından kalkmışsa ön bilgi de ekrandan gidiyor. */
        setListing(row);
        setTam(true);
        setDurum(row ? 'hazir' : 'yok');
      })
      .catch(() => {
        /* Az önce tam okunmuş ilan, arkadaki tazeleme düştü diye silinmiyor. */
        if (iptal || bilinen?.tam) return;
        setListing(null);
        setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [idPrefix, hazirIlan]);

  /*
    Sayfa üst bilgileri ilana göre ayarlanıyor.

    Önce yalnızca başlık değişiyordu; canonical ve paylaşım etiketleri, ana
    sayfadan tıklanarak gelindiğinde ANA SAYFAYI göstermeye devam ediyordu.
    Yani ilanı paylaşan kişi ana sayfanın kartını gönderiyordu.
  */
  useEffect(() => {
    if (!listing) return;
    /*
      BAŞLIK VE AÇIKLAMA SUNUCUYLA AYNI FONKSİYONDAN (12 Ekim 2026)

      İlk yanıt (ön render / kenar çizimi) şehri başlığa ekliyordu, istemci
      eklemiyordu: aynı sayfanın iki başlığı vardı. Artık ikisi de
      `lib/seo/ilan-sayfasi.mjs`teki kuralı kullanıyor; canonical adres de
      sunucuyla aynı (`ilanYolu`).
    */
    const kaynak = {
      title: listing.title,
      city: listing.city ?? null,
      description: listing.description ?? '',
      companies: { name: listing.companyName },
    };
    return sayfaMetaAyarla({
      baslik: ilanSayfaBasligi(kaynak, konumEtiketi),
      aciklama: ilanMetaAciklamasi(kaynak, konumEtiketi) || undefined,
      yol: ilanYolu({ id: listing.id, title: listing.title }),
    });
  }, [listing]);

  /*
    BAŞVURU TAM SATIRLA AÇILIYOR: katalog satırında ön eleme soruları yok;
    onunla açılan pencere şirketin sorularını sormadan başvuru gönderirdi.
    Satır yoldaysa bekleniyor. Okunamadıysa ya da ilan kapandıysa pencere
    açılmıyor; yukarıdaki etki zaten hata ya da "bulunamadı" ekranını çiziyor.
  */
  const onApply = async (ilan: InternshipListing) => {
    const guncel = tam ? ilan : await ilanBellegi.ayrinti(idPrefix).catch(() => null);
    if (guncel) basvuruyuAc(guncel);
  };

  /* Başvurunun gerçek işleyişi — açıklama ve düğmeler buradan besleniyor. */
  const yol = basvuruYolu(listing ?? {});
  /*
    DIŞ DÜĞMENİN YAZISI GERÇEK HEDEFİ SÖYLÜYOR (25 Eylül 2026): "İlana
    git" ya da "Kariyer sayfasına git". Adresin başvuru formu olduğu
    doğrulanmadıkça "başvur" denmiyor (kural lib/ilan-hedefi.mjs).
  */
  const hedef = ilanHedefi(listing ?? {});
  /*
    STAJIMVAR ÖZETİ (21 Aralık 2026, lib/ilan-editor-ozeti): ilk HTML'deki
    bölümle aynı kural. Varsa kalıp özet (lib/ilan-ozeti) çizilmiyor.
  */
  const editor = listing ? editorOzeti(listing) : null;
  const ozet = listing && !editor
    ? ilanOzeti(
        listing,
        { ad: listing.companyName, tanitim: listing.companyDescription, sektor: listing.companyIndustry },
        { harici: hedef.harici },
      )
    : [];
  /*
    ÇEVİRİ ETİKETİ YALNIZ ÇEVRİLEN METİNDE (9 Kasım 2026): şirketin kendi
    girdiği ilan (StajımVar üzerinden başvuru) ve dili Türkçe işaretli ilan
    çeviri değil; Modmere'nin Türkçe ilanında "otomatik çeviri" yazıyordu.
  */
  const basvurdu = Boolean(listing && yol.anaEylem === 'platform-ici' && basvurduMu?.(listing.id));
  const ceviriMi = Boolean(listing) && listing?.applicationMethod !== 'internal' && listing?.originalLanguage !== 'tr';
  /*
    MİSAFİR DIŞARI GİTMİYOR, KAYDA GİDİYOR (9 Kasım 2026, kullanıcı isteği):
    dış başvuru bağlantısı kayıt penceresini nedenini anlatan notla açıyor;
    kayıt bitince başvuru sayfası kendiliğinden açılıyor (lib/basvuru-niyeti).
  */
  /* Huni ölçümü (20270210010000): resmî başvuru sayfasına giden tıklama. */
  const disaGitti = () => {
    if (listing) disBasvuruBildir(window.location.pathname, listing.title);
  };
  /* Dış bağlantıda üyelik istenmiyor (lib/acik-site). */
  const girisGerekli = DIS_BASVURU_UYELIK_ISTER && misafir;
  /* "Başvurdum" işareti hesaba yazılıyor; üye girişi kapalıyken çizilmiyor. */
  const isaretGizli = !UYE_GIRISI_ACIK && yol.anaEylem !== 'platform-ici';
  const disKapi = () => {
    if (!listing || !yol.resmiAdres || !onGirisGerekli) return;
    onGirisGerekli({
      tur: 'dis',
      ilanId: listing.id,
      yol: window.location.pathname,
      disAdres: yol.resmiAdres,
      baslik: listing.title,
    });
  };

  /*
    KAPANMIŞ İÇ İLANDA "BAŞVUR" DÜĞMESİ YOK

    Son başvuru günü geçmiş iç ilanda "StajımVar ile Başvur" çiziliyordu;
    basınca pencere açılmıyor, "artık başvuru kabul etmiyor" deniyordu
    (taklitle ölçüldü, 4 Ekim 2026). Basılamayacak işi vaat eden düğme
    yerine durum yazılıyor. Gün Europe/Istanbul'a göre: son gün TR'de
    bitiyor, tarayıcının saat dilimi farklı olsa da kayma olmasın.

    Yalnız İÇ ilan: dış ilanın düğmesi şirket sayfasına gidiyor ve oradaki
    başvurunun açık olup olmadığını biz söyleyemiyoruz.

    Düğmeyi gizlemek kapının YERİNE GEÇMİYOR: sayfa açıkken de ilan
    kapanabilir. `handleApplyToJob`daki `basvuruKarari` kapısı, girişten
    dönüşte ilanın sunucudan yeniden okunması ve başvuru politikası
    yerinde duruyor.

    `status` ilan nesnesinde yok: bu sayfa yalnız YAYINDAKİ ilanı
    getiriyor (`fetchListingByIdPrefix`), yayından kalkmış ilan
    "Bu ilan bulunamadı" ekranına düşüyor. Yani burada pratikte çalışan
    kural son gün; "İlan başvuruya kapalı" ortak yardımcı yayın durumunu
    da taşırsa çiziliyor.
  */
  /* Şirketin verdiği adres: aday şirkete kendisi yazıyor, StajımVar başvuru almıyor. */
  const [sirketEpostasi, setSirketEpostasi] = useState<string | null>(null);
  const icIlanId = listing && yol.anaEylem === 'platform-ici' ? listing.id : null;
  useEffect(() => {
    setSirketEpostasi(null);
    if (!icIlanId || SITE_ICI_BASVURU_ACIK) return;
    let iptal = false;
    void basvuruEpostasiGetir(icIlanId).then((e) => !iptal && setSirketEpostasi(e));
    return () => {
      iptal = true;
    };
  }, [icIlanId]);
  const suresiGecti = Boolean(
    listing?.applicationDeadline && listing.applicationDeadline.slice(0, 10) < istanbulGunBaslangici().slice(0, 10),
  );
  const kapanis =
    listing && yol.anaEylem === 'platform-ici'
      ? basvuruKapanisNedeni(listing, istanbulGunBaslangici().slice(0, 10))
      : null;

  /*
    GÖSTERİLECEK META DEĞERLERİ — BOŞSA null

    Üçü de yalnızca gerçekten bilgi taşıdığında dolu dönüyor; boş dönen
    değer için kutu hiç çizilmiyor (aşağıda). Tarih `lib/tarih` üzerinden
    biçimleniyor, ham ISO basılmıyor.
  */
  const sonBasvuru = tarihMetni(listing?.applicationDeadline);
  /* Şehir sayfası bağlantısı: ön render/kenarla aynı kural (lib/seo/sehir-sayfalari). */
  const sehirBag = listing
    ? ilanSehirBaglantisi({ il: listing.il, city: listing.city, countryCode: listing.countryCode })
    : null;
  /* Bölüm sayfası bağlantısı: ön render/kenarla aynı kural (lib/ilan-bolum-baglantisi). */
  const bolumBaglari: Array<{ yol: string; ad: string }> = listing
    ? ilanBolumBaglantilari({ title: listing.title, description: listing.description, department: listing.department })
    : [];
  const uygulamadaAc = (adres: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(adres);
  };
  /*
    KARAR ORTAK DOSYADA

    Kart ve detay aynı `lib/staj-turu` kurallarını kullanıyor. İki ayrı
    kopya, birinin "Ücretsiz" derken ötekinin susması demekti.
  */
  const ucretMetni = ucretMetniHesapla(listing?.stipend);

  /*
    STAJ TÜRÜ — BİLİNEN İKİ BİLGİ DE AÇIKÇA

    Kartta tek kompakt rozet var (yer yok); detayda her bilinen alan
    kendi satırında. İkisi birbirini dışlamıyor: ölçüldü, üretimde 122
    ilanda ikisi de true.

    `insuranceNote` ARTIK BU SATIRDA DEĞİL: eskiden zorunlu staj
    bilinmediğinde onun yerine not basılıyordu ve iki farklı şey aynı
    kutuda görünüyordu ("Kabul ediliyor" ile "Kaynakta belirtilmemiş").
    Not kendi satırına taşındı.
  */
  const stajTuru = stajTuruSatirlari(listing ?? {});

  /*
    SİGORTAYI SAĞLAYAN — YALNIZ BİLİNİYORSA

    `null` (kaynak söylemiyor) satır üretmiyor. `'yok'` ÜRETİYOR:
    o kaynağın açık beyanı ve öğrenci için gerçek bilgi.
  */
  const sigorta = sigortaMetni(listing?.insuranceProvider);

  /*
    SİGORTA NOTU — SERBEST METİN, AYRI SATIR

    Eskiden zorunlu staj bilinmediğinde onun kutusunda basılıyordu ve
    iki farklı şey aynı yerde görünüyordu ("Kabul ediliyor" ile
    "Kaynakta belirtilmemiş"). Not kaynağın kendi cümlesi; yapısal
    `insurance_provider` alanının yerine geçmiyor, onu tamamlıyor.

    "Kaynakta belirtilmemiş" GÖSTERİLMİYOR: bilgi yokluğunu bilgi gibi
    sunmak, kutuyu boşa doldurmak olurdu.
  */
  const sigortaNotu = (() => {
    const not = listing?.insuranceNote?.trim();
    if (!not) return null;
    return /belirtilmemi[sş]/i.test(not) ? null : not;
  })();

  const sureMetni = listing?.duration?.trim() || null;
  const kontrol = sonKontrolMetni(listing?.lastSeenAt)?.replace('Son kontrol: ', '') ?? null;
  /*
    DÖNEM VE ÇALIŞMA BİÇİMİ — yalnız biliniyorsa.

    `term` şemada zorunlu ama boş dize gelebiliyor; `workType`
    'On-site' | 'Hybrid' | 'Remote'.
  */
  /* Dönem yalnız kaynakta açıkça yazıyorsa (lib/staj-turu kaynaktakiDonem); varsayılan 'All Year' basılmıyor. */
  const donemMetni = listing ? kaynaktakiDonem(listing) : null;
  /*
    BİLİNENLER ÇİP, BİLİNMEYENLER TEK SATIR (28 Aralık 2026, kullanıcının
    onayladığı görsel): bilgi ızgarası, karar şeridi ve bilgi kutusu aynı
    alanları üç kez yazıyordu. Kural lib/ilan-bilgi-cipleri'nde; "yazıyor"
    kararı ön renderdaki karar şeridiyle (lib/karar-seridi) aynı.
  */
  const { cipler, yazmayanlar } = ilanBilgileri(listing, {
    serit: listing ? kararSeridi(listing) : [],
    editor,
    bolumler: bolumBaglari,
    sonBasvuru,
    ucret: ucretMetni,
    sure: sureMetni,
    donem: donemMetni,
    stajTuru,
    sigorta,
  });
  const sonGun = sonGunDurumu(listing?.applicationDeadline ?? editor?.sonBasvuru);
  const sonGunYazisi = sonBasvuru ?? tarihMetni(editor?.sonBasvuru);
  const gorsel = sirketGorseli(listing?.companySlug);
  /* Editör rehber seçtiyse o; seçmediyse her ilanda işe yarayan CV rehberi. */
  const rehber = editor?.rehber ?? { yol: REHBER_YOLU, ad: ILAN_REHBERLERI.get('staj-cv-nasil-yazilir') };
  const bolumRehberleri = [...new Map([...(editor?.bolumler ?? []), ...bolumBaglari].map((b) => [b.yol, b])).values()];
  /*
    Alan bilgisi katalog satırında; tek ilan sorgusunda olmayabilir. Katalogda
    varsa oradaki satırla eşleştiriliyor (yan ayrıntıyla aynı sonuç).
  */
  const benzerler = useMemo(
    () => (listing && tam ? benzerIlanlar(adaylar.find((a) => a.id === listing.id) ?? listing, adaylar) : []),
    [listing, tam, adaylar],
  );
  /*
    REKLAM YALNIZ ÖZETLİ İLANDA (21 Aralık 2026, kullanıcı kararı): özeti
    olmayan, ince ya da başvurusu kapanmış ilanda reklam yuvası yok. Yol
    kapısı (lib/reklam-kapisi) ve rıza kapısı GoogleAdBanner'da ayrıca var.
  */
  const reklamUygun = tam && Boolean(listing) && ilanReklamUygun(listing, {
    ince: listing
      ? ilanInceMi({ description: listing.description, responsibilities: listing.responsibilities, required_skills: listing.requiredSkills })
      : true,
    suresiGecti: listing ? sonBasvuruDurumu({ application_deadline: listing.applicationDeadline }).suresiGecti : true,
  });

  const [metinAcik, setMetinAcik] = useState(false);

  /*
    "TAMAMINI GÖSTER" GERÇEK TAŞMAYA GÖRE

    Düğme metin 900 karakteri geçince çıkıyordu; 12 satırlık katlama ise
    satır sayısına bakıyor. Ölçüldü (375px, 528 karakterlik fikstür
    metni): 476 piksellik metnin 336 pikseli görünüyor, "…" ile bitiyor ve açacak düğme
    YOKTU — ilanın sonu okunamıyordu. Artık kesilip kesilmediği kutunun
    kendisinden ölçülüyor; genişlik değişince (telefon döndürme) yeniden.
  */
  const metinRef = useRef<HTMLParagraphElement>(null);
  const [metinTasiyor, setMetinTasiyor] = useState(false);
  useEffect(() => {
    const el = metinRef.current;
    if (!el || metinAcik) return;
    const olc = () => setMetinTasiyor(el.scrollHeight > el.clientHeight + 1);
    olc();
    if (typeof ResizeObserver === 'undefined') return;
    const gozcu = new ResizeObserver(olc);
    gozcu.observe(el);
    return () => gozcu.disconnect();
  }, [listing, durum, metinAcik, tam]);

  /*
    TELEFONDA BOŞ BAŞVURU KARTI ÇİZİLMİYOR

    Telefonda kartın düğme bloğu gizli (eylemler sabit çubukta). Geriye
    son başvuru ve açıklama kutusu kalıyor. Kapanmış
    bir iç ilanda tarih de yoksa ikisi de boş düşüyor ve içeriğin altında
    40 piksellik boş bir beyaz kutu kalırdı; o durumda kart yalnız
    masaüstünde (düğme yerine kapanış durumu) çiziliyor.
  */
  const telefondaKartBos = Boolean(
    listing
      && yol.teslimEdiliyor
      && kapanis
      && !sonGunYazisi,
  );

  const kayitliMi = Boolean(listing && kayitlilar.has(listing.id));
  /* Aynı iki eylem masaüstünde yapışkan kutuda, telefonda başlığın altında. */
  const kaydetVePaylas = listing && (
    <>
      {kaydedilebilir && (
        <button
          type="button"
          onClick={() => kaydet(listing.id)}
          aria-pressed={ogrenciId ?? CIHAZ_SAHIBI ? kayitliMi : undefined}
          title={ogrenciId ?? CIHAZ_SAHIBI ? undefined : 'Kaydetmek için giriş yap'}
          className={`flex-1 ${IKINCIL_DUGME}`}
        >
          <Bookmark aria-hidden="true" className={`h-4 w-4 ${kayitliMi ? 'fill-blue-600 text-blue-600' : ''}`} />
          {kayitliMi ? 'Kaydedildi' : 'Kaydet'}
        </button>
      )}
      <button type="button" onClick={() => paylas(listing)} className={`flex-1 ${IKINCIL_DUGME}`}>
        {paylasimDurumu === 'kopyalandi' ? (
          <Check aria-hidden="true" className="h-4 w-4 text-emerald-600" />
        ) : (
          <Share2 aria-hidden="true" className="h-4 w-4" />
        )}
        <span aria-live="polite">{paylasimDurumu === 'kopyalandi' ? 'Kopyalandı' : 'Paylaş'}</span>
      </button>
    </>
  );

  return (
    <div className={gomulu ? 'flex-1 text-gray-900' : 'min-h-screen bg-[#F9FAFB] text-gray-900'}>
      {!gomulu && (
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <button type="button" onClick={onBack} aria-label="Ana sayfa">
            <Logo />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-gray-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Tüm ilanlar
          </button>
        </div>
      </header>
      )}

      {/*
        ALT BOŞLUK: MOBİL SABİT ÇUBUK İÇİN

        Sabit başvuru çubuğu ölçüldü: 12 + 48 + 12 = 72 piksel, artı
        güvenli alan. Boşluk bırakılmazsa sayfanın son satırı çubuğun
        altında kalıyor. Masaüstünde çubuk yok, bu yüzden `lg:pb-8`.
      */}
      {/*
        GENİŞLİK: site kabuğunda öteki sayfalarla aynı (`SAYFA_GENISLIGI`);
        telefonda alt boşluk hem başvuru çubuğunu hem alt gezinmeyi karşılıyor.
      */}
      <main
        className={
          gomulu
            ? `${SAYFA_GENISLIGI} w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-2 sm:pt-4 pb-[calc(170px+env(safe-area-inset-bottom))] lg:pb-8 space-y-4`
            : 'max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-8 space-y-6'
        }
      >
        {/*
          GERİ DÖNÜŞ — GERÇEK BAĞLANTI

          Site kabuğunda üst çubuk ilan listesine dönmeyi söylemiyor;
          kabuksuz kipte kendi başlığındaki "Tüm ilanlar" bu işi görüyor,
          o yüzden yalnız `gomulu`. `<a href="/">`: orta tuş ve "yeni
          sekmede aç" çalışsın. Düz tıklamada sayfa yeniden yüklenmesin
          diye uygulamanın kendi gezinmesine (`onBack`) devrediliyor.
        */}
        {gomulu && (
          <a
            href="/"
            onClick={(e) => {
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onBack();
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-gray-600 hover:text-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            <ArrowLeft aria-hidden="true" className="w-4 h-4" />
            İlanlara dön
          </a>
        )}

        {durum === 'yukleniyor' && (
          <div className="space-y-4" role="status" aria-live="polite">
            <div className="h-28 rounded-3xl bg-gray-100 animate-pulse"/>
            <div className="h-52 rounded-2xl bg-gray-100 animate-pulse"/>
            <p className="text-center text-[13px] text-gray-500">Yükleniyor…</p>
          </div>
        )}

        {durum === 'yok' && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-3">
            <p className="font-bold">Bu ilan bulunamadı</p>
            <p className="text-sm text-gray-600">
              Bağlantı hatalı olabilir ya da ilan yayından kaldırılmış olabilir.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="text-[13px] font-bold px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              Açık ilanlara dön
            </button>
          </div>
        )}

        {durum === 'hata' && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
            <p className="font-bold text-red-800">İlan yüklenemedi</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-[13px] font-bold px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white"
            >
              Tekrar dene
            </button>
          </div>
        )}

        {durum === 'hazir' && listing && (
          /*
            İKİ SÜTUN (geniş ekranda): solda ilanın kendisi, sağda yapışkan
            başvuru kartı. Telefonda sıra aynı: içerik, sonra başvuru
            kartının bilgi kısmı; eylemler alttaki sabit çubukta.

            SAĞ KART GERİLMİYOR: `lg:items-start` ızgarada, `lg:self-start`
            sütunun kendisinde. Izgara varsayılanı `stretch`; sağ sütun
            sol sütunun boyuna uzar ve içi boş, uzun bir beyaz kutu
            kalırdı. Kart yalnız içeriği kadar.
          */
          <div className="space-y-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <div className="min-w-0 space-y-4 lg:space-y-6 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {/*
                TEMSİLİ GÖRSEL: şirketin fotoğrafı değil, o yüzden üstünde öyle
                yazıyor. Görseli olmayan şirkette bant hiç çizilmiyor; logo o
                zaman banda binmeden kartın içinden başlıyor.
              */}
              {gorsel && (
                <div className="relative h-32 bg-gray-100 sm:h-44 lg:h-48">
                  <img src={gorsel.yol} alt="" width={480} height={300} fetchPriority="high" className="h-full w-full object-cover" />
                  <span className="absolute bottom-2 right-2 rounded-lg bg-gray-900/80 px-2.5 py-1 text-[13px] font-medium leading-5 text-white sm:bottom-3 sm:right-3">
                    Temsili görsel
                  </span>
                </div>
              )}
              <div className={`px-5 pb-5 sm:px-7 sm:pb-6 ${gorsel ? '' : 'pt-5 sm:pt-6'}`}>
                <ListingLogo
                  name={listing.companyName}
                  logoUrl={listing.companyLogo || undefined}
                  className={`!h-20 !w-20 !rounded-2xl !p-2 !text-2xl ${gorsel ? 'relative -mt-10 ring-4 ring-white' : ''}`}
                />
                <div className="mt-3 min-w-0">
                  <a
                    href={`/sirket/${listing.companySlug ?? slugify(listing.companyName)}`}
                    onClick={uygulamadaAc(`/sirket/${listing.companySlug ?? slugify(listing.companyName)}`)}
                    /*
                      GERÇEK BAĞLANTI (13 Ekim 2026): `<button onClick>`
                      idi; JavaScript çalıştıktan sonra sayfada şirket
                      sayfasına taranabilir bir `<a href>` kalmıyordu
                      (Google işlenmiş DOM'daki bağlantıları izliyor).
                      Orta tuş ve "yeni sekmede aç" artık çalışıyor; düz
                      tıklama yukarıdaki geri dönüş bağlantısı gibi
                      uygulamanın kendi gezinmesine devrediliyor.

                      Dokunma hedefi 44 piksel (`min-h-11`), ama düzende 24
                      piksel yer tutuyor (`-my-2.5`): yazı satırı kadar
                      görünsün, başlığı aşağı itmesin. Ölçüldü: önce 20–24
                      piksellik bir hedefti.
                    */
                    className={`-my-2.5 inline-flex min-h-11 items-center text-left text-sm sm:text-base font-bold text-blue-600 hover:underline rounded-sm break-words ${ODAK_HALKASI}`}
                  >
                    {listing.companyName}
                  </a>
                  <h1 className="mt-1 max-w-full text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-gray-950 break-words">
                    {listing.title}
                  </h1>
                  {/*
                    RESMÎ İLAN ADI

                    Gösterdiğimiz başlık şirketin kendi başlığından
                    farklıysa orijinali de yazıyoruz: öğrenci resmî
                    sayfaya gittiğinde aynı ilanı bulduğundan emin
                    olabilsin. İkisi aynıysa satır çizilmiyor —
                    gereksiz tekrar.

                    Bu değer VERİTABANINDAN geliyor; sayfa açılıp
                    yeniden ayrıştırılmıyor.
                  */}
                  {listing.sourceTitle &&
                    listing.sourceTitle.trim() !== listing.title.trim() && (
                      <p className="mt-2 text-[13px] text-gray-600 break-words">
                        Resmî ilan adı:{' '}
                        <span className="font-semibold text-gray-700">
                          {listing.sourceTitle}
                        </span>
                      </p>
                    )}
                  <ul aria-label="İlanda yazanlar" className="mt-3 flex flex-wrap items-center gap-2">
                    {(listing.city || listing.il) && <Cip Ikon={MapPin}>{ilanKonumEtiketi(listing)}</Cip>}
                    {sonGunYazisi && (
                      <Cip Ikon={Calendar} acil={sonGun?.yakin}>
                        Son başvuru: {sonGunYazisi}
                        {sonGun?.kalanMetni ? ` · ${sonGun.kalanMetni}` : ''}
                      </Cip>
                    )}
                    {cipler.map((c) => (
                      <Cip key={c.id} Ikon={CIP_IKONU[c.tur] ?? ShieldCheck}>{c.metin}</Cip>
                    ))}
                  </ul>
                  {/* Kartla aynı rozet, aynı kural: ülke yalnız yurt dışı ilanlarda (lib/ulke-rozeti.mjs). */}
                  <UlkeRozeti countryCode={listing.countryCode} className="mt-2" />
                  {sigortaNotu && <p className="mt-3 text-sm leading-6 text-gray-700">Sigorta: {sigortaNotu}</p>}
                  {(listing.origin === 'scraped' || kontrol) && (
                    <p className="mt-3 flex items-start gap-1.5 text-[13px] leading-5 text-gray-600">
                      <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {[
                        listing.origin === 'scraped' ? 'Şirketin kendi kariyer sayfasından alındı' : null,
                        kontrol ? `Son kaynak kontrolü: ${kontrol}` : null,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2 lg:hidden">{kaydetVePaylas}</div>
                  {!kapanis && <div className="relative mt-3 empty:hidden"><TakvimeEkle ilan={listing} /></div>}
                </div>
              </div>
            </div>

            {!tam && (
              /* Uzun: özet ve metin gelince altındaki kart ekranın içinde yer değiştirmesin. */
              <div role="status" className="min-h-[70vh] rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
                <span className="sr-only">İlan metni yükleniyor</span>
                <div aria-hidden="true" className="space-y-3 animate-pulse">
                  <div className="h-7 w-40 rounded-lg bg-gray-100" />
                  <div className="h-4 rounded bg-gray-100" />
                  <div className="h-4 rounded bg-gray-100" />
                  <div className="h-4 w-2/3 rounded bg-gray-100" />
                </div>
              </div>
            )}

            {tam && (editor || ozet.length > 0 || yazmayanlar.length > 0 || listing.requiredSkills.length > 0) && (
              <section aria-labelledby="ilan-kisaca" className={KART}>
                <h2 id="ilan-kisaca" className={BASLIK}>Kısaca</h2>
                {(editor?.paragraflar ?? ozet).length > 0 && (
                  <>
                    <div className="mt-3 max-w-[75ch] space-y-3 text-[15px] sm:text-base leading-7 text-gray-800">
                      {(editor?.paragraflar ?? ozet).map((p) => (
                        <p key={p}>{p}</p>
                      ))}
                    </div>
                    {/* Özeti kimin yazdığı hep yazıyor: editör ya da ilan bilgisinden kurulan kalıp. */}
                    <p className="mt-3 text-[13px] leading-5 text-gray-600">{editor ? EDITOR_OZETI_NOTU : OZET_NOTU}</p>
                  </>
                )}
                {yazmayanlar.length > 0 && (
                  <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-[15px] leading-6 text-gray-600">
                    <strong className="font-bold text-gray-900">İlanda yazmayanlar:</strong> {yazmayanlar.join(', ')}. Başvururken şirkete sorabilirsin.
                  </p>
                )}
                {listing.requiredSkills.length > 0 && (
                  <div className="mt-5">
                    <h3 className="text-[15px] font-bold text-gray-900">İlanda geçen beceriler</h3>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {[...new Set([...listing.requiredSkills, ...listing.preferredSkills])].map((s) => (
                        <li key={s} className="max-w-full break-words rounded-lg bg-gray-100 px-2.5 py-1 text-sm font-medium text-gray-800">{s}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[13px] text-gray-600">İlan metninden otomatik çıkarıldı; eksik olabilir.</p>
                  </div>
                )}
              </section>
            )}

            {reklamUygun && <GoogleAdBanner format="in-feed" />}

            {tam && (
            <div className={KART}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h2 className={BASLIK}>
                  {editor ? 'Şirketin ilan metni' : 'İlan metni'}
                </h2>
                {ceviriMi && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[13px] font-semibold text-gray-700">
                  Otomatik çeviri
                  <Info aria-hidden="true" className="w-3.5 h-3.5 text-gray-500" />
                </span>
                )}
              </div>
              {/*
                "ŞİRKETİN KENDİ METNİ" DEĞİL, ÇEVİRİSİ

                Etiket "Şirketin kendi metni" diyordu ama gösterilen metin
                kaynak ilanın otomatik Türkçe çevirisi: açtığımız resmî
                ilanların çoğu İngilizce. Çeviriyi şirketin kendi cümlesi
                gibi sunmak hem yanlış hem de çeviri hatasından doğan
                sorumluluğu üstlenmek demek.

                Metin ÇEVİRİ dışında düzenlenmiyor: özetlemek ya da yeniden
                yazmak, şirketin söylemediği bir şeyi söyletme riski taşıyor.
                Uzun metin katlanıyor, isteyen açıyor.

                HTML olarak basmıyoruz: dışarıdan gelen içeriği işaretleme
                olarak yorumlamak XSS kapısıdır.

                Orijinal metin sistemde saklanmıyor; "orijinali göster"
                yerine resmî ilana giden bağlantı veriliyor — tek doğru
                kaynak zaten orası.
              */}
              {ceviriMi && (
              <p className="mt-2 text-[13px] text-gray-600 leading-relaxed">
                Bu metin kaynak ilanın otomatik Türkçe çevirisi. Anlam
                uyuşmazlığında şirketin resmî ilanı esas alınır.
                {listing.sourceUrl && (
                  <>
                    {' '}
                    <a
                      href={listing.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className={`font-semibold text-blue-700 hover:underline rounded-sm ${ODAK_HALKASI}`}
                    >
                      Orijinal ilanı aç
                    </a>
                    .
                  </>
                )}
              </p>
              )}
              {/*
                OKUMA ÖLÇÜSÜ: `max-w-[75ch]` satırı ~75 karaktere kesiyor;
                sol sütun 1440px'te bundan geniş ve tam genişlikte satırlar
                göz için uzun. `whitespace-pre-line` kaynağın satır ve
                paragraf sonlarını koruyor; metin yeniden biçimlenmiyor.
              */}
              <p
                ref={metinRef}
                className={`mt-4 max-w-[75ch] text-[15px] sm:text-base text-gray-800 leading-7 whitespace-pre-line break-words ${
                  metinAcik ? '' : editor ? 'line-clamp-[6]' : 'line-clamp-[12]'
                }`}
              >
                {listing.description}
              </p>
              {(metinAcik || metinTasiyor) && (
                <button
                  type="button"
                  onClick={() => setMetinAcik((a) => !a)}
                  className={`mt-2 inline-flex min-h-11 items-center text-sm font-bold text-blue-700 hover:text-blue-800 cursor-pointer rounded-sm ${ODAK_HALKASI}`}
                >
                  {metinAcik ? 'Metni kısalt' : 'Metnin tamamını göster'}
                </button>
              )}
              {listing.sourceUrl && (
                <p className="mt-4 text-[13px] text-gray-600 pt-3 border-t border-gray-100 break-words">
                  Kaynak: {new URL(listing.sourceUrl).hostname}
                  {editor && (
                    <>
                      {' · '}
                      <a
                        href={listing.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className={`font-semibold text-blue-700 hover:underline rounded-sm ${ODAK_HALKASI}`}
                      >
                        Şirketin ilanını aç
                      </a>
                    </>
                  )}
                </p>
              )}
            </div>
            )}

            {/*
              BAŞVURMADAN ÖNCE (24 Kasım 2026)

              İlk HTML'deki bölümün AYNISI: tek kaynak lib/seo/ilan-sayfasi →
              basvurmadanOnce. İlan verisinden (ülke, ücret, son başvuru)
              türeyen, öğrenciyi uygun araç ve rehbere götüren StajımVar
              metni. HTML bizim üretimimiz; dış veri fonksiyonda kaçışlı.
            */}
            {tam && !sonBasvuruDurumu({ application_deadline: listing.applicationDeadline }).suresiGecti && (
              <div
                className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 text-[15px] sm:text-base text-gray-800 leading-7 [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-extrabold [&_h2]:tracking-tight [&_h2]:text-gray-950 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_a]:font-semibold [&_a]:text-blue-700 [&_a:hover]:underline"
                dangerouslySetInnerHTML={{
                  __html: basvurmadanOnce({
                    country_code: listing.countryCode,
                    is_paid: listing.stipend?.isPaid ?? null,
                    stipend_text: listing.stipend?.amountText,
                    application_deadline: listing.applicationDeadline,
                  }),
                }}
              />
            )}

          </div>
          <aside
            className="min-w-0 space-y-4 lg:col-span-4 lg:sticky lg:top-[88px] lg:self-start"
            aria-label="Başvuru seçenekleri ve benzer ilanlar"
          >
            <div className={`rounded-2xl border border-gray-200 bg-white p-5 flex flex-col gap-4 ${telefondaKartBos ? 'max-lg:hidden' : ''}`}>

            {/*
              Bu blok MASAÜSTÜ eylem alanı. Telefonda gizleniyor: aynı
              eylemler ekranın altındaki sabit çubukta duruyor ve ikisi
              birden çizilirse aynı düğme sayfada iki kez görünüyor.
            */}
            <div className="hidden lg:flex flex-col gap-2.5">
              {yol.resmiAdres && (
                <DisBaglanti
                  href={yol.resmiAdres}
                  girisGerekli={girisGerekli}
                  onGirisGerekli={onGirisGerekli ? disKapi : undefined}
                  onDisaGit={disaGitti}
                  className={`inline-flex min-h-12 items-center justify-center gap-2 px-5 rounded-xl text-base font-bold shadow-xs ${RENK_GECISI} ${ODAK_HALKASI} ${
                    yol.anaEylem === 'resmi-site'
                      ? 'text-white bg-blue-600 hover:bg-blue-700'
                      : 'border border-gray-200 bg-white text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  {girisGerekli && onGirisGerekli
                    ? 'Başvurmak için ücretsiz üye ol'
                    : yol.anaEylem === 'resmi-site' ? hedef.etiket : 'İlana git'}
                  <ExternalLink aria-hidden="true" className="w-4 h-4" />
                </DisBaglanti>
              )}
              <div className="flex gap-2.5">{kaydetVePaylas}</div>
              {basvurdu ? (
                <BasvurdunDurumu onBasvurulariAc={onBasvurulariAc} />
              ) : sirketEpostasi && !suresiGecti ? (
            <SirketEpostasi eposta={sirketEpostasi} />
          ) : kapanis ? (
                <BasvuruKapaliDurumu neden={kapanis} />
              ) : isaretGizli ? null : (
              <button
                type="button"
                onClick={() => (yol.anaEylem === 'platform-ici' ? onApply(listing) : onTrack(listing))}
                className={`inline-flex min-h-12 items-center justify-center gap-2 px-5 rounded-xl font-bold shadow-xs ${RENK_GECISI} ${ODAK_HALKASI} ${
                  yol.anaEylem === 'resmi-site'
                    ? 'border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm'
                    : 'text-white bg-blue-600 hover:bg-blue-700 text-base'
                }`}
              >
                {yol.anaEylem === 'resmi-site' ? yol.takipEtiketi : yol.anaEtiket}
                {yol.anaEylem === 'platform-ici' && (
                  <ArrowRight aria-hidden="true" className="w-5 h-5" />
                )}
              </button>
              )}
            </div>

            {/*
              SON BAŞVURU KARTTA DA — TELEFONDA DA GÖRÜNÜYOR

              Tarih bilgi ızgarasında da var; burada karar düğmesinin
              hemen altında tekrar ediliyor çünkü "başvurayım mı"
              sorusunun ikinci yarısı "ne zamana kadar". Tarih yoksa satır
              yok (uydurulmuyor). Üstteki çizgi yalnız masaüstünde: telefonda
              üstündeki düğme bloğu gizli, çizgi boşluğu ayırırdı.
            */}
            {sonGunYazisi && (
              <div className="flex items-start gap-3 lg:border-t lg:border-gray-100 lg:pt-4">
                <Calendar aria-hidden="true" className="w-6 h-6 shrink-0 text-gray-500 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-gray-600">
                    Son başvuru
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-gray-900">{sonGunYazisi}</p>
                </div>
              </div>
            )}

            {/*
              AÇIKLAMA GERÇEK BAŞVURU YOLUNDAN

              Cümle `yol.ozet` (lib/basvuru-yolu.mjs): kart, önizleme ve
              başvuru diyaloğuyla aynı kaynak. Önce burada "şirkete talebi
              bildiririz" yazıyordu; böyle çalışan bir süreç yok.

              MAVİ KUTU YALNIZ BAŞVURU GERÇEKTEN BİZDEN GEÇİYORSA. Dış ve
              adressiz ilanda başvuru şirkete ulaşmıyor; orada mavi bir
              "StajımVar üzerinden" kutusu en tehlikeli yanlış olurdu.
              Bu ilanlarda eski sarı uyarı aynen duruyor.

              KAPANMIŞ İÇ İLANDA MAVİ KUTU YOK: "Başvurun şirketin
              panelinde görünür" cümlesi, hemen üstte "Başvuru süresi
              doldu" yazarken yapılamayacak bir başvuruyu anlatırdı.
            */}
            {yol.anaEylem === 'platform-ici' && yol.teslimEdiliyor && !kapanis && (
              <div
                className={`border-gray-100 ${sonGunYazisi ? 'border-t pt-4' : 'lg:border-t lg:pt-4'}`}
              >
                <div className="rounded-xl bg-blue-50 p-4 flex gap-3">
                  <FileText aria-hidden="true" className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-800 leading-relaxed">{yol.ozet}</p>
                </div>
              </div>
            )}
            {!yol.teslimEdiliyor && (
              <div
                className={`border-gray-100 ${sonGunYazisi ? 'border-t pt-4' : 'lg:border-t lg:pt-4'}`}
              >
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex gap-3">
                  <AlertTriangle aria-hidden="true" className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"/>
                  <p className="text-[13px] text-amber-900 leading-5">
                    {yol.ozet}
                    {UYE_GIRISI_ACIK && (
                      <>
                        {' '}StajımVar kaydı yalnızca senin takip listen içindir —{' '}
                        <strong>resmî sayfadan başvurmayı unutma</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
            </div>

            {tam && (
              <nav aria-labelledby="ilgili-rehber" className="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 id="ilgili-rehber" className="text-base font-extrabold text-gray-950">İlgili rehber</h2>
                <ul className="-mx-2 mt-1">
                  {[rehber, ...bolumRehberleri.map((b) => ({ yol: b.yol, ad: `${b.ad} staj rehberi` }))].map((r) => (
                    <li key={r.yol}>
                      <a href={r.yol} onClick={uygulamadaAc(r.yol)} className={`flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-semibold leading-5 text-gray-900 hover:bg-gray-50 hover:text-blue-700 ${ODAK_HALKASI}`}>
                        <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-blue-600" />
                        <span className="min-w-0 break-words">{r.ad}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Uyan yoksa kutu yok; kural yan ayrıntıyla aynı (lib/benzer-ilanlar). */}
            {benzerler.length > 0 && (
              <section aria-labelledby="benzer-ilanlar" className="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 id="benzer-ilanlar" className="text-base font-extrabold text-gray-950">Benzer ilanlar</h2>
                <ul className="-mx-2 mt-1">
                  {benzerler.map((b) => (
                    <li key={b.id}>
                      <a
                        href={`/ilan/${listingSlug(b)}`}
                        onClick={uygulamadaAc(`/ilan/${listingSlug(b)}`)}
                        className={`group flex min-h-11 items-center gap-3 rounded-xl p-2 hover:bg-gray-50 ${ODAK_HALKASI}`}
                      >
                        <ListingLogo name={b.companyName} logoUrl={b.companyLogo || undefined} className="!h-12 !w-12 !rounded-xl !p-1" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 break-words text-sm font-semibold leading-5 text-gray-900 group-hover:text-blue-700">{b.title}</span>
                          <span className="block truncate text-[13px] leading-5 text-gray-600">
                            {[b.companyName, b.city || b.il ? ilanKonumEtiketi(b) : null].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
          </div>
        )}

        {/*
          ŞEHİR SAYFASINA BAĞLANTI (15 Ekim 2026)

          Ön render ve kenar çizimi ilanın altında "Tüm staj ilanları ·
          İstanbul staj ilanları" veriyor (lib/seo/ilan-sayfasi
          ilanGorunurGovde). Uygulama aynı kuralı (ilanSehirBaglantisi:
          şehir sayfasının il seçimi) çağırıyor; ili bir şehir sayfasına
          karşılık gelmeyen ilanda bu satır yok. Gerçek <a>: orta tuş ve yeni
          sekme çalışsın, düz tıklama uygulama içinde kalsın.
        */}
        {durum === 'hazir' && tam && listing && sehirBag && (
          <p className="flex flex-wrap gap-x-2 gap-y-1 text-sm font-semibold text-gray-600">
            <a href="/staj-ilanlari" onClick={uygulamadaAc('/staj-ilanlari')} className={`text-blue-700 hover:underline rounded ${ODAK_HALKASI}`}>
              Tüm staj ilanları
            </a>
            <span aria-hidden="true">·</span>
            <a href={sehirBag.yol} onClick={uygulamadaAc(sehirBag.yol)} className={`text-blue-700 hover:underline rounded ${ODAK_HALKASI}`}>
              {sehirBag.metin}
            </a>
          </p>
        )}
      </main>

      {/*
        MOBİL SABİT BAŞVURU ÇUBUĞU

        İlan detayı telefonda uzun: başvuru düğmesi sayfanın en altındaydı
        ve okuyan kişi karar verdiği anda onu görmüyordu. Çubuk kararı
        verildiği yerde tutuyor.

        YERLEŞİM VE ALT GEZİNME
        Ölçüldü (390px, canlı sayfa): bu rotada YÜZEN ALT GEZİNME YOK.
        Gezinme `Header` içinde çiziliyor (`lg:hidden fixed bottom-…
        z-50`), ilan detayı ise kendi başlığıyla tek başına açılıyor —
        sayfadaki tek sabit öğe bu çubuk. Bu yüzden çubuk gezinme
        yüksekliği kadar boşluk AYIRMIYOR; ayırsaydı ekranın altında 84
        piksellik boş bir şerit kalırdı.

        Yine de `z-40` veriliyor: gezinme z-50, yani ileride sayfa kabuğun
        içine alınırsa çubuk onun altında kalır, üstünü örtmez.

        DIŞ BAŞVURUDA GİRİŞ YOK
        Buradaki dış bağlantı da doğrudan resmî adrese gidiyor; kartla ve
        detay sayfasındaki masaüstü düğmesiyle aynı davranış.
      */}
      {listing && (yol.resmiAdres || (yol.anaEylem !== 'resmi-site' && !isaretGizli)) && (
        <div
          className={`lg:hidden fixed inset-x-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur px-3 pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.10)] ${
            /* Site kabuğunda alt gezinmenin üstünde; güvenli alanı gezinme karşılıyor. */
            gomulu ? 'bottom-[calc(60px+env(safe-area-inset-bottom))] pb-3' : 'bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]'
          }`}
          role="region"
          aria-label="Başvuru"
        >
          

          {yol.resmiAdres && yol.anaEylem === 'resmi-site' ? (
            /*
              HARİCİ İLANDA İKİ İŞLEM — ÖLÇÜLDÜ, İKİNCİSİ MOBİLDE YOKTU

              Masaüstü blokta "Başvurduğumu işaretle" vardı ama o blok
              `hidden lg:flex`; telefonda yalnız birincil düğme
              çiziliyordu. Yani mobilde detay sayfasından takip
              listesine ekleme yolu HİÇ YOKTU.

              Birincil geniş, ikincil dar: karar "başvur", kayıt onun
              yanında duran ikincil bir işlem. İkisi eşit genişlikte
              olsaydı hangisinin asıl iş olduğu belirsizleşirdi.
            */
            <div className="flex items-stretch gap-2">
              <DisBaglanti
                href={yol.resmiAdres}
                girisGerekli={girisGerekli}
                onGirisGerekli={onGirisGerekli ? disKapi : undefined}
                  onDisaGit={disaGitti}
                title={yol.ozet}
                className="flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-blue-600 px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                {girisGerekli && onGirisGerekli ? 'Başvurmak için ücretsiz üye ol' : hedef.etiket}
                <ExternalLink className="h-4 w-4 shrink-0" />
              </DisBaglanti>
              {yol.takipEtiketi && !isaretGizli && (
                <button
                  type="button"
                  onClick={() => onTrack(listing)}
                  title="Yalnızca senin takibin için; şirkete başvuru göndermez."
                  className="flex min-h-12 shrink-0 items-center justify-center rounded-2xl border border-gray-200 px-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Başvurdum
                </button>
              )}
            </div>
          ) : basvurdu ? (
            <BasvurdunDurumu onBasvurulariAc={onBasvurulariAc} />
          ) : sirketEpostasi && !suresiGecti ? (
            <SirketEpostasi eposta={sirketEpostasi} />
          ) : kapanis ? (
            <BasvuruKapaliDurumu neden={kapanis} />
          ) : (
            <button
              type="button"
              onClick={() => (yol.anaEylem === 'platform-ici' ? onApply(listing) : onTrack(listing))}
              className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              {yol.anaEtiket}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/** Şirketin herkese açık başvuru adresi; bağlantı ziyaretçinin kendi posta uygulamasını açıyor. */
const SirketEpostasi: React.FC<{ eposta: string }> = ({ eposta }) => (
  <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-center">
    <p className="text-xs font-semibold text-gray-600">Şirketin iletişim e-postası</p>
    <a
      href={`mailto:${eposta}`}
      className={`mt-0.5 inline-block break-all text-base font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
    >
      {eposta}
    </a>
  </div>
);

/**
 * Kapanmış iç ilanda düğmenin yerine çizilen durum.
 *
 * Düğme DEĞİL: basılacak bir iş yok, tıklanabilir görünen bir öğe
 * olmayan bir işi vaat ederdi. Bilgi renkte değil metinde; ikon yalnız
 * eşlik ediyor (`aria-hidden`). Gri zemin üstünde gray-700 metin
 * (Tailwind 4 oklch değerlerinin sRGB karşılığıyla hesaplandı: ≈9,4:1) —
 * soluk gri "devre dışı" görünümü okunmayı zorlaştırırdı.
 * Yükseklik düğmeyle aynı (`min-h-12`): çubuk ve sütun yer değiştirmesin.
 */
const BasvuruKapaliDurumu: React.FC<{ neden: 'sure-doldu' | 'kapali' }> = ({ neden }) => {
  const Ikon = neden === 'sure-doldu' ? Clock : Lock;
  return (
    <p
      role="status"
      className="flex min-h-12 w-full flex-1 items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-gray-100 px-5 text-sm font-bold text-gray-700"
    >
      <Ikon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {neden === 'sure-doldu' ? ETIKET_SURE_DOLDU : ETIKET_ILAN_KAPALI}
    </p>
  );
};
