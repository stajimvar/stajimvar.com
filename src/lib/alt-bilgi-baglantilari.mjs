import { UYE_GIRISI_ACIK } from './acik-site.mjs';
/*
   ALT BİLGİ BAĞLANTILARI — tek kaynak (29 Aralık 2026)

   Hem Footer.tsx hem ön render edilmiş HTML'in alt bilgisi
   (lib/seo/sayfa-html.mjs) buradan okuyor; ikisi ayrı yazılırsa ad ya da
   adres zamanla ayrışıyor.

   Adresler 20 Ekim 2026'da uygulamanın rota tanımlarıyla ve canlı
   sitedeki yanıtla karşılaştırıldı:
   - Şehir sayfası yalnız İstanbul'da var (lib/seo/sehir-sayfalari.mjs,
     liste bilerek kapalı). Ankara, İzmir, Kocaeli, Manisa ve Tekirdağ
     404 veriyordu; çıkarıldı. Yeni şehir açılınca buraya eklenir.
   - KVKK metninin adresi /kvkk değil /kvkk-aydinlatma-metni
     (lib/yasal-rotalar.ts).
   - Eski alt bilgideki bağlantılar korunuyor: büyük işverenlerde staj,
     kariyer merkezleri, şirketini sahiplen, ilan kuralları, ilan bildir
     ve çerez tercihleri düğmesi.

   Etiketler kısa: altı sütunda her bağlantı tek satıra sığmalı. Yeni
   bağlantı eklerken en uzun etiketi ("TEV Yükseköğretim Bursu") aşma.
*/

/** @typedef {{ label: string, href: string, highlight?: boolean }} AltBilgiBaglantisi */

/**
 * `highlight`: sütunun mavi son bağlantısı; geniş ekranda hepsi aynı hizada bitiyor.
 * @type {{ title: string, links: AltBilgiBaglantisi[] }[]}
 */
export const ALT_BILGI_SUTUNLARI = [
  {
    title: "Staj İlanları",
    links: [
      { label: "İstanbul staj ilanları", href: "/staj-ilanlari/istanbul" },
      { label: "Zorunlu staj", href: "/rehber/zorunlu-staj-rehberi" },
      { label: "Gönüllü staj", href: "/rehber/gonullu-staj-rehberi" },
      { label: "Uzaktan staj", href: "/rehber/uzaktan-staj-kabul-edilir-mi" },
      { label: "Yurt dışında staj", href: "/rehber/yurtdisinda-staj" },
      { label: "Erasmus+ staj", href: "/rehber/erasmus-staj-hareketliligi" },
      { label: "IAESTE ile staj", href: "/rehber/iaeste-ile-yurtdisinda-staj" },
      { label: "Açık ilanların tamamı", href: "/staj-ilanlari/sayfa/1" },
      { label: "Tüm staj ilanları", href: "/staj-ilanlari", highlight: true },
    ],
  },
  {
    title: "Bölüme Göre Staj",
    links: [
      { label: "Yazılım Mühendisliği", href: "/bolum/yazilim-muhendisligi" },
      { label: "Bilgisayar Mühendisliği", href: "/bolum/bilgisayar-muhendisligi" },
      { label: "Bilgisayar Programcılığı", href: "/bolum/bilgisayar-programciligi" },
      { label: "Elektrik-Elektronik", href: "/bolum/elektrik-elektronik-muhendisligi" },
      { label: "Makine Mühendisliği", href: "/bolum/makine-muhendisligi" },
      { label: "Endüstri Mühendisliği", href: "/bolum/endustri-muhendisligi" },
      { label: "İnşaat Mühendisliği", href: "/bolum/insaat-muhendisligi" },
      { label: "İşletme", href: "/bolum/isletme" },
      { label: "İktisat", href: "/bolum/iktisat" },
      { label: "Grafik Tasarım", href: "/bolum/grafik-tasarim" },
      { label: "Tüm bölümler", href: "/bolumler", highlight: true },
    ],
  },
  {
    title: "Öğrenci Rehberi",
    links: [
      { label: "Staj nasıl bulunur?", href: "/rehber/staj-nasil-bulunur" },
      { label: "ATS uyumlu CV", href: "/rehber/ats-uyumlu-cv" },
      { label: "Staj CV'si yazma", href: "/rehber/staj-cv-nasil-yazilir" },
      { label: "Staj mülakatına hazırlık", href: "/rehber/staj-mulakati" },
      { label: "Staj başvuru e-postası", href: "/rehber/staj-basvuru-epostasi" },
      { label: "Staj defteri doldurma", href: "/rehber/staj-defteri-nasil-doldurulur" },
      { label: "Staj sigortası", href: "/rehber/staj-sigortasi-kim-yapar" },
      { label: "KYK burs ve kredi", href: "/rehber/kyk-burs-ve-kredi" },
      { label: "Staj ücreti hesabı", href: "/rehber/staj-ucreti-nasil-hesaplanir" },
      { label: "Tüm rehberler", href: "/rehber", highlight: true },
    ],
  },
  {
    title: "Fırsatlar ve Araçlar",
    links: [
      { label: "KYK Öğrenim Bursu", href: "/firsatlar/kyk-ogrenim-bursu" },
      { label: "İBB Öğrenci Bursu", href: "/firsatlar/ibb-ogrenci-bursu" },
      { label: "TEV Yükseköğretim Bursu", href: "/firsatlar/tev-yuksekogretim-bursu" },
      { label: "Erasmus+ Hareketlilik", href: "/firsatlar/erasmus-plus-hareketlilik" },
      { label: "TEKNOFEST Yarışmaları", href: "/firsatlar/teknofest-yarismalari" },
      { label: "Büyük işverenlerde staj", href: "/staj-programlari" },
      { label: "Kariyer merkezleri", href: "/universite-kariyer-merkezleri" },
      { label: "Staj ücreti hesaplama", href: "/araclar/staj-ucreti-hesaplama" },
      { label: "Tüm hesaplama araçları", href: "/araclar" },
      { label: "Tüm fırsatlar", href: "/firsatlar", highlight: true },
    ],
  },
  {
    title: "İşverenler İçin",
    links: [
      ...(UYE_GIRISI_ACIK ? [{ label: "Şirketini sahiplen", href: "/isveren/ilan-ver" }] : []),
      { label: "Stajyer nasıl alınır?", href: "/stajyer-nasil-alinir" },
      { label: "İyi ilan nasıl yazılır?", href: "/rehber/iyi-staj-ilani-nasil-yazilir" },
      { label: "İşverenin yükümlülükleri", href: "/rehber/zorunlu-staj-isverenin-yukumlulukleri" },
      { label: "Başvuru değerlendirme", href: "/rehber/staj-basvurularini-degerlendirme" },
      { label: "Stajyerin ilk günü", href: "/rehber/stajyerin-ilk-gunu-oryantasyon" },
      { label: "İlan kuralları", href: "/ilan-kurallari" },
      { label: "Ücretsiz ilan ver", href: "/isveren", highlight: true },
    ],
  },
  {
    title: "StajımVar",
    links: [
      { label: "Hakkımızda", href: "/hakkimizda" },
      { label: "İletişim", href: "/iletisim" },
      { label: "Güven Merkezi", href: "/guvenlik" },
      { label: "İlan bildir", href: "/ilan-bildir" },
      { label: "Staj ilanları raporu", href: "/staj-raporu" },
      { label: "Kampüs elçisi ol", href: "/kampus-elcisi" },
      { label: "Kariyer merkezleri için", href: "/kariyer-merkezleri-icin" },
    ],
  },
];

/**
 * En alttaki satır. "Çerez tercihleri" bağlantı değil düğme; Footer.tsx ekliyor.
 * @type {AltBilgiBaglantisi[]}
 */
export const ALT_BILGI_YASAL = [
  { label: "Gizlilik Politikası", href: "/gizlilik" },
  { label: "KVKK Aydınlatma Metni", href: "/kvkk-aydinlatma-metni" },
  { label: "Çerez Politikası", href: "/cerez-politikasi" },
  { label: "Kullanım Koşulları", href: "/kullanim-kosullari" },
  { label: "Hesap silme", href: "/hesap-silme" },
];
