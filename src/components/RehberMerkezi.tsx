import { useSayfaAramasiKaydet } from '../lib/sayfa-aramasi';
import React from 'react';
import { ArrowRight, ChevronRight, FileText, GraduationCap, Landmark, LayoutGrid, Layers, Plane } from 'lucide-react';
import { RehberBannerPanosu } from './RehberBannerPanosu';
import { SayfaKabugu } from './SayfaKabugu';
import { RehberYolKarti, YolHaritasiKarti, YolculukBasligi, YolculukIzgarasi } from './RehberYolculugu';
import { YolHaritasi } from './YolHaritasi';
import { RehberSonuclari } from './RehberSonuclari';
import { REHBERLER, KONULAR, konuEtiketi, type KonuId, type Rehber } from '../data/rehberler';
import { BOLUMLER } from '../data/bolumler';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import { kisisellestirilebilir, kisiyeGoreSirala, sadelestir } from '../lib/rehber-siralama.mjs';
import { gecmisiOku } from '../lib/rehber-gecmis.mjs';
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
const KullaniciAramaSonuclari = React.lazy(() =>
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
    {aciklama && <p className="-mt-1 text-xs leading-relaxed text-gray-600">{aciklama}</p>}
    {children}
  </section>
);

/* ------------------------------------------------------------------ merkez */

/*
  YOL HARİTASI VE STAJ YOLCULUĞU (12 Aralık 2026)

  İşveren rehberindeki "Stajyer nasıl alınır?" kartı ve beş adımın öğrenci
  karşılığı. Her slug MEVCUT bir öğrenci yazısı; yeni yazı ya da uydurma
  içerik yok. Adım adları ("Staj ara", "Sigorta"…) yalnız gezinme etiketi,
  başlık ve özet yazının kendisinden. Yazı veriden kalkarsa kartı
  çizilmiyor (bkz. render).

  Sıra öğrencinin yaşadığı sıra. Son dört adım zorunlu stajın sırası:
  belge → sigorta → defter → ücret. Belge olmadan sigorta, sigorta olmadan
  defter yürümüyor; sıra bilginin kendisi (tests/rehber-yolculugu).
*/
const YOL_HARITASI_SLUG = 'zorunlu-staj-rehberi';

/*
  KATEGORİ MENÜSÜ (19 Aralık 2026, kullanıcı tasarımı)

  Bannerın altında altı kategori. Her biri mevcut `?konu=` seçimini yapan
  gerçek bir bağlantı; "Tümü" varsayılan ekrana dönüyor. Etiketler
  kullanıcının istediği adlar, konu kimlikleri `KONULAR`'daki gibi. Yazısı
  olmayan konu çizilmiyor.
*/
const KATEGORI_MENUSU = [
  { id: 'tumu', etiket: 'Tümü', ikon: LayoutGrid },
  { id: 'staj', etiket: 'Staj', ikon: GraduationCap },
  { id: 'cv', etiket: 'CV ve Mülakat', ikon: FileText },
  { id: 'burs', etiket: 'Burs ve KYK', ikon: Layers },
  { id: 'yurtdisi', etiket: 'Yurt Dışı', ikon: Plane },
  { id: 'universite', etiket: 'Üniversite Hayatı', ikon: Landmark },
] as const;

const STAJ_ADIMLARI: {
  ad: string;
  slug: string;
  kisayol?: { etiket: string; yol: string; girisGerekli?: boolean };
}[] = [
  { ad: 'Staj ara', slug: 'staj-nasil-bulunur', kisayol: { etiket: 'Staj ilanları', yol: '/' } },
  { ad: 'CV hazırla', slug: 'staj-cv-nasil-yazilir', kisayol: { etiket: 'CV’ni düzenle', yol: '/cv', girisGerekli: true } },
  { ad: 'Belgeler', slug: 'staj-basvurusu-gerekli-belgeler' },
  { ad: 'Sigorta', slug: 'staj-sigortasi-kim-yapar' },
  { ad: 'Staj defteri', slug: 'staj-defteri-nasil-doldurulur' },
  { ad: 'Ücret', slug: 'staj-ucreti-nasil-hesaplanir', kisayol: { etiket: 'Ücret hesapla', yol: '/araclar/staj-ucreti-hesaplama' } },
];

/* Yol haritası ve adımlardaki yazılar konu bölümlerinde ikinci kez çizilmiyor. */
const YOLCULUK_SLUGLARI = new Set([YOL_HARITASI_SLUG, ...STAJ_ADIMLARI.map((a) => a.slug)]);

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
  const [sekme, setSekme] = React.useState<Sekme>(baslangicKonusu ?? (kisisel ? 'uygun' : 'tumu'));

  /*
    Profil sonradan gelebiliyor (oturum çözülünce). Sekme o anda "tumu"da
    kalırsa kişiselleştirme hiç görünmüyor; kullanıcı elle bir sekme
    seçtiyse ona dokunulmuyor. Adresten gelen konu da elle seçim sayılıyor
    — yoksa profil çözülür çözülmez "sana uygun" onun üstüne yazardı ve
    paylaşılan bağlantı yanlış listeyi açardı.
  */
  const [sekmeyeDokunuldu, setSekmeyeDokunuldu] = React.useState(Boolean(baslangicKonusu));
  React.useEffect(() => {
    if (!sekmeyeDokunuldu) setSekme(kisisel ? 'uygun' : 'tumu');
  }, [kisisel, sekmeyeDokunuldu]);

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
  const [gecmis, setGecmis] = React.useState<{ slug: string; zaman: number }[]>([]);

  React.useEffect(() => {
    setGecmis(gecmisiOku());
  }, []);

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

  const seciliOlanlar = React.useMemo(() => {
    if (kisisel) return (kisiyeGoreSirala(ogrenciRehberleri, ogrenci) as Rehber[]).slice(0, 6);
    const oneCikan = ogrenciRehberleri.filter((r) => r.oneCikan);
    return (oneCikan.length ? oneCikan : ogrenciRehberleri).slice(0, 6);
  }, [kisisel, ogrenci, ogrenciRehberleri]);

  /* Geçmiş yalnızca hâlâ var olan yazılara işaret ediyorsa gösteriliyor. */
  const devamEdilecekler = React.useMemo(
    () =>
      gecmis
        .map((k) => ogrenciRehberleri.find((r) => r.slug === k.slug))
        .filter((r): r is Rehber => Boolean(r))
        .slice(0, 3),
    [gecmis, ogrenciRehberleri]
  );

  const sekmeSec = (id: Sekme) => {
    setSekmeyeDokunuldu(true);
    setSekme(id);
    /* Seçim adrese de yazılıyor: yenileme ve paylaşılan bağlantı aynı
       listeyi açsın (bkz. `konuyuAdreseYaz`). */
    konuyuAdreseYaz(id);
    if (arama) onAramaTemizle?.();
  };

  /*
    Konuların sırası ve sayısı. Sayım seçili konuya BAKMIYOR; her konu
    kendi toplamını taşıyor ("Tümünü gör (14 rehber)").
  */
  /*
    "ŞİRKETLER İÇİN" ÖĞRENCİDE EN SONDA

    Konu öğrenciye de açık ama bu onun işi değil: sayıya göre dizilse
    öğrenci konularının ortasına düşerdi. Sıralamaya girmeden sona
    sabitleniyor. Şirket hesabında ASIL içerik olduğu için sabitleme yok.
  */
  const seritKonulari = React.useMemo(() => {
    const sonaSabit = (id: string) => (!sirketHesabi && id === 'isveren' ? 1 : 0);
    return doluKonular
      .map((k) => ({
        id: k.id as string,
        etiket: k.etiket,
        adet: konuKaynagi.filter((r) => r.konu === k.id).length,
      }))
      .sort(
        (a, b) =>
          sonaSabit(a.id) - sonaSabit(b.id) ||
          b.adet - a.adet ||
          a.etiket.localeCompare(b.etiket, 'tr')
      );
  }, [doluKonular, konuKaynagi, sirketHesabi]);

  /*
    BÖLÜM SIRASI VE BAŞLIKLARI — onaylanan tasarım

    Bölümler okurun yolculuğuna göre: önce başvuruya hazırlık, sonra burs,
    sonra staj süreci. Başlıklar konu adı değil, okurun yapacağı iş
    ("Başvuruya hazırlan"); konu adı "Tümünü gör" etiketinde duruyor.
  */
  const KONU_BOLUMU_SIRASI = ['cv', 'burs', 'staj', 'yurtdisi', 'universite', 'yurt', 'kariyer'];
  const KONU_BOLUMU_BASLIGI: Record<string, string> = {
    cv: 'Başvuruya hazırlan',
    burs: 'Burs ve KYK',
    staj: 'Staj sürecinde',
    yurtdisi: 'Yurtdışına açıl',
    universite: 'Üniversite hayatı',
    yurt: 'Yurt ve barınma',
    kariyer: 'İlk iş ve kariyer',
  };
  const KONU_BOLUMU_SATIRI = 3;
  const konuBolumleri = React.useMemo(() => {
    const sira = (id: string) => {
      const i = KONU_BOLUMU_SIRASI.indexOf(id);
      return i === -1 ? KONU_BOLUMU_SIRASI.length : i;
    };
    return [...seritKonulari]
      .sort((a, b) => sira(a.id) - sira(b.id))
      .map((k) => {
        /*
          Kaynak BİLEREK `ogrenciRehberleri`: varsayılan ekran öğrenci
          yolculuğuna göre dizili. "Şirketler için" konusunun bölümü boş
          kalıyor ve aşağıdaki `filter` onu düşürüyor — işveren yazıları
          konu SEÇİLİNCE geliyor. Yol haritası ve adım kartlarındaki
          yazılar kendi konularında ikinci kez çizilmiyor.
        */
        const hepsi = ogrenciRehberleri.filter((r) => r.konu === k.id && !YOLCULUK_SLUGLARI.has(r.slug));
        return {
          id: k.id,
          etiket: k.etiket,
          baslik: KONU_BOLUMU_BASLIGI[k.id] ?? k.etiket,
          toplam: k.adet,
          rehberler: hepsi.slice(0, KONU_BOLUMU_SATIRI),
          fazlasiVar: k.adet > KONU_BOLUMU_SATIRI,
        };
      })
      .filter((b) => b.rehberler.length > 0);
  }, [seritKonulari, ogrenciRehberleri]);

  /* "Tümünü gör": konunun listesi açılıyor ve göz sayfanın başına dönüyor. */
  const sekmelerRef = React.useRef<HTMLDivElement>(null);
  const tumunuGor = (id: Sekme) => {
    sekmeSec(id);
    sekmelerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* Konu listesinden ya da boş sonuçtan varsayılan ekrana dönüş. */
  const tumRehbereDon = () => {
    setSekmeyeDokunuldu(true);
    setSekme('tumu');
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
  const sirketRehberKarti = isverenKonusuAcik
    ? isverenGecisKarti(
        `/rehber?${KONU_PARAMETRESI}=isveren`,
        'Şirketler için rehber',
        'Stajyer nasıl alınır: sigorta, ücret, evrak',
        'rehber-sirketler-icin',
        () => tumunuGor('isveren'),
      )
    : null;

  const yolHaritasiYazisi = ogrenciRehberleri.find((r) => r.slug === YOL_HARITASI_SLUG);

  /* "Sana uygun": profile göre sıralananlar, yolculukta zaten olanlar hariç. */
  const sanaUygunlar = kisisel
    ? seciliOlanlar.filter((r) => !YOLCULUK_SLUGLARI.has(r.slug)).slice(0, KONU_BOLUMU_SATIRI)
    : [];

  const seciliKonu = !terim && sekme !== 'tumu' && sekme !== 'uygun' ? (sekme as KonuId) : null;

  return (
    <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} ustBosluk="pt-0 sm:pt-3">
      {/*
        İŞVEREN REHBERİYLE AYNI DÜZEN (12 Aralık 2026, kullanıcı isteği)

        Sayfa 3/6/3 liste iskeletindeydi: solda tek seçicili "Filtreler",
        ortada başlık kartı + konu şeridi + liste, sağda sayaçlar. Kullanıcı
        şirket tarafının rehberini gösterip "bunu da onun gibi yap" dedi.
        Şimdi tek sütun ve işverenle aynı sıra:
          1. Başlık + tek satır açıklama (h1 ön render edilen cümleyle aynı)
          2. Yol haritası: büyük öne çıkan kart (Zorunlu staj rehberi)
          3. Staj yolculuğu: altı numaralı adım, her biri MEVCUT bir yazı
          4. Kaldığın yerden devam et / Sana uygun (yalnız veri varsa)
          5. Konu bölümleri: her konuda üç kart + "Tümünü gör"
          6. Başka nereye bakabilirsin, rehber notu, şirketler için kartı
        Hiçbir yazı ulaşılamaz kalmıyor: her konunun "Tümünü gör"ü o
        konunun bütün yazılarını açıyor; arama 77 yazının hepsinde geziyor.
      */}
      <section aria-label="Rehberler" className="min-w-0 space-y-8">
        {sirketHesabi && sirketRehberKarti}

        {/*
          Başlık ve açıklama görünür alandan kalktı (19 Aralık 2026,
          kullanıcı tasarımı): yerini dönüşümlü pano aldı. h1 ekran okuyucu
          ve arama motoru için yerinde, ön render edilen cümleyle aynı.
          Arama üst çubukta ("Rehberlerde ara").
        */}
        <h1 className="sr-only">Öğrenci rehberleri, tek listede.</h1>
        <div className="space-y-4 pt-4 sm:pt-0">
          <RehberBannerPanosu onNavigate={onNavigate} />
          <nav ref={sekmelerRef} aria-label="Rehber kategorileri" className="scroll-mt-20">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6">
              {KATEGORI_MENUSU.filter((k) => k.id === 'tumu' || doluKonular.some((d) => d.id === k.id)).map(
                ({ id, etiket, ikon: Ikon }) => {
                  const aktif = id === 'tumu' ? !seciliKonu && !terim : seciliKonu === id;
                  const adres = id === 'tumu' ? '/rehber' : `/rehber?${KONU_PARAMETRESI}=${id}`;
                  return (
                    <li key={id} className="shrink-0">
                      <a
                        href={adres}
                        aria-current={aktif ? 'page' : undefined}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          if (id === 'tumu') tumRehbereDon();
                          else tumunuGor(id as Sekme);
                        }}
                        className={`flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          aktif
                            ? 'border-blue-200 bg-blue-50 text-blue-700'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:text-blue-700'
                        }`}
                      >
                        <Ikon aria-hidden className="h-4.5 w-4.5 text-blue-600" />
                        {etiket}
                      </a>
                    </li>
                  );
                },
              )}
            </ul>
          </nav>
        </div>

        {veriDurumu === 'hata' && (
          <p className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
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
          <section className="space-y-3 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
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
        ) : seciliKonu ? (
          /* --------------------------------------------- tek konunun tamamı */
          /*
            19 Aralık 2026 (kullanıcı: "başlıklara tıklayınca boşluk oluşuyor"):
            "← Tüm rehberler" düğmesi ve iki satırlık başlık kalktı; dönüş
            üstteki menünün "Tümü"sünde. Başlık menüdeki adla tek satır, kartlar
            menünün hemen altında.
          */
          <section aria-labelledby="rehber-konu" className="-mt-4 space-y-3">
            <h2 id="rehber-konu" className="text-sm font-semibold text-gray-600">
              <span className="font-extrabold text-gray-900">
                {KATEGORI_MENUSU.find((k) => k.id === seciliKonu)?.etiket ?? konuEtiketi(seciliKonu)}
              </span>
              {' · '}
              {sonuclar.length} rehber
            </h2>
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
            <YolculukIzgarasi>
              {sonuclar.map((r) => (
                <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
              ))}
            </YolculukIzgarasi>
          </section>
        ) : (
          <>
            {/* ------------------------------------------------ yol haritası */}
            {yolHaritasiYazisi && (
              <YolHaritasiKarti rehber={yolHaritasiYazisi} rozet="Yol haritası" onNavigate={onNavigate} />
            )}

            {/* ------------------------------------------- altı adımlık yolculuk */}
            <section aria-labelledby="rehber-yolculuk" className="space-y-3">
              <YolculukBasligi
                id="rehber-yolculuk"
                baslik="Staj yolculuğu"
                aciklama="Staj aramadan staj sonuna; her adım bir rehber."
              />
              <YolculukIzgarasi sirali>
                {STAJ_ADIMLARI.map((adim, i) => {
                  const yazi = ogrenciRehberleri.find((r) => r.slug === adim.slug);
                  if (!yazi) return null;
                  /* CV kısayolu yalnız oturum açık öğrencide: ziyaretçiyi giriş duvarına götürmesin. */
                  const kisayol = adim.kisayol && (!adim.kisayol.girisGerekli || ogrenci?.id) ? adim.kisayol : undefined;
                  return (
                    <RehberYolKarti
                      key={adim.slug}
                      {...kartOzellikleri(yazi)}
                      adim={{ no: i + 1, ad: adim.ad }}
                      kisayol={kisayol}
                    />
                  );
                })}
              </YolculukIzgarasi>
            </section>

            {devamEdilecekler.length > 0 && (
              <section aria-labelledby="rehber-devam" className="space-y-3">
                <YolculukBasligi id="rehber-devam" baslik="Kaldığın yerden devam et" />
                <YolculukIzgarasi>
                  {devamEdilecekler.map((r) => (
                    <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} ustEtiket={konuEtiketi(r.konu)} />
                  ))}
                </YolculukIzgarasi>
              </section>
            )}

            {/*
              SANA UYGUN — yalnız profilde sıralamaya yetecek veri varsa.
              Yanlış bir kişiselleştirme iddiası hiç kişiselleştirmemekten
              kötü; veri yoksa bölüm hiç çizilmiyor.
            */}
            {sanaUygunlar.length > 0 && (
              <section aria-labelledby="rehber-sana-uygun" className="space-y-3">
                <YolculukBasligi
                  id="rehber-sana-uygun"
                  baslik="Sana uygun"
                  aciklama="Profiline göre sıralandı."
                />
                <YolculukIzgarasi>
                  {sanaUygunlar.map((r) => (
                    <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} ustEtiket={konuEtiketi(r.konu)} />
                  ))}
                </YolculukIzgarasi>
              </section>
            )}

            {/* ------------------------------------------------ konu bölümleri */}
            {konuBolumleri.map((b) => (
              <section key={b.id} aria-labelledby={`rehber-konu-${b.id}`} className="space-y-3">
                <YolculukBasligi
                  id={`rehber-konu-${b.id}`}
                  baslik={b.baslik}
                  aciklama={`${b.etiket} · ${b.toplam} rehber`}
                  sag={
                    b.fazlasiVar ? (
                      <a
                        href={`/rehber?${KONU_PARAMETRESI}=${b.id}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          tumunuGor(b.id as Sekme);
                        }}
                        aria-label={`${b.etiket}: tümünü gör (${b.toplam} rehber)`}
                        className="-mr-1 inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-0.5 px-1 text-sm font-bold text-blue-700 hover:text-blue-800"
                      >
                        Tümünü gör
                        <ChevronRight aria-hidden className="h-4 w-4" />
                      </a>
                    ) : undefined
                  }
                />
                <YolculukIzgarasi>
                  {b.rehberler.map((r) => (
                    <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
                  ))}
                </YolculukIzgarasi>
              </section>
            ))}
          </>
        )}

        <YolHaritasi onNavigate={onNavigate} ogrenci={ogrenci} />

        {/*
          Rehber notu ve sayaçlar sağ sütundaydı; sütun kalkınca tek kartta
          sayfanın sonuna indi. Söylediği şey değişmedi.
        */}
        <aside className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-3 sm:items-center">
          <div className="grid grid-cols-3 gap-2 sm:col-span-1">
            {[
              { etiket: 'Rehber', deger: ogrenciRehberleri.length },
              { etiket: 'Konu', deger: doluKonular.length },
              { etiket: 'Bölüm', deger: BOLUMLER.length },
            ].map((kutu) => (
              <div key={kutu.etiket} className="min-w-0 text-center">
                <p className="text-2xl font-black leading-none tabular-nums text-gray-900">{kutu.deger}</p>
                <p className="mt-1 truncate text-[11px] font-semibold text-gray-500">{kutu.etiket}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              Rehberler nasıl yazılıyor
            </span>
            <p className="text-sm leading-relaxed text-gray-600">
              Rehberlerde yıldan yıla değişen oran ve tutarlar{' '}
              <strong className="text-gray-900">yazılmıyor</strong>; mekanizma anlatılıp güncel
              rakam için resmî kaynağa yönlendiriliyor. Eksik veya hatalı gördüğün bir şey olursa
              bize yaz.
            </p>
          </div>
        </aside>

        {!sirketHesabi && sirketRehberKarti}
      </section>
    </SayfaKabugu>
  );
};

export { RehberKarti } from './RehberKartlari';
