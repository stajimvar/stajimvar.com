import { useSayfaAramasiKaydet } from '../lib/sayfa-aramasi';
import { gecikmeli } from '../lib/gecikmeli';
import React from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight, BedDouble, ChevronDown, Briefcase, FileText, GraduationCap, Landmark, Layers, LayoutGrid, Plane } from 'lucide-react';
import { RehberBannerPanosu } from './RehberBannerPanosu';
import { SayfaKabugu } from './SayfaKabugu';
import { icTiklama, RehberYolKarti, YolculukIzgarasi } from './RehberYolculugu';
import { IlanKutusu, RehberAltBolum } from './RehberAltBolum';
import { MaviAlan, YanAraclar } from './RehberMasaustu';
import { StajAsamalari, type AsamaId } from './StajAsamalari';
import { YolHaritasi } from './YolHaritasi';
import { useGenisEkran } from './sosyal/useGenisEkran';
import { useOkunanSayisi } from '../lib/okunan-rehberler';
import { konuEylemi } from '../lib/rehber-eylemleri.mjs';
import { ARAMADA_EN_FAZLA_ONERI, EN_FAZLA_ONERI, onerilenRehberler } from '../lib/rehber-onerileri.mjs';
import { asamalaraAyir } from '../lib/staj-asamalari.mjs';
import { useSutunDengesi } from '../lib/useSutunDengesi';
import { RehberSonuclari } from './RehberSonuclari';
import { REHBERLER, KONULAR, konuEtiketi, type KonuId, type Rehber } from '../data/rehberler';
import { BOLUMLER } from '../data/bolumler';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import { kisisellestirilebilir, kisiyeGoreSirala, sadelestir } from '../lib/rehber-siralama.mjs';
import { birlesikArama } from '../lib/rehber-arama.mjs';
import { kaydedilenRehberler, rehberKaydiDegistir } from '../lib/rehber-veri';
import type { StudentProfile } from '../types';

/*
  KİŞİ ARAMA TEMBEL YÜKLENİYOR — ÖN RENDER KIRILMASIN DİYE

  Ön render (scripts/onrender.mjs) bu dosyayı Node'da statik derleyip
  `renderToStaticMarkup` ile çiziyor. `./sosyal/KullaniciArama` →
  `lib/queries/sosyal` → `lib/supabase` zinciri modül yüklenirken
  `import.meta.env.VITE_SUPABASE_URL` okuyor; Node'da `import.meta.env`
  yok ve `npm run build` "ön render DURDU: merkez listeleri çizilemedi"
  ile düşüyordu (ölçüldü, HEAD 74f5eef). Supabase istemcisi ön render
  edilen bir dosyanın STATİK içe aktarma grafiğinde olamaz; dinamik
  `import()` modülü yalnız tarayıcıda, parça ilk çizildiğinde çekiyor.
  Parça zaten yalnız oturum açık + terim varken çiziliyor, yani Suspense
  de ancak o anda devreye giriyor; ön render ziyaretçi olarak çizdiği
  için o dala hiç girmiyor.
*/
const KullaniciAramaSonuclari = gecikmeli(() =>
  import('./sosyal/KullaniciArama').then((m) => ({ default: m.KullaniciAramaSonuclari }))
);

/**
 * Rehber merkezi.
 *
 * DÜZEN İŞVEREN REHBERİYLE AYNI (12 Aralık 2026)
 * ---------------------------------------------
 * Sayfa 3/6/3 liste iskeletindeydi (solda süzgeç, ortada konu şeridi ve
 * liste, sağda sayaçlar). Kullanıcı isteğiyle şirket tarafındaki işveren
 * rehberinin düzenine geçti: başlık, büyük "Yol haritası" kartı, numaralı
 * "Staj yolculuğu" kartları, ardından konu bölümleri. Kart parçaları
 * RehberYolculugu.tsx'te. Konu seçimi `?konu=` adresinde duruyor; her
 * bölümün "Tümünü gör"ü o konunun bütün yazılarını açıyor.
 *
 * ARAMA
 * -----
 * Masaüstünde ve telefonda üst çubuktaki kutu bu sayfadayken rehberleri
 * arıyor; terim `arama` özelliğiyle iniyor ve adreste `?q=` olarak
 * duruyor. Ayrı bir arama durumu yok.
 *
 * KİŞİSELLEŞTİRME İDDİA EDİLMİYOR
 * -------------------------------
 * "Sana uygun" bölümü yalnızca profilde gerçekten sıralamaya yetecek veri
 * varsa çıkıyor; yoksa hiç çizilmiyor. Yanlış
 * bir kişiselleştirme iddiası hiç kişiselleştirmemekten kötü — kullanıcı
 * listeye bakıp "beni yanlış tanımışlar" diyor.
 *
 * Kural ve puanlama src/lib/rehber-siralama.mjs içinde ve sınanıyor.
 * Hiçbir okul, bölüm, sınıf ya da kişi adı koda yazılmıyor: eşleşmeler
 * profil ALANLARI üzerinden çalışıyor.
 */

/*
  Filtre düğmesinin iki hâli ayrı dizelerde: tek şablonun içindeyken
  "renkli zeminde gri yazı" gibi okunuyor, oysa gri yazı BEYAZ zeminli
  dalın parçası. Keşfet sayfasında da aynı sebeple ayrılmıştı.
*/
const FILTRE_DUGMESI_ACIK = 'border-blue-600 bg-blue-50 text-blue-700';
const FILTRE_DUGMESI_KAPALI = 'border-gray-200 bg-white text-gray-500 hover:border-gray-300';

/* Simge üstte, ad altta: dört sütunda "Üniversite Hayatı" kesilmeden iki satıra sığıyor. */
const KONU_KUTUSU =
  'flex h-full min-h-17 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-2 text-center text-[13px] font-bold leading-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600';
/* Bilgisayarda aynı bağlantılar sol sütunda menü satırı. */
const KONU_SATIRI =
  'flex min-h-[calc(44px+var(--satir-payi,0px))] items-center gap-3 rounded-xl px-2.5 text-sm font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600';
const konuSinifi = (genis: boolean, aktif: boolean) => {
  const taban = genis ? KONU_SATIRI : KONU_KUTUSU;
  if (genis) return `${taban} ${aktif ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50 hover:text-blue-700'}`;
  return `${taban} ${aktif ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:text-blue-700'}`;
};

/** Konu sayfasının mavi alanındaki tek satır: sayı ve varsa okuma ilerlemesi. */
const KonuIlerlemesi: React.FC<{ rehberler: Rehber[] }> = ({ rehberler }) => {
  const adet = rehberler.length;
  const okunan = useOkunanSayisi(rehberler.map((r) => r.slug));
  if (okunan === 0) return <>{adet} rehber</>;
  return (
    <span className="flex items-center gap-3">
      <span className="tabular-nums">
        {adet} rehber · <b className="font-bold text-blue-700">{okunan}/{adet} okundu</b>
      </span>
      <span aria-hidden className="h-1 w-32 overflow-hidden rounded-full bg-white">
        <span className="block h-full rounded-full bg-blue-700" style={{ width: `${(okunan / adet) * 100}%` }} />
      </span>
    </span>
  );
};

/* Telefonda bundan uzun liste ilk sekizle açılıyor; gerisi düğmeyle, hepsi HTML'de. */
const UZUN_LISTE = 10;
const TELEFONDA_ILK = 8;

type Sekme = 'uygun' | 'tumu' | KonuId;

const Bolum: React.FC<{
  baslik: string;
  aciklama?: string;
  sag?: React.ReactNode;
  children: React.ReactNode;
}> = ({ baslik, aciklama, sag, children }) => (
  <section className="space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2 className="text-lg font-bold text-gray-900">{baslik}</h2>
      {sag}
    </div>
    {aciklama && <p className="-mt-1 text-[13px] leading-relaxed text-gray-600">{aciklama}</p>}
    {children}
  </section>
);

/* ------------------------------------------------------------------ merkez */

/*
  KATEGORİ MENÜSÜ (19 Aralık 2026, kullanıcı tasarımı)

  Bannerın altında yedi kategori. Her biri mevcut `?konu=` seçimini yapan
  gerçek bir bağlantı. Etiketler kullanıcının istediği adlar, konu
  kimlikleri `KONULAR`'daki gibi. Yazısı olmayan konu çizilmiyor.

  "TÜMÜ" KALKTI (aynı gün, kullanıcı kararı): sayfa açılınca seçili konu
  "Staj" (adresi /rehber). Ayrı bir "tüm rehberler" ekranı, öne çıkan kart
  ve konu bölümleri yok; her yazı kendi konusundan ve üst çubuktaki
  aramadan ulaşılabilir.
*/
const VARSAYILAN_KONU: KonuId = 'staj';

const KATEGORI_MENUSU = [
  { id: 'staj', etiket: 'Staj', ikon: GraduationCap },
  { id: 'cv', etiket: 'CV ve Mülakat', ikon: FileText },
  { id: 'burs', etiket: 'Burs ve KYK', ikon: Layers },
  { id: 'yurtdisi', etiket: 'Yurt Dışı', ikon: Plane },
  { id: 'universite', etiket: 'Üniversite Hayatı', ikon: Landmark },
  /* "Tümü" kalkınca bu iki konunun yazılarına (10 + 8) sayfadan yol kalmıyordu. */
  { id: 'yurt', etiket: 'Yurt ve Barınma', ikon: BedDouble },
  { id: 'kariyer', etiket: 'İlk İş ve Kariyer', ikon: Briefcase },
] as const;



/*
  SEÇİLİ KONU ADRESTE DURUYOR — `?konu=`

  "Şirketler için rehber" kartı /isveren'e, yani "Doğru stajyeri daha
  kolay bulun" PAZARLAMA sayfasına gidiyordu; şirket hesabıyla tıklayan
  kullanıcı "sanki hesaptan çıkılmış gibi" diye bildirdi (20 Eylül 2026).
  Kart artık sayfadan çıkmıyor, konuyu seçiyor — ama tıklanan şey yine
  gerçek bir `<a href>` olmalı (orta tuş, "yeni sekmede aç"). Bunun için
  konu seçiminin bir ADRESİ gerekiyor: `?konu=` hem kartın hedefi, hem
  yenilemeye dayanan hem de paylaşılabilen hâli. `?q=` ile aynı gerekçe
  (src/lib/arama-url.mjs).
*/
const KONU_PARAMETRESI = 'konu';

const adrestenKonu = (): KonuId | null => {
  /* Ön render Node'da çalışıyor: orada adres yok, varsayılan sekme geçerli. */
  if (typeof window === 'undefined') return null;
  try {
    const deger = new URLSearchParams(window.location.search).get(KONU_PARAMETRESI);
    return KONULAR.some((k) => k.id === deger) ? (deger as KonuId) : null;
  } catch {
    return null;
  }
};

const konuyuAdreseYaz = (secilen: Sekme) => {
  if (typeof window === 'undefined') return;
  const parametreler = new URLSearchParams(window.location.search);
  /* "tumu" ve "uygun" bir konu değil; boş parametre bırakmak aynı sayfanın
     ikinci bir adresi demek olurdu (arama-url.mjs'deki kuralın aynısı). */
  if (secilen === 'tumu' || secilen === 'uygun') parametreler.delete(KONU_PARAMETRESI);
  else parametreler.set(KONU_PARAMETRESI, secilen);
  const kuyruk = parametreler.toString();
  /*
    `replaceState`: şeritteki dairelere dokunmak sık bir hareket; her
    dokunuş geçmişe kayıt düşseydi geri tuşu sayfadan çıkamaz hâle
    gelirdi. Arama terimi de aynı sebeple replaceState ile yazılıyor.
  */
  window.history.replaceState({}, '', `${window.location.pathname}${kuyruk ? `?${kuyruk}` : ''}`);
};

export const RehberMerkezi: React.FC<{
  onNavigate: (path: string) => void;
  ogrenci?: StudentProfile | null;
  /** Üst çubuktaki arama terimi. */
  arama?: string;
  /**
   * Sol sütundaki telefon arama kutusu bunu yazıyor. Keşfet'te de aynı
   * kalıp: masaüstünde arama üst çubukta, telefonda sayfanın kendi
   * kutusunda — ikisi TEK terimi paylaşıyor, ayrı bir durum yok.
   */
  onAramaDegis?: (terim: string) => void;
  /** Boş sonuç ekranındaki "temizle" bunu çağırıyor. */
  onAramaTemizle?: () => void;
  /** Kaydetme giriş istiyor; ziyaretçide giriş ekranını açıyor. */
  onGirisGerekli?: () => void;
  /**
   * Şirket hesabı (tek kabuk, 18 Eylül 2026): şirketlere yönelik rehber
   * kartı listenin EN ÜSTÜNE çıkıyor ve "Şirketler için" konusu şeritte
   * yazı sayısına göre sıralanıyor — seçilince /stajyer-nasil-alinir
   * bağlantısı ve `kategori: 'isveren'` yazıları listeleniyor.
   *
   * Öğrencide aynı içerik ULAŞILABİLİR ama ÖNE ÇIKMIYOR (20 Eylül 2026):
   * konu şeridin ve açılır menünün EN SONUNDA, kart listenin sonunda,
   * arama sonuçlarında öğrenci yazılarından sonra. Öne çıkan rehber ve
   * "sana uygun" sıralaması hâlâ yalnız `kategori: 'ogrenci'` görüyor.
   */
  sirketHesabi?: boolean;
}> = ({
  onNavigate,
  ogrenci = null,
  arama = '',
  onAramaDegis,
  onAramaTemizle,
  onGirisGerekli,
  sirketHesabi = false,
}) => {
  React.useEffect(() => {
    document.title = 'Öğrenci rehberi | StajımVar';
  }, []);

  const kisisel = kisisellestirilebilir(ogrenci);

  /*
    Adreste konu varsa sekme ondan başlıyor: kartın orta tuşla açtığı yeni
    sekme ve yenilenen sayfa, tıklanan konuyu göstermek zorunda.
  */
  const [baslangicKonusu] = React.useState(adrestenKonu);
  /*
    "TÜMÜ" KALKTI (19 Aralık 2026, kullanıcı kararı): sayfa açılınca pano,
    kategori menüsü ve doğrudan seçili konunun kartları. Adreste konu yoksa
    varsayılan "Staj"; ayrı bir "tüm rehberler" ekranı yok. Bütün yazılar
    menüdeki konulardan ve üst çubuktaki aramadan ulaşılabilir.
  */
  const [sekme, setSekme] = React.useState<Sekme>(baslangicKonusu ?? VARSAYILAN_KONU);

  const [, setSekmeyeDokunuldu] = React.useState(Boolean(baslangicKonusu));

  const ogrenciRehberleri = React.useMemo(
    () => REHBERLER.filter((r) => r.kategori === 'ogrenci'),
    []
  );

  /*
    İŞVEREN YAZILARI ÖĞRENCİ AKIŞINA KARIŞMIYOR

    Bu liste ayrı tutuluyor çünkü öğrenci akışının belkemiği — öne çıkan
    rehber, "sana uygun" sıralaması ve konu bölümleri — `ogrenciRehberleri`
    üzerinden besleniyor; bir şirket yazısı oraya girerse öğrenciye yanlış
    bir kişiselleştirme sunulmuş olur.

    Ayrımın gerekçesi geçerli, yalnız "öğrenci hiç görmesin" kısmı kalktı
    (20 Eylül 2026): işveren yazıları artık "Şirketler için" konusu
    seçilince öğrencide de listeleniyor ve aramada çıkıyor — ama konu
    şeridin SONUNDA, arama sonuçları da öğrenci yazılarından SONRA.
  */
  const isverenRehberleri = React.useMemo(
    () => REHBERLER.filter((r) => r.kategori === 'isveren'),
    []
  );

  /*
    KONU LİSTESİNİN KAYNAĞI — İŞVEREN KONUSU HER HESAPTA VAR

    Önce yalnız şirket hesabında ekleniyordu: öğrencide "Şirketler için"
    ne şeritte ne açılır menüde çıkıyor, dolayısıyla listenin sonundaki
    "Şirketler için rehber" kartı SEÇİLEMEYEN bir konuya işaret ediyordu.
    Konu artık her hesapta listede; öğrencide sıralamanın sonunda
    (aşağıda `seritKonulari`) — görünür, ama ilk göze çarpan değil.
  */
  const konuKaynagi = React.useMemo(
    () => [...ogrenciRehberleri, ...isverenRehberleri],
    [ogrenciRehberleri, isverenRehberleri]
  );

  /* Yalnızca yazısı OLAN konular sekme oluyor: boş sekme, çalışmayan sekme. */
  const doluKonular = React.useMemo(
    () => KONULAR.filter((k) => konuKaynagi.some((r) => r.konu === k.id)),
    [konuKaynagi]
  );

  /*
    Konu gerçekten seçilebilir mi: işveren yazıları veriden kalkarsa ya da
    kategorisi değişirse sekme boş listeye düşmesin, öğrenci listesine
    dönsün. Adresten `?konu=isveren` gelen bağlantı için de bu kapı.
  */
  const isverenKonusuAcik = doluKonular.some((k) => k.id === 'isveren');

  /* ---------------------------------------------------------- yan veriler */

  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(new Set());
  const [veriDurumu, setVeriDurumu] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');

  const veriYukle = React.useCallback(async () => {
    setVeriDurumu('yukleniyor');
    try {
      /*
        İki istek paralel. Kaydedilenler yalnızca giriş yapılmışsa
        isteniyor: ziyaretçi için boş bir sorgu atmanın anlamı yok.
      */
      const kayitli = ogrenci?.id ? await kaydedilenRehberler(ogrenci.id) : [];
      setKayitlilar(new Set(kayitli));
      setVeriDurumu('hazir');
    } catch {
      /* Konsola hata bırakmıyoruz; kullanıcıya görünür bir satır yazıyoruz. */
      setVeriDurumu('hata');
    }
  }, [ogrenci?.id]);

  React.useEffect(() => {
    void veriYukle();
  }, [veriYukle]);

  const kaydetmeDestekli = Boolean(ogrenci?.id) || Boolean(onGirisGerekli);

  const kaydet = React.useCallback(
    async (slug: string) => {
      if (!ogrenci?.id) {
        onGirisGerekli?.();
        return;
      }
      const kayitliydi = kayitlilar.has(slug);

      /* Önce ekranda değiştiriliyor: kaydetme geri bildirimi anında olmalı. */
      setKayitlilar((onceki) => {
        const yeni = new Set(onceki);
        if (kayitliydi) yeni.delete(slug);
        else yeni.add(slug);
        return yeni;
      });

      try {
        await rehberKaydiDegistir(ogrenci.id, slug, kayitliydi);
      } catch {
        /* Yazılamadıysa ekran gerçeğe dönüyor; sahte "kaydedildi" kalmıyor. */
        setKayitlilar((onceki) => {
          const yeni = new Set(onceki);
          if (kayitliydi) yeni.add(slug);
          else yeni.delete(slug);
          return yeni;
        });
      }
    },
    [ogrenci?.id, kayitlilar, onGirisGerekli]
  );

  /* ------------------------------------------------------------- süzgeçler */

  const terim = sadelestir(arama.trim());

  /*
    BİRLEŞİK ARAMA

    Arama yalnızca yazıların içinde geziyordu; "Aselsan" yazan kişi hiçbir
    sonuç alamıyor, "Marmara" yazan kendi okulunun kariyer merkezini
    bulamıyordu. Artık dört kaynakta birden arıyor: rehber yazıları, bölüm
    rehberleri, doğrulanmış işverenler ve kariyer merkezleri.

    Kural src/lib/rehber-arama.mjs içinde ve sınanıyor.
  */
  const aramaSonuclari = React.useMemo(() => {
    type AramaCiktisi = {
      aktif: boolean;
      toplam: number;
      rehberler: Rehber[];
      bolumler: { slug: string; ad: string; ozet?: string }[];
      isverenler: { slug: string; isveren: string; sektor?: string }[];
      merkezler: { universite: string; sehir?: string; url: string }[];
    };

    const ogrenciSonucu = birlesikArama(arama, {
      rehberler: ogrenciRehberleri.map((r) => ({ ...r, konuAdi: konuEtiketi(r.konu) })),
      bolumler: BOLUMLER,
      isverenler: STAJ_PROGRAMLARI,
      merkezler: KARIYER_MERKEZLERI,
    }) as AramaCiktisi;

    /*
      İŞVEREN YAZILARI ARAMADA VAR AMA EN SONDA

      Aramaya hiç girmiyorlardı: "sigorta" yazan öğrenci, cevabı taşıyan
      şirket yazısını bulamıyordu. İki arama ayrı çalışıp sonuçlar
      arka arkaya ekleniyor — tek havuzda arasaydı sıralama yazıların
      eşleşme gücüne kalırdı ve bir şirket yazısı öğrenci listesinin
      başına geçebilirdi. Aranan kişi büyük çoğunlukla öğrenci.
    */
    const isverenSonucu = birlesikArama(arama, {
      rehberler: isverenRehberleri.map((r) => ({ ...r, konuAdi: konuEtiketi(r.konu) })),
    }) as AramaCiktisi;

    return {
      ...ogrenciSonucu,
      rehberler: [...ogrenciSonucu.rehberler, ...isverenSonucu.rehberler],
      toplam: ogrenciSonucu.toplam + isverenSonucu.rehberler.length,
    };
  }, [arama, ogrenciRehberleri, isverenRehberleri]);

  const sonuclar = React.useMemo(() => {
    if (terim) return aramaSonuclari.rehberler;

    /*
      "Şirketler için" seçiliyken kaynak işveren listesi — hesap türü fark
      etmiyor, konuyu seçen ne aradığını biliyor. `isverenKonusuAcik`
      ayrıca soruluyor: o yazılar veriden kalkarsa (ya da adresten
      uydurma bir `?konu=` gelirse) sekme boş liste değil, öğrenci
      listesi gösteriyor.
    */
    const liste = sekme === 'isveren' && isverenKonusuAcik ? isverenRehberleri : ogrenciRehberleri;
    if (sekme === 'uygun' && kisisel) return kisiyeGoreSirala(liste, ogrenci) as Rehber[];
    if (sekme !== 'tumu' && sekme !== 'uygun') return liste.filter((r) => r.konu === sekme);
    return liste;
  }, [
    terim,
    aramaSonuclari,
    sekme,
    kisisel,
    ogrenci,
    ogrenciRehberleri,
    isverenRehberleri,
    isverenKonusuAcik,
  ]);


  const sekmeSec = (id: Sekme) => {
    setSekmeyeDokunuldu(true);
    setSekme(id);
    /* Seçim adrese de yazılıyor: yenileme ve paylaşılan bağlantı aynı
       listeyi açsın (bkz. `konuyuAdreseYaz`). */
    konuyuAdreseYaz(id);
    if (arama) onAramaTemizle?.();
  };


  /* "Tümünü gör": konunun listesi açılıyor ve göz sayfanın başına dönüyor. */
  const sekmelerRef = React.useRef<HTMLDivElement>(null);
  const tumunuGor = (id: Sekme) => {
    sekmeSec(id);
    sekmelerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* Konu listesinden ya da boş sonuçtan varsayılan ekrana dönüş. */
  const tumRehbereDon = () => {
    setSekmeyeDokunuldu(true);
    setSekme(VARSAYILAN_KONU);
    /* `?konu=` adresten düşüyor; yoksa yenileyen kullanıcı çıktığı konuya geri dönerdi. */
    konuyuAdreseYaz('tumu');
    onAramaTemizle?.();
    sekmelerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /*
    ARAMA ÜST ÇUBUKTA

    Durum burada kalıyor; üst çubuk yalnız yer tutucuyu ve geri çağrıyı
    alıyor. Geri çağrı `useCallback` ile KARARLI olmak zorunda — her
    çizimde yeni nesne kaydedilseydi sağlayıcı döngüye girerdi (bkz.
    lib/sayfa-aramasi). Süzgeç tutamağı yok: sayfada süzgeç paneli
    kalmadı (12 Aralık 2026), konular bölüm olarak duruyor.
  */
  const aramaDegisti = React.useCallback(
    (deger: string) => onAramaDegis?.(deger),
    [onAramaDegis],
  );
  useSayfaAramasiKaydet(
    onAramaDegis
      ? {
          yerTutucu: 'Rehber, bölüm veya kullanıcı ara',
          onDegisti: aramaDegisti,
        }
      : null,
  );

  const kartOzellikleri = (r: Rehber) => ({
    rehber: r,
    onNavigate,
    kayitli: kayitlilar.has(r.slug),
    onKaydet: kaydetmeDestekli ? kaydet : undefined,
    kaydetmeEtiketi: ogrenci?.id ? undefined : 'Kaydetmek için giriş yap',
  });

  /*
    İŞVEREN TARAFINA GEÇİŞ KARTI — TEK KALIP, İKİ HEDEF

    Aynı satır iki yerde kullanılıyor ve ikisi de rehber verisinde
    OLMAYAN bir hedefe gidiyor (biri özel bir sayfa, öteki sayfa içi konu
    seçimi). Tıklanan şey gerçek `<a href>`, orta tuş ve "yeni sekmede
    aç" çalışıyor.
  */
  const isverenGecisKarti = (
    adres: string,
    baslik: string,
    aciklama: string,
    testId: string,
    /*
      Verilirse sol tık SAYFADAN ÇIKMIYOR, bunu çağırıyor. `href` yine
      gerçek adres: orta tuş, "yeni sekmede aç" ve bağlantıyı kopyalamak
      aynı yeri açıyor.
    */
    sayfaIcindeAc?: () => void,
  ) => (
    <a
      href={adres}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        if (sayfaIcindeAc) sayfaIcindeAc();
        else onNavigate(adres);
      }}
      data-testid={testId}
      className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-sm transition-colors hover:border-blue-300"
    >
      <span>
        <b className="block font-bold text-gray-900">{baslik}</b>
        <span className="text-gray-600">{aciklama}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
    </a>
  );

  /*
    ŞİRKETLER İÇİN REHBER KARTI — SAYFADAN ÇIKMIYOR (20 Eylül 2026)

    Kart `/isveren` pazarlama sayfasına gidiyordu; şirket hesabıyla
    tıklayan kullanıcı "sanki hesaptan çıkılmış gibi" diye bildirdi.
    Kartın vaat ettiği içerik bu sayfada: "Şirketler için" konusu. Kart o
    konuyu seçiyor. Öğrencide sayfanın sonunda, şirket hesabında başında.
    Yazılar veriden kalkarsa kart çizilmiyor.
  */
  const isverenKonuYolu = `/rehber?${KONU_PARAMETRESI}=isveren`;
  const sirketRehberKarti = isverenKonusuAcik
    ? isverenGecisKarti(
        isverenKonuYolu,
        'Şirketler için rehber',
        'Stajyer nasıl alınır: sigorta, ücret, evrak',
        'rehber-sirketler-icin',
        () => tumunuGor('isveren'),
      )
    : null;


  const seciliKonu = !terim && sekme !== 'tumu' && sekme !== 'uygun' ? (sekme as KonuId) : null;

  /* Açılan liste konuya bağlı: başka konuya geçince yine kısa başlıyor. */
  const [acilanKonu, setAcilanKonu] = React.useState<KonuId | null>(null);
  const kisaltilmis = sonuclar.length > UZUN_LISTE && acilanKonu !== seciliKonu;
  const genis = useGenisEkran();
  const konuAdi = KATEGORI_MENUSU.find((k) => k.id === seciliKonu)?.etiket ?? (seciliKonu ? konuEtiketi(seciliKonu) : '');
  const listeRef = React.useRef<HTMLDivElement>(null);
  const dahaGoster = () => {
    flushSync(() => setAcilanKonu(seciliKonu));
    /* Düğme yok oluyor; odak boşa düşmesin, ilk yeni karta geçsin. */
    listeRef.current?.querySelectorAll<HTMLAnchorElement>('h3 a')[TELEFONDA_ILK]?.focus({ preventScroll: true });
  };

  /*
    BİLGİSAYARDA KISA LİSTENİN ALTI (29 Aralık 2026, kullanıcı onaylı
    görsel): sol sütunun yanında boş kalan yeri yakın konudan rehberler
    dolduruyor. Konunun sayısına ve "okundu"ya katılmıyorlar.
  */
  const [asama, setAsama] = React.useState<AsamaId | null>(null);
  const acikAsama = seciliKonu === 'staj' ? asama : null;
  const ekrandakiler = React.useMemo(
    () => (acikAsama ? (asamalaraAyir(sonuclar).find((a) => a.id === acikAsama)?.rehberler ?? sonuclar) : sonuclar),
    [acikAsama, sonuclar],
  );
  const oneriler = React.useMemo(
    () =>
      onerilenRehberler(REHBERLER, {
        konu: seciliKonu ?? sonuclar[0]?.konu ?? VARSAYILAN_KONU,
        asama: acikAsama,
        ekrandakiler,
        enFazla: terim ? ARAMADA_EN_FAZLA_ONERI : EN_FAZLA_ONERI,
      }),
    [seciliKonu, acikAsama, sonuclar, ekrandakiler, terim],
  );
  const solRef = React.useRef<HTMLDivElement>(null);
  const sagRef = React.useRef<HTMLDivElement>(null);
  const oneriAdedi = useSutunDengesi(genis, solRef, sagRef, {
    anahtar: `${terim}|${seciliKonu}|${acikAsama}|${sirketHesabi}`,
    kartSatiri: terim ? 0 : Math.ceil(ekrandakiler.length / 2),
    oneriVar: oneriler.length,
  });

  /* Tek liste, iki görünüş: dar ekranda kutu ızgarası, bilgisayarda sol sütunda menü. */
  const konuMenusu = (
    <nav ref={genis ? undefined : sekmelerRef} aria-label="Rehber kategorileri" className={genis ? 'rounded-2xl border border-gray-200 bg-white p-2.5' : 'scroll-mt-20'}>
      {genis && <h2 className="px-2 pb-1.5 pt-1.5 text-base font-extrabold text-gray-900">Konular</h2>}
      <ul className={genis ? 'space-y-0.5' : 'grid grid-cols-4 gap-1.5 min-[375px]:gap-2'}>
        {KATEGORI_MENUSU.filter((k) => doluKonular.some((d) => d.id === k.id)).map(
          ({ id, etiket, ikon: Ikon }) => {
            const aktif = seciliKonu === id;
            const adres = id === VARSAYILAN_KONU ? '/rehber' : `/rehber?${KONU_PARAMETRESI}=${id}`;
            return (
              <li key={id} className="min-w-0">
                <a
                  href={adres}
                  aria-current={aktif ? 'page' : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    if (id === VARSAYILAN_KONU) tumRehbereDon();
                    else tumunuGor(id as Sekme);
                  }}
                  className={konuSinifi(genis, aktif)}
                >
                  <Ikon aria-hidden className="h-4.5 w-4.5 shrink-0 text-blue-600" />
                  {etiket}
                </a>
              </li>
            );
          },
        )}
        {/* Konu değil, ayrı sayfa: bölüm bölüm staj sayfalarının listesi. */}
        <li className="min-w-0">
          <a
            href="/bolumler"
            onClick={icTiklama(onNavigate, '/bolumler')}
            className={konuSinifi(genis, false)}
          >
            <LayoutGrid aria-hidden className="h-4.5 w-4.5 shrink-0 text-blue-600" />
            Bölümler
          </a>
        </li>
      </ul>
    </nav>
  );

  const govde = (
    <>
      {veriDurumu === 'hata' && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] leading-[18px] text-amber-900">
          Kaydettiklerin yüklenemedi. Rehberler açılıyor.
          <button
            type="button"
            onClick={() => void veriYukle()}
            className="cursor-pointer font-bold underline"
          >
            Yeniden dene
          </button>
        </p>
      )}

      {ogrenci && terim ? (
        <React.Suspense fallback={null}>
          <KullaniciAramaSonuclari sorgu={arama} onNavigate={onNavigate} gomuluBaslik="Kişiler" />
        </React.Suspense>
      ) : null}

      {terim && aramaSonuclari.toplam > 0 ? (
        <RehberSonuclari
          sonuclar={aramaSonuclari}
          onNavigate={onNavigate}
          kartOzellikleri={kartOzellikleri}
        />
      ) : sonuclar.length === 0 ? (
        <section className="space-y-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center lg:grow lg:content-center">
          <p className="font-bold text-gray-900">
            {terim
              ? `“${arama.trim()}” için sonuç bulunamadı`
              : 'Bu konuda henüz rehber yok'}
          </p>
          <p className="text-sm text-gray-600">
            Rehberlerde, bölümlerde, işverenlerde ve kariyer merkezlerinde arandı. Aramayı
            temizleyip tüm rehberlere göz atabilirsin.
          </p>
          <button
            type="button"
            onClick={tumRehbereDon}
            className="min-h-11 cursor-pointer rounded-xl bg-blue-600 px-4 text-sm font-bold text-white"
          >
            Tüm rehberlere dön
          </button>
        </section>
      ) : seciliKonu === 'staj' ? (
        <StajAsamalari
          rehberler={sonuclar}
          onNavigate={onNavigate}
          ogrenci={ogrenci}
          sirketHesabi={sirketHesabi}
          genis={genis}
          kartOzellikleri={kartOzellikleri}
          onAsama={setAsama}
        />
      ) : seciliKonu ? (
        /* --------------------------------------------- tek konunun tamamı */
        /*
          19 Aralık 2026 (kullanıcı: "başlıklara tıklayınca boşluk oluşuyor"):
          "← Tüm rehberler" düğmesi ve iki satırlık başlık kalktı; dönüş
          üstteki menünün "Tümü"sünde. Başlık menüdeki adla tek satır, kartlar
          menünün hemen altında.
        */
        <section
          aria-labelledby="rehber-konu"
          className={genis ? 'flex flex-auto flex-col gap-3' : 'space-y-3'}
          style={genis ? { flexGrow: Math.ceil(sonuclar.length / 2) } : undefined}
        >
          {genis ? (
            <MaviAlan
              baslikId="rehber-konu"
              baslik={konuAdi}
              alt={<KonuIlerlemesi rehberler={sonuclar} />}
              kisayol={sirketHesabi ? null : konuEylemi(seciliKonu)}
              onNavigate={onNavigate}
            />
          ) : (
            <h2 id="rehber-konu" className="text-sm font-semibold text-gray-600">
              <span className="font-extrabold text-gray-900">
                {konuAdi}
              </span>
              {' · '}
              {sonuclar.length} rehber
            </h2>
          )}
          {/*
            "Stajyer nasıl alınır" konunun GİRİŞ yazısı ama `REHBERLER`
            içinde değil: özel bir bileşen (/stajyer-nasil-alinir). Kart
            değil bağlantı satırı olarak listenin başında duruyor.
          */}
          {seciliKonu === 'isveren' &&
            isverenKonusuAcik &&
            isverenGecisKarti(
              '/stajyer-nasil-alinir',
              'Stajyer nasıl alınır?',
              'Sigorta, ücret ve okulla imzalanan evrak: baştan sona süreç',
              'rehber-stajyer-nasil-alinir',
            )}
          <div ref={listeRef} className={genis ? 'flex flex-1 flex-col' : undefined}>
            <YolculukIzgarasi gerilen={genis} telefondaIlk={kisaltilmis ? TELEFONDA_ILK : undefined}>
              {sonuclar.map((r) => (
                <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
              ))}
            </YolculukIzgarasi>
          </div>
          {kisaltilmis && (
            <button
              type="button"
              onClick={dahaGoster}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-sm font-bold text-blue-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:hidden"
            >
              {sonuclar.length - TELEFONDA_ILK} rehber daha göster
            </button>
          )}
        </section>
      ) : null}
    </>
  );

  const oneriBolumu = oneriAdedi > 0 && (
    <section aria-labelledby="rehber-oneriler" className="flex flex-auto flex-col gap-3" style={{ flexGrow: Math.ceil(oneriAdedi / 2) }}>
      <h2 id="rehber-oneriler" className="text-lg font-extrabold leading-6 text-gray-900">
        Bunlar da işine yarar
      </h2>
      <YolculukIzgarasi gerilen>
        {oneriler.slice(0, oneriAdedi).map((r) => (
          <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
        ))}
      </YolculukIzgarasi>
    </section>
  );

  /* Telefon ve tablet; bilgisayarda yerinde RehberAltBolum. */
  const darAltBolum = (
    <>
      <YolHaritasi onNavigate={onNavigate} ogrenci={ogrenci} />

      {/*
        Sayaçlar kalktı, not kapalı açılıyor (29 Aralık 2026, kullanıcı
        onaylı görsel). Söylediği şey değişmedi.
      */}
      <section
        aria-label="Rehber hakkında"
        className="grid items-start gap-3"
      >
        <details className="group rounded-2xl border border-gray-200 bg-white">
          <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-sm font-bold text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-600 [&::-webkit-details-marker]:hidden">
            Rehberler nasıl yazılıyor?
            <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-4 pb-4 text-sm leading-relaxed text-gray-600">
            Rehberlerde yıldan yıla değişen oran ve tutarlar{' '}
            <strong className="text-gray-900">yazılmıyor</strong>; mekanizma anlatılıp güncel
            rakam için resmî kaynağa yönlendiriliyor. Eksik veya hatalı gördüğün bir şey olursa
            bize yaz.
          </p>
        </details>
        {!sirketHesabi && sirketRehberKarti}
      </section>
    </>
  );

  return (
    <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} ustBosluk="pt-0 sm:pt-3" altBosluk="pb-6 lg:pb-8">
      {/*
        İKİ DÜZEN, TEK İÇERİK (29 Aralık 2026, kullanıcı onaylı görsel)
        Dar ekran: pano, konu kutuları, liste. Bilgisayar: solda konular ve
        araçlar, sağda mavi alan ve liste; pano orada hiç çizilmiyor, görseli
        de istenmiyor. `govde` ikisinde aynı; altındaki bölüm ayrı.
      */}
      <section aria-label="Rehberler" className="min-w-0 space-y-5">
        {sirketHesabi && sirketRehberKarti}

        {/*
          Başlık ve açıklama görünür alandan kalktı (19 Aralık 2026,
          kullanıcı tasarımı): yerini dönüşümlü pano aldı. h1 ekran okuyucu
          ve arama motoru için yerinde, ön render edilen cümleyle aynı.
          Arama üst çubukta ("Rehberlerde ara").
        */}
        <h1 className="sr-only">Öğrenci rehberleri, tek listede.</h1>
        {genis ? (
          /* Konu değişince buraya dönülüyor; menünün kendisi yapışkan olduğu için hedef olamaz. */
          <>
            <div ref={sekmelerRef} className="grid scroll-mt-[85px] grid-cols-[210px_minmax(0,1fr)] gap-4 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-5">
              <div>
                {/* Yapışma yeri ve kutunun boyu useSutunDengesi'nden. */}
                <div ref={solRef} className="sticky space-y-3.5">
                  {konuMenusu}
                  <YanAraclar onNavigate={onNavigate} />
                  {/* Şirket hesabı staj aramıyor. */}
                  {!sirketHesabi && <IlanKutusu onNavigate={onNavigate} />}
                </div>
              </div>
              <div ref={sagRef} className="flex min-w-0 flex-col gap-5">
                {govde}
                {oneriBolumu}
              </div>
            </div>
            <RehberAltBolum
              onNavigate={onNavigate}
              ogrenci={ogrenci}
              sirketKarti={
                isverenKonusuAcik && !sirketHesabi && seciliKonu !== 'isveren'
                  ? { yol: isverenKonuYolu, ac: () => tumunuGor('isveren') }
                  : null
              }
            />
          </>
        ) : (
          <>
            <div className="space-y-4 pt-4 sm:pt-0">
              <RehberBannerPanosu onNavigate={onNavigate} />
              {konuMenusu}
            </div>
            {govde}
            {darAltBolum}
          </>
        )}
      </section>
    </SayfaKabugu>
  );
};

export { RehberKarti } from './RehberKartlari';
