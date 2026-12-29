import { ProfilMenusu } from './ProfilYanParcalari';
import { ProfilUygunIlanlar } from './ProfilUygunIlanlar';
import { ProfildeTopluluk } from './ProfildeTopluluk';
import { GENEL_BASLIK, profilSekmeBasligi } from '../../lib/sekme-basligi.mjs';
import type { InternshipListing, StudentProfile } from '../../types';
import { ZiyaretciYanSutun } from './ZiyaretciYanSutun';
import { oturumIziVar } from '../../lib/ertelenen-istemci.mjs';
import { Image as ImageIcon, Info, SquarePen } from 'lucide-react';
import { ProfilHakkindaIcerigi, ProfilSayfaSonu } from './ProfilYanParcalari';
import { adYazimi } from '../../lib/ad';
import { SM_SORGUSU, useGenisEkran } from './useGenisEkran';
import { ProfilYapiskanCubuk } from './ProfilYapiskanCubuk';
import { TamEkranKatman } from './TamEkranKatman';
import { YaziPaylasimKutusu } from './YaziPaylasimKutusu';
import { ProfilPaylasimListesi } from './ProfilPaylasimListesi';
import React from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { SayfaKabugu } from '../SayfaKabugu';
import { SAYFA_GENISLIGI } from '../../lib/duzen';
import { BIRINCIL_EYLEM, ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SosyalHata,
  gorunenYetenekleriKaydet,
  kendiSosyalProfiliGetir,
  oneCikanPaylasimiKaydet,
  paylasimiAlanaAc,
  paylasimlariGetir,
  profilFotografiKaldir,
  profilKapagiKaldir,
  profilVitriniGetir,
  sosyalKullaniciAdiCoz,
  sosyalOkullariniGetir,
  sosyalProfilGorunurluguAyarla,
  sosyalProfilKimligiGetir,
  sosyalProfiliGetir,
  sosyalProfilimiTamamla,
  sosyalSayaclariGetir,
  type ProfilVitrini,
  type SosyalPaylasim,
  type SosyalProfil,
  type SosyalSayaclar,
} from '../../lib/queries/sosyal';
import { profilFotografi } from '../../lib/profil-fotografi';
import { kullaniciAdiNormalize, profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { ogrenciKimligiGorunurMu } from '../../lib/sosyal-profil-kimligi.mjs';
import { BolumTalebi, type TalepKipi } from './BolumTalebi';
import { PaylasimIzgarasi } from './PaylasimIzgarasi';
import { PaylasimOlustur } from './PaylasimOlustur';
import type { ProfilAyarMenusuProps } from './ProfilAyarMenusu';
import { FotografKimligi } from '../profil/FotografKimligi';
import { ProfilFotografi } from './ProfilFotografi';
import { ProfilFotografiYukleme } from './ProfilFotografiYukleme';
import { KapakFotografi } from './KapakFotografi';
import { KapakFotografiYukleme } from './KapakFotografiYukleme';
import { SahipListesi } from './SahipListesi';
import { SosyalProfilDuzenleme } from './SosyalProfilDuzenleme';
import { SosyalProfilGorunumu } from './SosyalProfilGorunumu';
import { ProfilSayfaDuzeni, SutunYerTutucu } from './ProfilSayfaDuzeni';
import { AgimYanSutun } from './AgimYanSutun';
/*
  Şirket sayfası GECİKMELİ: ilan yardımcılarını ve şirket veri katmanını
  çekiyor; öğrenci profilini açan herkesin indirmesi gerekmiyor. Parça
  yalnız ziyaret edilen satırın `sirket_id`si doluysa iniyor.
*/
const SirketSayfasi = React.lazy(() =>
  import('../../sirket/SirketSayfasi').then((m) => ({ default: m.SirketSayfasi })),
);

/**
 * SOSYAL PROFİL ROTASI — VERİ YÜKLEME VE YETKİ
 *
 * Bu bileşen görünüm çizmiyor, DURUM belirliyor: kim bakıyor, veri geldi
 * mi, sahibi mi. Ziyaretçi sunumu `SosyalProfilGorunumu` içinde, sahibin
 * birleşik ekrandaki portfolyosu ise sade ızgara; sayaçları ve eylemleri
 * `PortfolyoSatiri` nesnesiyle çevreleyen ekranın sol sütununa gidiyor.
 * Sınır bilerek buradan geçiyor; yetki dalları tek dosyada.
 *
 * İKİ KİP, TEK DOSYA
 * ------------------
 * Ayrı adreste (`/profil`, `/profil/<kullaniciadi>`) sayfa; birleşik
 * ekranın (`/cv`) sağ sütununda panel. Ayrımı `gomulu` prop'u yapıyor ve
 * gerekçesi orada yazılı: ikinci bir kopya, sahibe özel dalların iki
 * yerde tutulması demek olurdu.
 *
 * ROTADAKİ KULLANICI ADINA GÜVENİLMİYOR
 * -------------------------------------
 * Sorgu `profile_id = auth.uid()` ile yapılıyor; adresteki ad yalnız
 * KARŞILAŞTIRMADA kullanılıyor. Kullanıcı adıyla sorgulasaydık, adres
 * çubuğuna başkasının adını yazan kişi "böyle bir profil var mı"
 * sorusunun cevabını sorgunun boş dönüp dönmemesinden okurdu.
 *
 * VAR/YOK AYRIMI SIZMIYOR
 * -----------------------
 * Başkasının adına gidildiğinde tek bir güvenli ekran çıkıyor ve bu ekran
 * hedefe göre HİÇ DEĞİŞMİYOR — var olmayan bir ad da, var olan bir
 * başkasının adı da aynı cümleyi gösteriyor. İkisi farklı olsaydı adres
 * çubuğu bir kullanıcı adı sözlüğüne dönerdi.
 *
 * DÖRT DURUMUN DÖRDÜ DE ÇİZİLİYOR
 * -------------------------------
 *   yükleniyor   iskelet
 *   boş          dürüst boş ızgara; satır hiç yoksa "hazırlanamadı" kutusu
 *   hata         "alınamadı" + yeniden dene; boş listeyle karıştırılmıyor
 *   yetkisiz     oturum yoksa giriş kapısı, başkasının adıysa güvenli ekran
 */

type Durum = 'yukleniyor' | 'hazir' | 'hata';
/*
  Üçüncü bir 'arsiv' görünümü VARDI ve kaldırıldı: paylaşım oluşturma
  akışı olmadığı için arşiv asla dolamıyor, yani o görünüm her zaman boş
  bir ekrandı.

  ARTIK ÜÇ YENİ GÖRÜNÜM VAR: 20260925010000 sahibin kendi arşivini
  okumasını açtı ve `archived_at` kolonu zaten yazılabilirdi — "Profilde
  yeniden göster" gerçek bir eylem, ekran da artık dolu olabiliyor. Beğeni
  ve kayıt listeleri de aynı şekilde: beğen/kaydet düğmeleri paylaşımın
  ayrıntı katmanında çalışıyor.

  Üçü de `if (!sahibiMi) return <GuvenliEkran/>` satırından SONRA
  çiziliyor; ziyaretçi bu koda hiç ulaşmıyor.
*/
/*
  'duzenle' GÖRÜNÜMÜ KALDIRILDI

  Sosyal alanların düzenlenmesi sağ sütunda AYRI bir ekran açıyordu ve
  dişli menüsünden giriliyordu. Aynı kullanıcının öğrenci alanları
  (okul, CV, program, beceri, dil, proje) ise `/cv` ekranının kendi
  düzenleme dalındaydı: tek bir profili düzenlemek için iki ayrı ekran
  ve iki ayrı giriş vardı. İkisi artık aynı düzenleme ekranında, iki
  ayrı bölüm olarak duruyor (`gomuluKip="duzenleme"`), dolayısıyla
  buradaki görünüm durumuna gerek kalmadı. Bırakılsaydı aynı formun
  ikinci bir çizim yolu olurdu.
*/
type Gorunum =
  | 'profil'
  | 'paylasimOlustur'
  | 'fotograf'
  /* Kapak yükleme — fotoğraf ekranının kardeşi, aynı katmanda açılıyor. */
  | 'kapak'
  /*
    Bölüm/alan talebi AYRI bir görünüm, formun içinde bir blok değil:
    `BolumTalebi` kendi `<form>`unu taşıyor ve düzenleme bölümünün formu
    da kendi `<form>`u — iç içe form geçersiz HTML olurdu ve tarayıcı
    içteki gönderimi dıştakine bağlardı.
  */
  | 'talep'
  | 'begendiklerim'
  | 'kaydedilenler'
  | 'arsiv';

interface SayfaProps {
  /** `/profil` için null, `/profil/:kullaniciadi` için adresteki ad. */
  rotaKullaniciAdi: string | null;
  kullaniciId: string | null;
  /** Oturum okunmadan "giriş yapmamış" kararı verilmiyor. */
  oturumHazir: boolean;
  /** `degistir` geçmişe kayıt eklemeden adresi değiştiriyor; bkz. App.tsx. */
  onNavigate: (yol: string, secenek?: { degistir?: boolean }) => void;
  onGirisGerekli?: () => void;
  /** Bakan öğrencinin kaydı ve App'in zaten okuduğu katalog: "Sana uygun ilanlar". Öğrenci değilse null. */
  bakanKaydi?: StudentProfile | null;
  katalogIlanlari?: InternshipListing[];
  /**
   * GÖMÜLÜ KİP — BİRLEŞİK EKRANIN (`/cv`) SAĞ SÜTUNU
   *
   * Sahibin sosyal portfolyosu artık kendi adresinde değil, profil/CV
   * ekranının sağında duruyor. Bu bileşenin İKİNCİ BİR KOPYASI
   * yazılmadı: veri yükleme, dört durum, sahiplik kararı ve sahibe özel
   * bütün alt ekranlar (paylaşım oluşturma, fotoğraf, düzenleme,
   * Beğendiklerim / Kaydedilenler / Arşiv) burada zaten kurulu. İki
   * kopya olsaydı biri değiştiğinde öteki geride kalır ve sahibe özel
   * bir ekran yanlış dalda çizilebilirdi — yetki hatası, biçim hatası
   * değil.
   *
   * Gömülü kipte DEĞİŞEN üç şey var:
   *   1. Sayfa kabuğu yok — çevreleyen ekran kendi `main`ini çiziyor.
   *   2. Sahip görünümü `SosyalProfilGorunumu` yerine sade ızgara:
   *      kimlik alanları (fotoğraf, ad, alan, biyografi) sol sütundaki
   *      profil kartında zaten duruyor; sayaçlar ile "Paylaş" ve dişli
   *      de o karta gidiyor (`onPortfolyoSatiri`), sağ sütun doğrudan
   *      ızgarayla başlıyor.
   *   3. Adreste kullanıcı adı YOK. Sahiplik zaten adresten değil,
   *      `profile_id = auth.uid()` karşılaştırmasından okunuyordu;
   *      gömülü kipte adres karşılaştırması tamamen düşüyor.
   */
  gomulu?: boolean;
  /**
   * GÖMÜLÜ KİPİN İKİ YÜZÜ
   *
   * `/cv` ekranının iki hâli var: ana görünüm ve düzenleme. Sağ sütunda
   * ana görünümde PORTFOLYO duruyor (sayaçlar, dişli, ızgara), düzenleme
   * dalında ise profilin SOSYAL yarısının formu.
   *
   * İkisi aynı bileşenden çiziliyor çünkü ikisi de aynı satırı okuyor
   * (`kendiSosyalProfiliGetir`) ve aynı sahiplik kararına tabi. Ayrı bir
   * bileşen yazsaydık yükleme, hata ve "satır gelmedi" dallarının ikinci
   * bir kopyası olurdu — yetki dalının kopyalanması bir biçim hatası
   * değil, güvenlik hatası.
   *
   * Aynı anda yalnız biri ağaçta: `/cv` düzenlemeye geçerken portfolyoyu
   * söküyor. Bu yüzden düzenleme kipinde sayaç ve paylaşım sorguları hiç
   * atılmıyor — çizilmeyecek bir sayı için istek atmak olurdu.
   */
  gomuluKip?: 'portfolyo' | 'duzenleme';
  /**
   * DÜZENLEME KİPİNİN HANGİ PARÇASI (6 Ekim 2026, sade "Profilini düzenle")
   *
   *   'tumu'     fotoğraf + kapak + sosyal alanlar (önceki davranış)
   *   'fotograf' yalnız üstteki fotoğraf kartı: fotoğraf, ad, "Fotoğrafı
   *              değiştir"; yükleme ekranı aynı kartın yerinde açılıyor
   *   'sosyal'   kapak + kullanıcı adı, görünen ad, biyografi — fotoğraf YOK
   *
   * Fotoğraf sayfada yalnız BİR KEZ düzenleniyor (üstteki kart); kapak ve
   * sosyal alanlar kendi "Sosyal profil" satırında, her bölümün altında
   * tekrarlanmıyor. İki parça aynı sahiplik ve yükleme dallarından geçiyor.
   */
  duzenlemeParcasi?: 'tumu' | 'fotograf' | 'sosyal';
  /** 'fotograf' parçasında kartta yazan ad (öğrencinin adı). Verilmezse sosyal görünen ad. */
  fotografKartiAdi?: string;
  /**
   * Fotoğraf kartındaki eylemlerin sonuna eklenen öğe (11 Ekim 2026):
   * "Profilini düzenle" ekranı buraya "Profili görüntüle"yi koyuyor —
   * çıkış sorusu o ekranda, kart App'te kuruluyor.
   */
  fotografKartiEk?: React.ReactNode;
  /**
   * ÖĞRENCİ KAYDINDAKİ ESKİ FOTOĞRAF — YALNIZ YEDEK
   *
   * Kullanıcının tek fotoğrafı var ve kaynağı `social_profiles.avatar_path`.
   * `student_profiles.avatar_url` ise eskiden sol sütundaki kamera
   * düğmesinden yazılıyordu; o düğme kalktı ama kolon SİLİNMEDİ. Yolu
   * olmayan kullanıcı bu adrese düşüyor, yani değişiklikle kimse
   * fotoğrafsız kalmıyor. Karar `profilFotografi` içinde, tek yerde.
   *
   * YALNIZ SAHİBİN KENDİ EKRANINDA DOLU: ziyaretçi dalına geçilmiyor,
   * çünkü başkasının `student_profiles` satırı bu ekrandan okunmuyor.
   */
  ogrenciAvatarAdresi?: string | null;
  /**
   * Sosyal satırdaki fotoğraf yolunu ÇEVRELEYEN EKRANA bildiriyor.
   *
   * `/cv` ekranının sol sütunundaki kimlik kartı da aynı fotoğrafı
   * çiziyor ve tek kaynak `avatar_path`. Kart kendi sorgusunu atsaydı
   * aynı satır aynı ekranda iki kez okunur, ikisi ayrı zamanlarda
   * tazelenir ve yeni yüklenen fotoğraf bir yerde eski kalırdı.
   *
   * Yalnız gömülü kipte veriliyor; ziyaretçi görünümünde çağrılmıyor.
   */
  onAvatarYolu?: (yol: string | null) => void;
  /**
   * SAHİBİN PORTFOLYO SATIRINI ÇEVRELEYEN EKRANA VERİYOR
   *
   * Sayaçlar, "Paylaş" ve dişli menüsü birleşik ekranda sağ sütunun
   * üstünde duruyordu; artık sol sütundaki kimlik kartının içinde
   * çiziliyorlar. Kalıp `onAvatarYolu` ile aynı: veri ve eylemler yine
   * BURADA doğuyor, ikinci bir sorgu yolu ya da ikinci bir sahiplik dalı
   * yazılmadı. Kart yalnız verilen nesneyi çiziyor.
   *
   * Üç değer, üç anlam:
   *   `undefined`  satır henüz okunmadı (kart iskelet çiziyor)
   *   `null`       satır gelmedi ya da sahibi değil — kart ne sayı ne
   *                eylem çiziyor; sağ sütundaki hata kutusu duruyor
   *   nesne        sahip, satır hazır
   *
   * Yalnız gömülü portfolyo kipinde çağrılıyor; düzenleme kipinde ve
   * ziyaretçi görünümünde hiç.
   */
  onPortfolyoSatiri?: (satir: PortfolyoSatiri | null | undefined) => void;
}

/**
 * SAHİBİN PORTFOLYO SATIRI — SOL SÜTUNA GİDEN VERİ + EYLEM
 *
 * NEDEN HAZIR BİR DÜĞÜM (ReactNode) DEĞİL
 * ---------------------------------------
 * Kimlik kartı beş sayacı tek şeritte, tek tipografiyle çiziyor (üç
 * öğrenci sayacı + paylaşım + bağlantı). Sosyal sayaçlar buradan hazır
 * bir düğüm olarak gitseydi kartın içinde ikinci bir sayaç biçimi
 * yaşar, "Paylaş" ile dişli için de ayrı bir yuva gerekirdi: biçim iki
 * yere dağılırdı. Veri gidince biçim tek yerde (kartta), yetki tek
 * yerde (burada, `sahibiMi` kapısının arkasında).
 *
 * "PAYLAŞ" EYLEMİ VARSA DÜĞME VAR
 * -------------------------------
 * `sosyal_paylasim_baslat` (20260924030000) taslağı ancak `yayinda_mi`
 * VE `sector_id is not null` iken açıyor. İki koşul da burada ölçülüyor
 * ve sağlanmıyorsa `onPaylasimOlustur` nesneye HİÇ konmuyor — kart
 * "çizeyim mi" diye ikinci kez bakmıyor, eylemi olmayan düğmeyi çizmiyor.
 * Eksikliğin sebebi sağ sütunda yazıyor (`paylasimEngeli`).
 *
 * DİŞLİ MENÜSÜNÜN SATIRLARI DEĞİŞMEDİ
 * -----------------------------------
 * `menu` doğrudan `ProfilAyarMenusu`nun props'u; `Pick` ile yalnız
 * portfolyoya ait satırlar geçiyor. Düzenleme ve fotoğraf satırları bu
 * tipe giremiyor — onlar düzenleme ekranında, ikinci kapı açılmıyor.
 */
export interface PortfolyoSatiri {
  /**
   * Kartın ad satırının altına `@ad` olarak iniyor. Sunucudan gelen
   * satırda ad henüz seçilmemiş olabilir (`null`); o zaman kart satırı
   * HİÇ çizmiyor — uydurma ya da yer tutucu ad yok. Sayaçlarla aynı
   * nesnede gidiyor ki kart ikinci bir profil sorgusu açmasın.
   */
  kullaniciAdi: string | null;
  /*
    SAHİBİN KİMLİĞİ VE ALANI — `/cv` sağ sütunu için (X sayfa düzeni,
    24 Eylül 2026). Sağ sütunun bağlantı önerileri BAKAN kişi için:
    `/cv`de bakan sahibin kendisi. İkisi bu nesneyle gidiyor çünkü satırı
    zaten bu panel okuyor; kart ya da sayfa kimliği başka bir yerden
    tahmin etmiyor.
  */
  profilId: string | null;
  sektorId: string | null;
  /** Kişi önerileri mesleki alanı bölümden buluyor. */
  bolumId: string | null;
  /*
    KAPAK, BİYOGRAFİ VE KATILMA TARİHİ — AYNI NESNEDE

    `/cv`nin kimlik kartı üçünü de çiziyor ve üçü de bu panelin
    zaten okuduğu satırda. Ayrı bir `onKapakYolu` kanalı açılmadı:
    avatar yolu (`onAvatarYolu`) App'e çıkıyor çünkü üst çubuk da onu
    çiziyor; bu üçünü kartın dışında çizen yer yok, App'e bir state daha
    eklemek yalnız taşıma yükü olurdu. Nesne `undefined`ken kart kapak
    iskeleti çiziyor; `null` (satır gelmedi) iken nötr bant.

    Düzenlemede yeni kapak yüklenince bu nesne o an güncellenmiyor —
    düzenleme kipinde panel bu effect'i çalıştırmıyor. Gerek de yok:
    `/cv` düzenlemeden dönerken portfolyo panelini yeniden kuruyor ve
    satır sunucudan tazeleniyor.
  */
  /** `social_profiles.biyografi`; boşsa kart paragrafı çizmiyor. */
  biyografi: string | null;
  /** `social_profiles.kapak_path` — adres değil YOL; `KapakFotografi` indiriyor. */
  kapakFotografiYolu: string | null;
  /** `social_profiles.created_at` (ISO); null ise katılma satırı yok. */
  katilmaAni: string | null;
  /** Resmî ya da şirket hesabı değil; şirket izni ayarı yalnız öğrencide. */
  ogrenciMi: boolean;
  /** Profilde görünen yetenekler; `null` okunamadı. */
  yetenekler: string[] | null;
  /** Yazma iyimser; hata olursa seçim geri alınıp fırlatılıyor. */
  onYeteneklerKaydet: (yetenekler: string[]) => Promise<void>;
  sayaclar: SosyalSayaclar | null;
  sayacDurumu: 'yukleniyor' | 'hazir' | 'hata';
  /** Kapak yükleme ekranını açar; telefon başlığındaki düğme (29 Aralık 2026). */
  onKapakDegistir: () => void;
  /** Yalnız iki sunucu önkoşulu sağlanınca var; yoksa kart düğme çizmiyor. */
  onPaylasimOlustur?: () => void;
  /**
   * Uygulama içi gezinme — bağlantı sayacının gerçek `<a href>`i için.
   * Kimliği sabit: çağıranın her çizimde yenilenen fonksiyonunu ref'ten
   * okuyor (bkz. `sabitEylemler`).
   */
  onNavigate: (yol: string) => void;
  menu: Pick<
    ProfilAyarMenusuProps,
    | 'onPaylas'
    | 'yayindaMi'
    | 'onGorunurluk'
    | 'gorunurlukDurumu'
    | 'onBegendiklerim'
    | 'onKaydedilenler'
    | 'onArsiv'
  >;
}

/**
 * Sahibin tek ekranının adresi.
 *
 * Yol dört yerde geçiyor (kısa yol yönlendirmesi, kanonik yönlendirme,
 * kurulum sonrası ve güvenli ekranın alt bağlantısı) ve tek yerde
 * yazılıyor: dört kopya olsaydı biri değiştiğinde öteki üçü sessizce
 * eski adrese giderdi.
 */
const BIRLESIK_EKRAN = '/cv';

const KART = 'rounded-2xl border border-gray-200 bg-white p-2.5 sm:p-3.5';
/**
 * Gömülü kipteki geri satırı.
 *
 * Ölçüsü `SayfaKabugu`nun geri düğmesiyle birebir aynı: aynı üründe iki
 * farklı "Geri" görünümü olmasın. Kopya olmasının sebebi kabuğun kendisi:
 * gömülü kipte `SayfaKabugu` hiç çizilmiyor (ikinci bir `main` olurdu),
 * içindeki satır da onunla birlikte düşüyor.
 */
const GERI_SATIRI = `inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-900 ${ODAK_HALKASI}`;


/**
 * PROFİL GÖRÜNÜMÜNÜN KABUĞU — öteki ekranlardan farklı.
 *
 * Profil bir metin sayfası değil, bir YÜZEY: üst blok telefonda ekranın
 * iki kenarına yaslanıyor ve üst çubuğun hemen altında başlıyor
 * (Instagram'daki gibi). Varsayılan `px-4` ve `pt-6`, beyaz yüzeyin
 * çevresinde gri şeritler bırakıyordu.
 *
 * Yalnız PROFİL GÖRÜNÜMÜ için: düzenleme, paylaşım oluşturma ve arşiv
 * ekranları form sayfası ve varsayılan boşlukları koruyor.
 */
const PROFIL_KABUGU = { mobilKenarsiz: true, ustBosluk: 'pt-0 sm:pt-8' } as const;
const IKINCIL = `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`;

/**
 * SOSYAL PROFİL SATIRI GELMEDİ — KURULUM DEĞİL, ARIZA
 *
 * Burada eskiden `SosyalProfilKurulum` vardı: kullanıcıya kendi sosyal
 * profilini kurdurup `sosyal_profil_kur` RPC'sini çağırıyordu. O ekranın
 * sorduğu sorunun artık bir karşılığı yok — 20260926050000 öğrenci kaydı
 * tamamlandığında sosyal profili ve kullanıcı adını SUNUCUDA açıyor.
 * Kullanıcının vereceği bir bilgi kalmamıştı: ad kayıttan, bölüm öğrenci
 * profilinden geliyor.
 *
 * Dolayısıyla satırın olmaması normal bir yol değil, bir ARIZA. Arızaya
 * kurulum formu göstermek, kullanıcıyı sistemin kendi işini elle
 * yapmaya çağırmak olurdu; ikinci bir satır açma denemesi de sunucunun
 * zaten yaptığı işi tekrar etmek olurdu.
 *
 * SEBEP UYDURULMUYOR. Arayüz satırın neden gelmediğini bilmiyor
 * (yetki mi, ağ mı, tetikleyici mi) ve bilmediğini yazıyor.
 *
 * "YENİDEN DENE" ARTIK SUNUCUYA İŞ VERİYOR
 * ----------------------------------------
 * Düğme uzun süre yalnız OKUMAYI tekrarlıyordu ve satır gerçekten hiç
 * açılmadıysa okumayı yüz kez tekrarlamak da satır üretmiyordu:
 * kullanıcının elinde hiçbir zaman çalışmayacak bir düğme kalıyordu.
 * 20260926090000 dar bir kapı açtı — `sosyal_profilimi_tamamla()`
 * argüman almıyor, hedefi `auth.uid()`, idempotent ve topluluğa
 * katmıyor. Düğme önce onu çağırıyor, SONRA okumayı tazeliyor.
 *
 * BU HÂLÂ BİR KURULUM FORMU DEĞİL: kullanıcı hiçbir bilgi girmiyor, ad
 * kayıttan, bölüm öğrenci profilinden geliyor. Sorulacak bir soru
 * olmadığı için form da yok.
 *
 * ÇİFT TIKLAMA KİLİTLİ. RPC idempotent olduğu için ikinci çağrı veriyi
 * bozmazdı ama iki isteğin sonucu kullanıcıya iki ayrı cümle olarak
 * dönerdi; ikincisi birincinin cevabının üstüne yazardı.
 *
 * BAŞARISIZLIKTA SEBEP UYDURULMUYOR: cümle `SosyalHata`dan geliyor ve o
 * da RPC'nin `detail` kodundan seçilmiş. Kod tanınmıyorsa ham
 * veritabanı metni EKRANA ÇIKMIYOR, yalnız ne yapılabileceği yazılıyor.
 */
const SosyalProfilHazirDegil: React.FC<{
  /** Birleşik ekranda sayfanın `h1`i sol sütundaki ada ait; burada `h2`. */
  altBaslik?: boolean;
  /** YALNIZ tamamlama isteği kabul edildikten sonra çağrılıyor: okumayı tazeliyor. */
  onTamamlandi: () => void;
}> = ({ altBaslik = false, onTamamlandi }) => {
  const Baslik = altBaslik ? 'h2' : 'h1';
  const [durum, setDurum] = React.useState<'bekliyor' | 'gonderiliyor' | 'hata'>('bekliyor');
  const [hataMesaji, setHataMesaji] = React.useState<string | null>(null);

  const dene = async () => {
    if (durum === 'gonderiliyor') return;
    setDurum('gonderiliyor');
    setHataMesaji(null);
    try {
      await sosyalProfilimiTamamla();
      /*
        Okuma ancak sunucu isteği KABUL ettikten sonra tazeleniyor. Hata
        dalında tazeleme yok: aynı boş sonucu yeniden çizmek, başarısız
        bir denemeyi "bir şey oldu" gibi gösterirdi.
      */
      onTamamlandi();
      setDurum('bekliyor');
    } catch (sorun) {
      setHataMesaji(
        sorun instanceof SosyalHata
          ? sorun.message
          : 'Sosyal profilin tamamlanamadı. Bağlantını kontrol edip yeniden dene.',
      );
      setDurum('hata');
    }
  };

  return (
    <div className={`${KART} space-y-3`} role="alert">
      <Baslik className="text-base font-extrabold text-gray-900">
        Sosyal profilin hazırlanamadı
      </Baslik>
      <p className="text-sm leading-relaxed text-gray-600">
        Sosyal profil satırın sunucudan gelmedi ve sebebini buradan göremiyoruz.
        "Yeniden dene" sunucudan profilini tamamlamasını ister; senden bir bilgi
        istenmiyor, kayıtlı bilgilerinden başkası kullanılmıyor.
      </p>
      <button
        type="button"
        onClick={dene}
        disabled={durum === 'gonderiliyor'}
        className={`${IKINCIL} disabled:opacity-40`}
      >
        {durum === 'gonderiliyor' ? 'Deneniyor…' : 'Yeniden dene'}
      </button>
      {/*
        Hata satırı denemenin YANINDA: kutunun kendisi zaten bir hata
        kutusu ve ikisi farklı şeyler anlatıyor — biri satırın gelmediğini,
        öteki tamamlama isteğinin de olmadığını.
      */}
      {hataMesaji && (
        <p role="status" className="text-xs font-semibold leading-relaxed text-rose-700">
          {hataMesaji}
        </p>
      )}
    </div>
  );
};

/**
 * İskelet üç kipte: içerik gelince sayfa zıplamıyor.
 *
 * 'panel' gömülü portfolyo için: orada kimlik alanları (fotoğraf, ad,
 * alan) ve sayaçlar SOL sütunda çiziliyor; sağ sütunda onların
 * iskeletini göstermek, gelmeyecek bir bloğun yerini ayırmak olurdu —
 * içerik gelince panel yukarı zıplardı. Sayaç iskeletini kimlik kartı
 * kendi şeridinde çiziyor; burada yalnız ızgara.
 *
 * 'form' düzenleme kipi için: orada gelecek şey ızgara değil, üç kart
 * dolusu giriş kutusu. Aynı iskeleti kullansaydık kullanıcı bir kare
 * boyunca gelmeyecek bir kare ızgara görürdü.
 */
const ProfilIskeleti: React.FC<{ kip?: 'sayfa' | 'panel' | 'form' }> = ({ kip = 'sayfa' }) =>
  kip === 'form' ? (
    <div aria-busy="true" className="space-y-4">
      {[0, 1, 2].map((sira) => (
        <div key={sira} className={`${KART} space-y-2.5`}>
          <div aria-hidden className="h-4 w-28 animate-pulse rounded bg-gray-100" />
          <div aria-hidden className="h-10 w-full animate-pulse rounded-xl bg-gray-100" />
        </div>
      ))}
    </div>
  ) : kip === 'panel' ? (
    <div aria-busy="true">
      <PaylasimIzgarasi paylasimlar={[]} durum="yukleniyor" gorunum="galeri" />
    </div>
  ) : (
  <div aria-busy="true" className="space-y-4">
    <div className={`${KART} space-y-3`}>
      <div className="flex items-start gap-3">
        <div aria-hidden className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-gray-100 sm:h-20 sm:w-20" />
        <div className="flex-1 space-y-2">
          <div aria-hidden className="h-5 w-40 animate-pulse rounded bg-gray-100" />
          <div aria-hidden className="h-4 w-24 animate-pulse rounded bg-gray-100" />
          <div aria-hidden className="h-5 w-32 animate-pulse rounded-full bg-gray-100" />
        </div>
      </div>
      <div className="flex gap-5">
        <div aria-hidden className="h-5 w-24 animate-pulse rounded bg-gray-100" />
        <div aria-hidden className="h-5 w-24 animate-pulse rounded bg-gray-100" />
      </div>
    </div>
    <PaylasimIzgarasi paylasimlar={[]} durum="yukleniyor" gorunum="galeri" />
  </div>
  );

export const SosyalProfilSayfasi: React.FC<SayfaProps> = ({
  rotaKullaniciAdi,
  kullaniciId,
  oturumHazir,
  onNavigate,
  onGirisGerekli,
  bakanKaydi = null,
  katalogIlanlari,
  gomulu = false,
  gomuluKip = 'portfolyo',
  duzenlemeParcasi = 'tumu',
  fotografKartiAdi,
  fotografKartiEk,
  ogrenciAvatarAdresi = null,
  onAvatarYolu,
  onPortfolyoSatiri,
}) => {
  /*
    Kip yalnız gömülü halde anlamlı: ayrı adreste (`/profil`) düzenleme
    diye bir ekran yok, sahip zaten `/cv`ye yönlendiriliyor. Koşulu
    burada bir kez kurup aşağıda tek isimle kullanmak, `gomulu &&
    gomuluKip === ...` karşılaştırmasının beş ayrı dalda tekrarlanmasını
    önlüyor — biri unutulsaydı portfolyo ile form aynı anda çizilirdi.
  */
  const duzenlemeKipi = gomulu && gomuluKip === 'duzenleme';
  const [profil, setProfil] = React.useState<SosyalProfil | null>(null);
  const [profilDurumu, setProfilDurumu] = React.useState<Durum>('yukleniyor');
  const [profilDeneme, setProfilDeneme] = React.useState(0);
  /*
    VİTRİN PROFİL SATIRIYLA BİRLİKTE BEKLENİYOR: sonradan gelseydi Hakkında
    kutusu uzar, öne çıkan paylaşım da çizilmiş listenin başına sıçrardı.
    Okuma hata fırlatmıyor; `null` profili düşürmüyor. Kimliği içinde, çünkü
    aynı state önce kendi, sonra bakılan profili taşıyor.
  */
  const [vitrin, setVitrin] = React.useState<ProfilVitrini | null>(null);

  const [sayaclar, setSayaclar] = React.useState<SosyalSayaclar | null>(null);
  const [sayacDurumu, setSayacDurumu] = React.useState<Durum>('yukleniyor');
  /*
    Sayaç tazelemesi profil tazelemesinden AYRI.

    Paylaşım eklendiğinde ya da arşivlendiğinde "Paylaşım" sayısı
    değişiyor; `profilDeneme`yi artırmak da işe yarardı ama o, profil
    sorgusunu 'yukleniyor'a çekip bütün sayfayı iskelete döndürürdü.
    Kullanıcı az önce baktığı profilin kaybolduğunu görürdü.
  */
  const [sayacDeneme, setSayacDeneme] = React.useState(0);

  const [paylasimlar, setPaylasimlar] = React.useState<SosyalPaylasim[]>([]);
  const [profilSekmesi, setProfilSekmesi] = React.useState<'liste' | 'medya' | 'hakkinda'>('liste');
  const hakkindaIcerigi = React.useContext(ProfilHakkindaIcerigi);
  const sayfaSonu = React.useContext(ProfilSayfaSonu);
  const telefonda = !useGenisEkran(SM_SORGUSU);
  const sekmeCapasi = React.useRef<HTMLDivElement>(null);
  const engelRef = React.useRef<HTMLParagraphElement>(null);
  /* Yükleme sürerken tam ekran katman kapanmıyor. */
  const [besteciMesgul, setBesteciMesgul] = React.useState(false);
  const [paylasimDurumu, setPaylasimDurumu] = React.useState<Durum>('yukleniyor');
  /* Liste kimin: profil değişince ilk karede önceki kişinin boş listesi "paylaşımı yok" sayılmasın. */
  const [paylasimSahibi, setPaylasimSahibi] = React.useState<string | null>(null);
  const [paylasimDeneme, setPaylasimDeneme] = React.useState(0);

  /* Tek durum, iki yön: yayımlama ve yayından kaldırma aynı isteği atıyor. */
  const [gorunurlukDurumu, setGorunurlukDurumu] = React.useState<
    'bekliyor' | 'gonderiliyor' | 'hata'
  >('bekliyor');

  /* Fotoğraf kaldırma; yükleme ekranının kendi durumundan AYRI. */
  const [fotografKaldirmaDurumu, setFotografKaldirmaDurumu] = React.useState<
    'bekliyor' | 'gonderiliyor' | 'hata'
  >('bekliyor');

  /* Kapak kaldırma — fotoğrafınkinden AYRI: biri beklerken öteki kilitlenmesin. */
  const [kapakKaldirmaDurumu, setKapakKaldirmaDurumu] = React.useState<
    'bekliyor' | 'gonderiliyor' | 'hata'
  >('bekliyor');

  const [gorunum, setGorunum] = React.useState<Gorunum>('profil');
  const [bildirim, setBildirim] = React.useState<string | null>(null);
  /*
    Kapağın bildirimi AYRI bir durum: ortak `bildirim` "Profil
    fotoğrafın" bölümünün içinde çiziliyor. Kapak cümlesi orada
    görünseydi, kullanıcı kapağı değiştirip onayı başka bir bölümün
    altında okurdu; iki bölümde birden çizilseydi aynı cümle iki kez
    duyurulurdu.
  */
  const [kapakBildirimi, setKapakBildirimi] = React.useState<string | null>(null);

  /*
    BÖLÜM TALEBİNİN GİRİŞİ ARTIK DÜZENLEME EKRANINDA

    `BolumTalebi` bir süre hiçbir yerden açılamıyordu: tek girişi kurulum
    formuydu ve o form kalktı. Yeni giriş eksikliğin YAZILI OLDUĞU yerde
    — düzenlemedeki "Sosyal profilin" bölümünün kilitli bölüm/alan
    kartında. Başka bir ekrana konsaydı kullanıcı eksikliği bir yerde
    okuyup çözümü başka yerde arardı.

    Görünüm burada tutuluyor (`gorunum === 'talep'`) çünkü ekran sahibe
    özel dalın İÇİNDE çiziliyor: `if (!sahibiMi) return <GuvenliEkran/>`
    satırından sonra. Ziyaretçi bu koda hiç ulaşmıyor, talep ekranı DOM'a
    hiç girmiyor.
  */

  /* Ziyaretçi yolu: rotadaki ad başkasına aitse bu durumlar kullanılıyor. */
  const [ziyaretciProfili, setZiyaretciProfili] = React.useState<SosyalProfil | null>(null);
  const [ziyaretciDurumu, setZiyaretciDurumu] = React.useState<
    'yukleniyor' | 'hazir' | 'hata' | 'yok'
  >('yukleniyor');
  /* Ziyaret edilen öğrencinin okulu; null = girilmemiş, alınamadı ya da sorulmadı. */
  const [ziyaretciOkulu, setZiyaretciOkulu] = React.useState<string | null>(null);

  /* Okul cevabı hangi kimlik için geldi: gelene kadar meta satırında yeri ayrılıyor. */
  const [okulCevabi, setOkulCevabi] = React.useState<string | null>(null);

  const rotaAdi = rotaKullaniciAdi ? kullaniciAdiNormalize(rotaKullaniciAdi) : null;

  /*
    PROFİL "TAM" SAYILMAK İÇİN ARTIK YALNIZ KULLANICI ADI İSTİYOR

    Koşul `kullaniciAdi && sektorId` idi. O ikinci şart eski modelden
    kalmaydı: alan aynı zamanda topluluk üyeliği demekti ve alansız
    profil kimseye görünmüyordu. 20260926040000 üçünü ayırdı ve
    `yayin_icin_kimlik_sart` kısıtı da yalnız `username is not null`
    istiyor. Bölümü katalogla eşleşmeyen kullanıcının `sector_id`si NULL
    kalıyor (20260926050000) ama profili AÇILIYOR; eski koşul o kişiyi
    kendi profilinden çıkarıp kurulum ekranına düşürürdü.

    Eksiklik saklanmıyor: alanı olmayan kullanıcı bunu düzenleme
    ekranında ve `/topluluklar` sayfasında olduğu gibi görüyor.
  */
  const profilTamMi = Boolean(profil?.kullaniciAdi);
  /*
    Paylaşım açmanın SUNUCUDAKİ önkoşulu: `sosyal_paylasim_baslat`
    (20260924030000) `yayinda_mi` VE `sector_id is not null` arıyor.
    Alanı olmayan kullanıcıya "Paylaş" düğmesi çizmek, her basışta
    reddedilen bir eylem sunmak olurdu.
  */
  const alaniVarMi = Boolean(profil?.sektorId);
  /* İkinci önkoşul; kimlik kartına giden satır ve dişli menüsü aynı değeri okuyor. */
  const yayindaMi = Boolean(profil?.yayindaMi);
  /*
    TALEBİN İKİ SEBEBİ, İKİ AYRI KİP

    `null` = yapılacak iş yok: bölüm katalogla eşleşmiş VE alana
    bağlanmış. O kullanıcıya talep satırı hiç çizilmiyor; çizilseydi
    olmayan bir eksiklik varmış gibi görünürdü.

    Ayrım `bolumAdi`ndan: `departments` birleşimi doluysa katalog satırı
    var, yönetimin işi eşleme eklemek. Boşsa bölüm hiç eşleşmemiş
    (20260926050000 `department_id`yi NULL bırakıyor) ve yönetimin işi
    kataloğa bölüm eklemek. Tek kipe indirmek, yöneticiye de kullanıcıya
    da yanlış işi anlattırırdı.
  */
  const talepKipi: TalepKipi | null = !profil
    ? null
    : profil.sektorId
      ? null
      : profil.bolumAdi
        ? 'alan-tanimsiz'
        : 'bolum-yok';
  /*
    "PAYLAŞ" YOKSA SEBEBİ YAZILIYOR

    Düğme iki önkoşuldan biri eksikken çizilmiyor. Sebep yazılmasaydı
    kullanıcı, başkasında duran bir düğmenin kendisinde neden olmadığını
    hiçbir yerden okuyamazdı — sessizce eksilen bir eylem, bozuk bir
    ekrandan ayırt edilemez.

    ÜÇ CÜMLE, ÜÇ FARKLI DURUM. "Alanın yok" tek cümle olsaydı, bölümü
    hiç eşleşmemiş kullanıcıyla bölümü eşleşmiş ama alana bağlanmamış
    kullanıcı aynı şeyi okur ve ikisi de yapabileceği bir şey olduğunu
    sanırdı. Elinde iş olan yalnız birincisi: `bolum_girilince_tamamla`
    (20260926050000) öğrenci profilindeki bölüm girildiğinde
    `department_id` ve `sector_id` alanlarını SUNUCUDA dolduruyor.
    Kullanıcıya bir bölüm ADI ÖNERİLMİYOR, uydurma bir alan da
    yazılmıyor; ikincisinde yapılacak bir iş yok ve cümle bunu iddia
    etmiyor.
  */
  const paylasimEngeli: string | null = !profil
    ? null
    : !profil.sektorId
      ? profil.bolumAdi
        ? `Bölümün (${profil.bolumAdi}) henüz bir alana bağlanmadı; bu yüzden paylaşım açamıyorsun.`
        : 'Bölümün kataloğumuzla eşleşmediği için alanın belirlenmedi; bu yüzden paylaşım açamıyorsun. Öğrenci profilindeki bölümünü girdiğinde alanın kendiliğinden tamamlanıyor.'
      : !profil.yayindaMi
        ? 'Profilin şu anda yalnızca sana görünüyor; paylaşım açmak için dişli menüsünden profilini herkese açman gerekiyor.'
        : null;
  /*
    Gömülü kipte ADRES KARŞILAŞTIRMASI DÜŞÜYOR

    Adres karşılaştırması bir yetki kanıtı değildi, bir ROTA kanıtıydı:
    "bu sayfada gösterilmesi gereken profil benimki mi". Yetkiyi zaten
    `profil.profilId === kullaniciId` veriyor ve o satır her iki kipte de
    aynı. Gömülü kipte gösterilecek profil rotadan gelmiyor — çevreleyen
    ekran oturum sahibinin kendi ekranı — bu yüzden karşılaştıracak bir
    ad da yok.
  */
  const sahibiMi = Boolean(
    kullaniciId &&
      profil &&
      profil.profilId === kullaniciId &&
      profilTamMi &&
      (gomulu || (rotaAdi !== null && rotaAdi === profil.kullaniciAdi)),
  );

  /*
    ZİYARETÇİ YOLU NE ZAMAN AÇILIYOR

    Kendi profili yüklendikten SONRA ve adresteki ad kendi adı değilse.
    Önce beklemeseydik, kendi profiline giden kullanıcı bir kare boyunca
    ziyaretçi sorgusu atardı — kendi kimliğini kendi adından çözmeye
    çalışan gereksiz bir istek.
  */
  const ziyaretciYolu = Boolean(
    !gomulu && kullaniciId && rotaAdi !== null && profilDurumu === 'hazir' && !sahibiMi,
  );

  /* Görüntülenen profil: sahip dalında kendi satırı, ziyaretçi dalında öteki. */
  const gosterilenProfil = sahibiMi ? profil : ziyaretciProfili;

  const gosterilenVitrin = vitrin && vitrin.profilId === gosterilenProfil?.profilId ? vitrin : null;

  /*
    İYİMSER YAZMA, GERİ ALMALI: ekran hemen değişiyor; sunucu reddederse
    yalnız DEĞİŞTİRİLEN alan eski hâline dönüyor (öteki alan o sırada
    kaydedilmiş olabilir) ve hata basılan yerde yazılsın diye fırlatılıyor.
    Kilit alan başına: art arda iki öne çıkarmada geç gelen hata, sonraki
    seçimi ezerdi.
  */
  const vitrinKilidi = React.useRef(new Set<string>());
  const vitriniDegistir = async <A extends 'yetenekler' | 'oneCikanId'>(
    alan: A,
    yeni: ProfilVitrini[A],
    yaz: () => Promise<void>,
  ) => {
    if (!sahibiMi || !gosterilenVitrin) return;
    if (vitrinKilidi.current.has(alan)) {
      throw new SosyalHata('Önceki değişikliğin kaydediliyor. Birazdan yeniden dene.', 'islemde');
    }
    const eski = gosterilenVitrin[alan];
    vitrinKilidi.current.add(alan);
    setVitrin((v) => (v ? { ...v, [alan]: yeni } : v));
    try {
      await yaz();
    } catch (sorun) {
      setVitrin((v) => (v ? { ...v, [alan]: eski } : v));
      throw sorun;
    } finally {
      vitrinKilidi.current.delete(alan);
    }
  };
  const yetenekleriKaydet = (yetenekler: string[]) =>
    vitriniDegistir('yetenekler', yetenekler, () => gorunenYetenekleriKaydet(kullaniciId as string, yetenekler));
  const oneCikar = (postId: string | null) =>
    vitriniDegistir('oneCikanId', postId, () => oneCikanPaylasimiKaydet(kullaniciId as string, postId));

  /* Oturum yoksa mevcut giriş akışı açılıyor; sayfa da kapıyı çiziyor. */
  React.useEffect(() => {
    if (!oturumHazir || kullaniciId) return;
    onGirisGerekli?.();
    /*
      `onGirisGerekli` bağımlılığa konmuyor: App her render'da yeni bir
      fonksiyon üretiyor ve modal her render'da yeniden açılırdı.
    */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturumHazir, kullaniciId]);

  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    setProfilDurumu('yukleniyor');
    Promise.all([
      kendiSosyalProfiliGetir(kullaniciId),
      /* Yalnız sahibin portfolyo paneli çiziyor; öteki kipler sormuyor. */
      gomulu && !duzenlemeKipi ? profilVitriniGetir(kullaniciId) : null,
    ])
      .then(([satir, vitrinSatiri]) => {
        if (iptal) return;
        setProfil(satir);
        if (gomulu) setVitrin(vitrinSatiri);
        setProfilDurumu('hazir');
      })
      .catch(() => {
        if (!iptal) setProfilDurumu('hata');
      });
    return () => {
      iptal = true;
    };
  }, [kullaniciId, profilDeneme, gomulu, duzenlemeKipi]);

  /*
    FOTOĞRAF YOLU ÇEVRELEYEN EKRANA BİLDİRİLİYOR

    `/cv` sol sütunundaki kimlik kartı da aynı fotoğrafı çiziyor. İkinci
    bir sorgu atmak yerine burada okunan değer yukarı veriliyor: aynı
    satırın iki ayrı okuması, yeni yüklenen fotoğrafın bir sütunda eski
    kalması demek olurdu.

    HATA DALINDA DA BİLDİRİLİYOR — SEBEBİ İSKELET

    "Bilinmiyor" durumu kimlik kartında bir iskelet daire çizdiriyor
    (fotoğrafı olan kullanıcıda baş harflerin yanıp sönmemesi için).
    Sorgu hata verdiğinde haber verilmeseydi o daire SONSUZA KADAR
    atardı: hiç bitmeyen bir yükleme, bitmiş bir hatadan daha kötü bir
    yalan olurdu. Hata dalında `null` gidiyor ve kart eski `avatar_url`
    yedeğine, o da yoksa baş harflere düşüyor — `ProfilFotografi`nin
    "dosya inemedi" dalıyla aynı karar.
  */
  React.useEffect(() => {
    if (!onAvatarYolu || profilDurumu === 'yukleniyor') return;
    onAvatarYolu(profilDurumu === 'hazir' ? (profil?.avatarYolu ?? null) : null);
  }, [onAvatarYolu, profilDurumu, profil?.avatarYolu]);

  /*
    SAHİBİN KANONİK ADRESİ ARTIK `/cv`

    Profili kurulu olan kullanıcı `/profil` ya da `/profil/<kendi adı>`
    adresine gittiğinde birleşik ekrana yönlendiriliyor. Sebep: sahip için
    TEK ekran var. İki ayrı sahip ekranı olsaydı — biri CV'li, öteki
    portfolyolu — kullanıcı hangisinde ne yapabileceğini adres çubuğundan
    tahmin etmek zorunda kalır, iki ekranın eylemleri de zamanla
    birbirinden ayrılırdı.

    `/profil/<başkasının adı>` YÖNLENDİRİLMİYOR: orası ziyaretçi görünümü
    ve kendi kalıcı adresi. Koşul bu yüzden `sahibiMi`ye bakıyor, yalnız
    `profilTamMi`ye değil.

    `degistir: true` geçmişe kayıt EKLEMİYOR; push edilseydi geri tuşu
    kullanıcıyı yeniden yönlendirilecek adrese düşürür ve geri tuşu hiç
    çalışmaz hâle gelirdi.

    Yönlendirme çizim sırasında değil effect içinde — çizim sırasında
    gezinmek React'te durum güncellemesini çizime karıştırır.
  */
  React.useEffect(() => {
    if (gomulu || profilDurumu !== 'hazir' || !profilTamMi) return;
    if (rotaAdi !== null && !sahibiMi) return;
    onNavigate(BIRLESIK_EKRAN, { degistir: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gomulu, profilDurumu, profilTamMi, rotaAdi, sahibiMi]);

  /*
    FOTOĞRAF GÖRÜNTÜLEYİCİSİNDEKİ KALEM → BURADAKİ YÜKLEME EKRANI

    `/cv` ana görünümündeki kimlik kartının kalemi düzenlemeye geçiyor
    ve bir kare sonra bu olayı atıyor (kart sosyal dosyayı bilmiyor,
    olayın adı yetiyor); düzenleme kipindeki bu panel de doğrudan
    fotoğraf ekranını açıyor. Olay, Header'ın `stajimvar:profil-menusu`
    kalıbıyla aynı: iki bileşen arasında App üzerinden yeni bir prop
    zinciri kurmak, yalnız bu geçiş için üç dosyaya bağlantı eklemek
    olurdu. Yalnız düzenleme kipinde dinleniyor: portfolyo panelinde
    `'fotograf'` görünümü çizilmiyor, dinlense de ekran değişmezdi.

    Yükleme ekranı yine `if (!sahibiMi) return <GuvenliEkran/>`
    satırından SONRA çiziliyor; olay o kapıyı aşmıyor.
  */
  React.useEffect(() => {
    /* Fotoğraf yalnız fotoğrafı çizen parçada açılıyor; 'sosyal' parçası dinlemiyor. */
    if (!duzenlemeKipi || duzenlemeParcasi === 'sosyal') return;
    const fotografEkraniniAc = () => setGorunum('fotograf');
    window.addEventListener('stajimvar:profil-fotografi-degistir', fotografEkraniniAc);
    return () => window.removeEventListener('stajimvar:profil-fotografi-degistir', fotografEkraniniAc);
  }, [duzenlemeKipi, duzenlemeParcasi]);

  /*
    ZİYARETÇİ PROFİLİ — İKİ ADIM, İKİSİ DE RLS'E TABİ

    Önce kullanıcı adı kimliğe çevriliyor, sonra profil o kimlikle
    okunuyor. İkisi de görünmeyen bir hedef için boş dönüyor ve iki boş
    sonuç AYNI ekrana çıkıyor: "yok". Böylece "böyle bir ad yok" ile "bu
    profil sana kapalı" arasındaki fark arayüzden okunamıyor.
  */
  React.useEffect(() => {
    if (!ziyaretciYolu || !rotaAdi) return;
    let iptal = false;
    setZiyaretciDurumu('yukleniyor');
    (async () => {
      const kimlik = await sosyalProfilKimligiGetir(rotaAdi);
      if (iptal) return;
      /*
        İki boş sonuç da 'yok': ad çözülmediyse de, satır okunamadıysa da.
        Ayrı durumlar olsaydı ikisi ayrı ekrana çıkar ve fark "bu ad var
        mı" sorusunu cevaplardı.
      */
      if (!kimlik) {
        /*
          ESKİ ADRES YENİSİNE ÇÖZÜLÜYOR

          Kullanıcı adı değiştirilebiliyor (20260926020000) ve bırakılan
          ad kalıcı olarak rezerve ediliyor. Paylaşılmış eski bağlantıya
          tıklayan kişiyi güvenli ekrana düşürmek, çalışan bir adresi
          kırık göstermek olurdu.

          `degistir: true` geçmişe kayıt EKLEMİYOR: push edilseydi geri
          tuşu kullanıcıyı yeniden yönlendirilecek eski adrese düşürür ve
          geri tuşu hiç çalışmaz hâle gelirdi.

          Çözüm bulunamazsa MEVCUT güvenli ekran aynen kalıyor. Fonksiyon
          da bir varlık kehaneti değil: yalnız çağıranın zaten
          görebileceği bir profile çözüm veriyor ve bulamadığında sıfır
          satır dönüyor.
        */
        const guncel = await sosyalKullaniciAdiCoz(rotaAdi);
        if (iptal) return;
        if (guncel && guncel !== rotaAdi) {
          onNavigate(profilYolu(guncel), { degistir: true });
          return;
        }
        setZiyaretciDurumu('yok');
        return;
      }
      const [satir, vitrinSatiri] = await Promise.all([sosyalProfiliGetir(kimlik), profilVitriniGetir(kimlik)]);
      if (iptal) return;
      if (!satir) {
        setZiyaretciDurumu('yok');
        return;
      }
      setZiyaretciProfili(satir);
      setVitrin(vitrinSatiri);
      setZiyaretciDurumu('hazir');
    })().catch(() => {
      if (!iptal) setZiyaretciDurumu('hata');
    });
    return () => {
      iptal = true;
    };
  }, [ziyaretciYolu, rotaAdi]);

  /*
    SEKME BAŞLIĞI: ad yalnız adresteki profil gerçekten okununca. Çıkarken
    önceki sayfanın başlığı değil genel başlık yazılıyor; geri konsaydı
    kendi başlığı olmayan sayfada "Öğrenci rehberi" kalırdı.
  */
  const basliktakiAd =
    ziyaretciYolu && ziyaretciDurumu === 'hazir' && ziyaretciProfili?.kullaniciAdi === rotaAdi
      ? (ziyaretciProfili.gorunenAd ?? `@${ziyaretciProfili.kullaniciAdi}`)
      : null;
  React.useEffect(() => {
    if (gomulu) return;
    document.title = profilSekmeBasligi(basliktakiAd);
  }, [gomulu, basliktakiAd]);
  React.useEffect(() => {
    if (gomulu) return;
    return () => {
      document.title = GENEL_BASLIK;
    };
  }, [gomulu]);

  /*
    ZİYARET EDİLEN ÖĞRENCİNİN OKULU — TEK KİMLİKLE TEK ÇAĞRI

    Kullanıcı kararı (24 Eylül 2026): okul profili görebilen herkese
    açık. Kaynak `sosyal_okullari()` (20261106010000); `student_profiles`
    başkasına kapalı kalıyor. Sahibin `/cv`si okulu kendi satırından
    okuyor, orada bu çağrı yok.

    SORULMAYANLAR: resmî hesap (öğrenci kimliği gizli; sunucu da
    vermiyor, arayüz yine de sormuyor) ve şirket satırı (şirket sayfası
    çiziliyor, okul kavramı yok). Hata profili düşürmüyor: okul yalnız
    yazılmıyor.
  */
  const okulSorulacakKimlik =
    ziyaretciProfili && !ziyaretciProfili.sirketId && ogrenciKimligiGorunurMu(ziyaretciProfili.resmiMi)
      ? ziyaretciProfili.profilId
      : null;
  React.useEffect(() => {
    setZiyaretciOkulu(null);
    if (!okulSorulacakKimlik) return;
    let iptal = false;
    sosyalOkullariniGetir([okulSorulacakKimlik])
      .then((harita) => {
        if (!iptal) setZiyaretciOkulu(harita?.get(okulSorulacakKimlik) ?? null);
      })
      .catch(() => {
        if (!iptal) setZiyaretciOkulu(null);
      })
      .finally(() => {
        if (!iptal) setOkulCevabi(okulSorulacakKimlik);
      });
    return () => {
      iptal = true;
    };
  }, [okulSorulacakKimlik]);

  /*
    Düzenleme kipinde sayaç ve ızgara ÇİZİLMİYOR; sorguları da atılmıyor.
    Bayrağı yalnız çizim tarafına koysaydık kullanıcı her düzenlemeye
    girişinde sonucu hiçbir yerde görünmeyen iki istek atardı.
  */
  React.useEffect(() => {
    if (!gosterilenProfil || duzenlemeKipi) return;
    let iptal = false;
    setSayacDurumu('yukleniyor');
    sosyalSayaclariGetir(gosterilenProfil.profilId)
      .then((deger) => {
        if (iptal) return;
        setSayaclar(deger);
        setSayacDurumu('hazir');
      })
      .catch(() => {
        if (!iptal) setSayacDurumu('hata');
      });
    return () => {
      iptal = true;
    };
  }, [gosterilenProfil, duzenlemeKipi, profilDeneme, sayacDeneme]);

  React.useEffect(() => {
    if (!gosterilenProfil || duzenlemeKipi) return;
    let iptal = false;
    setPaylasimDurumu('yukleniyor');
    paylasimlariGetir(gosterilenProfil.profilId)
      .then((liste) => {
        if (iptal) return;
        setPaylasimlar(liste);
        setPaylasimSahibi(gosterilenProfil.profilId);
        setPaylasimDurumu('hazir');
      })
      .catch(() => {
        if (!iptal) setPaylasimDurumu('hata');
      });
    return () => {
      iptal = true;
    };
  }, [gosterilenProfil, duzenlemeKipi, paylasimDeneme]);

  /**
   * Profil görünürlüğünü değiştir — iki yön, tek fonksiyon.
   *
   * Uyarı kutusundaki "Şimdi yayımla" ile dişli menüsündeki görünürlük
   * satırı AYNI buradan besleniyor. İki ayrı fonksiyon olsaydı biri
   * değiştiğinde öteki geride kalır ve aynı kolonu iki farklı kural
   * yazardı.
   *
   * Kimlik OTURUMDAN geçiliyor (`kullaniciId`), ekrandaki satırdan ya da
   * adresten değil: eylem tanım gereği "kendi profilimin görünürlüğü".
   *
   * İYİMSER GÜNCELLEME YOK
   * ----------------------
   * Yerel `profil` durumu ve başarı bildirimi ancak sunucu yazmayı kabul
   * ettikten sonra yazılıyor. Tersi olsaydı, yazma başarısızken uyarı
   * kutusu ekrandan kaybolur ve kullanıcı profilinin yayımlandığını
   * sanırdı — yani yalan bir başarı. Hata dalında ne `setProfil` var ne
   * bildirim; orada durum 'hata' oluyor ve ekran bunu açıkça yazıyor.
   */
  const gorunurlukDegistir = async (yeniDeger: boolean) => {
    if (!kullaniciId || gorunurlukDurumu === 'gonderiliyor') return;
    setGorunurlukDurumu('gonderiliyor');
    try {
      await sosyalProfilGorunurluguAyarla(kullaniciId, yeniDeger);
      setProfil((onceki) => (onceki ? { ...onceki, yayindaMi: yeniDeger } : onceki));
      setGorunurlukDurumu('bekliyor');
      /* Bildirim kanalı yeni değil: bağlantı kopyalamanın kullandığı satır. */
      /*
        CÜMLE ARTIK ÜYELİĞİ DEĞİL GÖRÜNÜRLÜĞÜ ANLATIYOR

        `yayinda_mi` bir zamanlar topluluk üyeliği demekti; 20260926040000
        anlamı daralttı ve üyelik `community_members`e taşındı. Eski cümle
        kalsaydı kullanıcı profilini gizlerken topluluğundan çıktığını
        sanırdı — oysa üyeliğine hiç dokunulmuyor.
      */
      setBildirim(
        yeniDeger
          ? 'Profilin artık giriş yapmış herkese açık.'
          : 'Profilin artık yalnızca sana görünüyor.',
      );
      window.setTimeout(() => setBildirim(null), 2500);
    } catch {
      setGorunurlukDurumu('hata');
    }
  };

  /**
   * Paylaşım listesi ve sayaç birlikte tazeleniyor.
   *
   * Yeni paylaşım da arşivleme de "Paylaşım" sayısını değiştiriyor.
   * Yalnız ızgara tazelenseydi sayaç eski değerde kalır ve aynı ekranda
   * iki farklı sayı görünürdü — hangisinin doğru olduğu kullanıcıdan
   * saklanmış olurdu.
   *
   * İYİMSER GÜNCELLEME YOK: sayı istemcide artırılmıyor, sunucudan
   * yeniden okunuyor. `sosyal_sayaclar` kendi kitle kapısından geçiyor
   * ve tek doğru kaynak o.
   */
  const paylasimlariTazele = () => {
    setPaylasimDeneme((sayi) => sayi + 1);
    setSayacDeneme((sayi) => sayi + 1);
  };

  /** Eski paylaşımı alanındakilere de aç; satır ancak sunucu kabul edince değişiyor. */
  const alanaAc = async (postId: string) => {
    await paylasimiAlanaAc(postId);
    setPaylasimlar((onceki) => onceki.map((p) => (p.id === postId ? { ...p, kitle: 'profil' as const } : p)));
  };

  /**
   * Profil bağlantısını paylaş.
   *
   * Kalıp `ListingPage` ile aynı: mobilde işletim sisteminin paylaşım
   * menüsü, masaüstünde panoya kopyalama. Kopyalama da başarısız olursa
   * "kopyalandı" DENMİYOR — olmayan bir başarıyı bildirmek, kullanıcıyı
   * boş bir panoyla yapıştırmaya gönderirdi.
   */
  /*
    Kullanıcı adı parametre: ziyaretçi görünümündeki fotoğraf
    görüntüleyicisi de BAKILAN profili aynı yoldan paylaşıyor. İkinci bir
    paylaşım fonksiyonu yazılmadı; verilmezse sahibin kendi adı.
  */
  const paylas = async (kullaniciAdi: string | null = profil?.kullaniciAdi ?? null) => {
    if (!kullaniciAdi) return;
    const adres = `${window.location.origin}${profilYolu(kullaniciAdi)}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `@${kullaniciAdi}`, url: adres });
        return;
      } catch {
        /* Kullanıcı vazgeçti ya da paylaşım reddedildi; kopyalamaya düşülüyor. */
      }
    }
    try {
      await navigator.clipboard.writeText(adres);
      setBildirim('Profil bağlantısı panoya kopyalandı.');
    } catch {
      setBildirim('Bağlantı kopyalanamadı. Adres çubuğundan kopyalayabilirsin.');
    }
    window.setTimeout(() => setBildirim(null), 2500);
  };

  /**
   * Profil fotoğrafını kaldır — `avatar_path` → null.
   *
   * SIRA SORGUNUN İÇİNDE, BURADA DEĞİL
   * ----------------------------------
   * ÖNCE satır güncelleniyor, dosya ANCAK ondan sonra siliniyor
   * (`profilFotografiKaldir`). Tersi olsaydı satır güncellemesinin
   * başarısız olduğu durumda profilde var olmayan bir dosyanın yolu
   * kalırdı: ekranda fotoğraf "duruyor" ama her indirme 400 dönüyor.
   *
   * YEREL DURUM YALNIZ SUNUCU KABUL ETTİKTEN SONRA
   * ----------------------------------------------
   * `avatarYolu` iyimser olarak null'a çekilmiyor. Hata dalında
   * kullanıcının fotoğrafı ekranda DURUYOR ve cümlesi de bunu söylüyor;
   * iyimser bir güncelleme, kaldırılmamış bir fotoğrafı kalkmış
   * göstermek olurdu.
   */
  const fotografiKaldir = async () => {
    if (!kullaniciId || fotografKaldirmaDurumu === 'gonderiliyor') return;
    setFotografKaldirmaDurumu('gonderiliyor');
    try {
      await profilFotografiKaldir(kullaniciId);
      setProfil((onceki) => (onceki ? { ...onceki, avatarYolu: null } : onceki));
      setFotografKaldirmaDurumu('bekliyor');
      setBildirim('Profil fotoğrafın kaldırıldı.');
      window.setTimeout(() => setBildirim(null), 2500);
    } catch {
      setFotografKaldirmaDurumu('hata');
    }
  };

  /**
   * Kapak fotoğrafını kaldır — `kapak_path` → null.
   *
   * `fotografiKaldir`ın birebir kalıbı ve aynı gerekçeyle: sıra
   * (önce satır, sonra dosya) `profilKapagiKaldir` içinde; yerel satır
   * ANCAK sunucu kabul ettikten sonra null'a çekiliyor. Hata dalında
   * kapak ekranda duruyor ve cümle de bunu söylüyor.
   */
  const kapagiKaldir = async () => {
    if (!kullaniciId || kapakKaldirmaDurumu === 'gonderiliyor') return;
    setKapakKaldirmaDurumu('gonderiliyor');
    try {
      await profilKapagiKaldir(kullaniciId);
      setProfil((onceki) => (onceki ? { ...onceki, kapakFotografiYolu: null } : onceki));
      setKapakKaldirmaDurumu('bekliyor');
      setKapakBildirimi('Kapak fotoğrafın kaldırıldı.');
      window.setTimeout(() => setKapakBildirimi(null), 2500);
    } catch {
      setKapakKaldirmaDurumu('hata');
    }
  };

  /*
    EYLEMLERİN KİMLİĞİ SABİT, İÇERİĞİ GÜNCEL

    Portfolyo satırı çevreleyen ekranda bir state'e yazılıyor. `paylas`,
    `gorunurlukDegistir` ve `onNavigate` her çizimde yeniden üretiliyor;
    aşağıdaki effect'in bağımlılığına girselerdi her çizim yeni bir nesne
    gönderir, nesne çevreleyen ekranı yeniden çizdirir, o çizim bu
    bileşeni de çizer ve döngü hiç durmazdı. Bu yüzden son hâlleri bir
    ref'te tutuluyor (ref her commit'ten sonra tazeleniyor); dışarı giden
    fonksiyonlar ise BİR KEZ kuruluyor ve çağrıldıkları anda ref'ten
    okuyor. Tıklama her zaman commit'ten sonra geldiği için ref güncel.
  */
  const guncel = React.useRef({ paylas, gorunurlukDegistir, onNavigate, yayindaMi, yetenekleriKaydet });
  React.useEffect(() => {
    guncel.current = { paylas, gorunurlukDegistir, onNavigate, yayindaMi, yetenekleriKaydet };
  });
  const sabitEylemler = React.useMemo(
    () => ({
      paylasimOlustur: () => setGorunum('paylasimOlustur'),
      kapakDegistir: () => setGorunum('kapak'),
      profilBaglantisiPaylas: () => {
        void guncel.current.paylas();
      },
      gorunurluk: () => {
        void guncel.current.gorunurlukDegistir(!guncel.current.yayindaMi);
      },
      begendiklerim: () => setGorunum('begendiklerim'),
      kaydedilenler: () => setGorunum('kaydedilenler'),
      arsiv: () => setGorunum('arsiv'),
      navigate: (yol: string) => guncel.current.onNavigate(yol),
      yetenekleriKaydet: (yetenekler: string[]) => guncel.current.yetenekleriKaydet(yetenekler),
    }),
    [],
  );

  /*
    PORTFOLYO SATIRI ÇEVRELEYEN EKRANA — SAHİP KAPISININ ARKASINDAN

    Aşağıdaki çizim dalları `if (!sahibiMi) return <GuvenliEkran/>` ile
    kesiliyor; effect'ler o satırdan ÖNCE çalışmak zorunda (koşullu hook
    olmaz). Kapı bu yüzden effect'in içinde ikinci kez, aynı `sahibiMi`
    değeriyle çekiliyor: sahibi olmayan (ya da satırı gelmeyen) durumda
    dışarı `null` gidiyor ve kart ne sayı ne eylem çiziyor. Sayı da
    eylem de bu nesneden başka bir yoldan karta ulaşmıyor.

    Yükleme sırasında `undefined`: yeniden deneme profil sorgusunu
    'yukleniyor'a çekiyor ve o aralıkta eski sayı kartta kalsaydı,
    tazelenmekte olan bir değer kesinmiş gibi dururdu.

    "Paylaş" eylemi yalnız iki sunucu önkoşulu sağlanınca nesneye
    giriyor; kart eylemi olmayan düğmeyi çizmiyor.
  */
  React.useEffect(() => {
    if (!onPortfolyoSatiri || !gomulu || duzenlemeKipi) return;
    if (profilDurumu === 'yukleniyor') {
      onPortfolyoSatiri(undefined);
      return;
    }
    if (!sahibiMi) {
      onPortfolyoSatiri(null);
      return;
    }
    onPortfolyoSatiri({
      kullaniciAdi: profil?.kullaniciAdi ?? null,
      profilId: profil?.profilId ?? null,
      sektorId: profil?.sektorId ?? null,
      bolumId: profil?.bolumId ?? null,
      biyografi: profil?.biyografi ?? null,
      kapakFotografiYolu: profil?.kapakFotografiYolu ?? null,
      katilmaAni: profil?.katilmaAni ?? null,
      ogrenciMi: Boolean(profil && !profil.resmiMi && !profil.sirketId),
      yetenekler: gosterilenVitrin?.yetenekler ?? null,
      onYeteneklerKaydet: sabitEylemler.yetenekleriKaydet,
      sayaclar,
      sayacDurumu,
      onKapakDegistir: sabitEylemler.kapakDegistir,
      onPaylasimOlustur: yayindaMi && alaniVarMi ? sabitEylemler.paylasimOlustur : undefined,
      onNavigate: sabitEylemler.navigate,
      menu: {
        onPaylas: sabitEylemler.profilBaglantisiPaylas,
        yayindaMi,
        onGorunurluk: sabitEylemler.gorunurluk,
        gorunurlukDurumu: gorunurlukDurumu === 'gonderiliyor' ? 'gonderiliyor' : 'bekliyor',
        onBegendiklerim: sabitEylemler.begendiklerim,
        onKaydedilenler: sabitEylemler.kaydedilenler,
        onArsiv: sabitEylemler.arsiv,
      },
    });
  }, [
    onPortfolyoSatiri,
    gomulu,
    duzenlemeKipi,
    profilDurumu,
    sahibiMi,
    profil?.kullaniciAdi,
    profil?.profilId,
    profil?.sektorId,
    profil?.biyografi,
    profil?.kapakFotografiYolu,
    profil?.katilmaAni,
    profil?.resmiMi,
    profil?.sirketId,
    gosterilenVitrin?.yetenekler,
    sayaclar,
    sayacDurumu,
    yayindaMi,
    alaniVarMi,
    gorunurlukDurumu,
    sabitEylemler,
  ]);

  /*
    SÖKÜLÜNCE SATIR GERİ ALINIYOR

    `/cv` düzenlemeye geçerken bu paneli söküyor. Çevreleyen ekrandaki
    state temizlenmeseydi, düzenlemeden dönüşte kurulan yeni panel
    satırını gönderene kadar kart ESKİ nesneyi çizerdi: eski sayı ve
    artık var olmayan bir bileşenin `setGorunum`una bağlı, basınca hiçbir
    şey yapmayan bir "Paylaş". `undefined` gidiyor, `null` değil — sökülen
    panel bir hata değil, henüz bilinmeyen bir sonraki yükleme.
  */
  React.useEffect(() => {
    if (!onPortfolyoSatiri || !gomulu || duzenlemeKipi) return;
    return () => onPortfolyoSatiri(undefined);
    /*
      Yalnız sökülürken: bağımlılık verilseydi yukarıdaki effect'in her
      tetiklenişinde önce `undefined` sonra yeni nesne giderdi — aynı
      sonuç için iki yazma.
    */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------- Çizim

  /*
    Yükleme iskeleti gelecek içeriğin ölçüsünde: düzenleme kipinde form,
    gömülü portfolyoda ızgara, ayrı adreste tam sayfa.
  */
  /*
    YAN SÜTUN BAKAN İÇİN (X sayfa düzeni, kullanıcı kararı 24 Eylül 2026)

    Ziyaretçi profilinin ve şirket sayfasının sağ sütunu (`AgimYanSutun`,
    olduğu gibi): bağlantı önerileri, son ilanlar, rehberler. Öneriler
    bakılan kişi için değil BAKAN için — kimlik oturumdan, alan bakanın
    kendi satırından (`profil`, bu sayfada her oturumda okunuyor). Oturum
    yoksa sütun hiç çizilmiyor ve ana sütun tek başına ortada duruyor.
  */
  /*
    Eski "Seninle aynı alanda" önerisi kapalı (8 Aralık 2026): 24 ilan
    alanına bakıyordu ve bakılan kişinin kendisini de öneriyordu. İlan ve
    rehber kartları duruyor.
  */
  const bakaninYanSutunu = kullaniciId ? (
    <AgimYanSutun kullaniciId={kullaniciId} sektorId={null} onNavigate={onNavigate} />
  ) : undefined;


  const iskeletKipi: 'sayfa' | 'panel' | 'form' = duzenlemeKipi
    ? 'form'
    : gomulu
      ? 'panel'
      : 'sayfa';

  /*
    KABUK: SAYFA MI, PANEL Mİ

    Ayrı adreste bu bileşen kendi `main`ini (`SayfaKabugu`) çiziyor.
    Gömülü kipte çevreleyen ekranın `main`i zaten var; ikinci bir `main`
    aynı belgede iki ana bölge demek olurdu ve ekran okuyucu hangisinin
    sayfanın içeriği olduğunu söyleyemezdi.

    Bu bir BİLEŞEN DEĞİL, düz bir fonksiyon: bileşen olsaydı her çizimde
    yeni bir tip üretilir, React ağacı söker ve alt ekranlardaki form
    girdileri her tuşta sıfırlanırdı.

    Geri satırı gömülü kipte de var: alt ekranların (paylaşım oluşturma,
    fotoğraf yükleme, arşiv) kendi adresi yok, geri dönmenin tek yolu bu
    satır.

    Düzenleme kipinin FORMU bu satırı almıyor: oraya `/cv` düzenleme
    dalından giriliyor ve dönüş bağlantısı ("Profilime dön") o ekranın
    sol sütununda zaten duruyor — ikinci bir geri satırı, aynı ekranda
    iki farklı "geri" demek olurdu. Fotoğraf yükleme ekranı formun
    ÜSTÜNE açıldığı için satırı alıyor: oradan dönülecek yer sayfa
    değil, bir üstteki form.
  */
  const kapakKaydedildi = (yeniYol: string) => {
    /* Yerel satır ancak sunucu `kapak_path`i yazdıktan sonra. */
    setProfil((onceki) => (onceki ? { ...onceki, kapakFotografiYolu: yeniYol } : onceki));
    /* Eski kaldırma hatası artık başka bir kapağı anlatırdı; siliniyor. */
    setKapakKaldirmaDurumu('bekliyor');
    setGorunum('profil');
    setKapakBildirimi('Kapak fotoğrafın güncellendi.');
    window.setTimeout(() => setKapakBildirimi(null), 2500);
  };

  const kabuk = (icerik: React.ReactNode, onBack?: () => void) =>
    gomulu ? (
      /*
        ALT EKRANLAR ESKİ GENİŞLİKTE (17 Eylül 2026)

        Birleşik ekranın ana görünümü tek sütuna indi; panel artık sayfanın
        tam genişliğinde. Arşiv, Beğendiklerim, Kaydedilenler ve paylaşım
        oluşturma ekranları önceki sağ sütun genişliğinde (12'de 8) ve
        ortada kalıyor — düzenleri bu iş kapsamında değişmesin. Düzenleme
        kipi zaten kendi iki sütunlu iskeletinde; orada daraltılmıyor.
      */
      <div className={`min-w-0 space-y-3 ${onBack && !duzenlemeKipi ? 'lg:mx-auto lg:w-2/3' : ''}`}>
        {onBack && (
          <button type="button" onClick={onBack} className={GERI_SATIRI}>
            <ArrowLeft aria-hidden className="h-4 w-4 shrink-0" />
            Geri
          </button>
        )}
        {icerik}
      </div>
    ) : (
      <SayfaKabugu onBack={onBack}>{icerik}</SayfaKabugu>
    );

  /*
    FOTOĞRAF PARÇASI KÜÇÜK BİR KART: form iskeleti ya da hata kutusu kartın
    boyunu aşardı. Yüklenirken kart iskeleti, okunamazsa tek satır.
  */
  const fotografParcasi = duzenlemeKipi && duzenlemeParcasi === 'fotograf';
  if (fotografParcasi && (!oturumHazir || profilDurumu === 'yukleniyor')) {
    return (
      <div aria-hidden className="flex items-center gap-3">
        <span className="h-18 w-18 shrink-0 animate-pulse rounded-full bg-gray-100" />
        <span className="h-4 w-40 animate-pulse rounded bg-gray-100" />
      </div>
    );
  }
  if (fotografParcasi && (profilDurumu === 'hata' || !kullaniciId)) {
    return (
      <div className="flex flex-col items-center gap-2 text-center" role="alert">
        <p className="text-sm text-gray-700">Fotoğraf bilgin alınamadı.</p>
        <button type="button" onClick={() => setProfilDeneme((sayi) => sayi + 1)} className={IKINCIL}>
          Yeniden dene
        </button>
      </div>
    );
  }

  /*
    EK KUTULAR YALNIZ ÖĞRENCİYE (29 Aralık 2026): ilanlar, öneriler ve
    topluluk bakanın kendi alanından. Şirkette ve resmî hesapta alan yok.
  */
  const bakan =
    kullaniciId && bakanKaydi && profil && !profil.sirketId && !profil.resmiMi
      ? { kullaniciId, bolumId: profil.bolumId }
      : undefined;
  /*
    SOL SÜTUN BAKANIN KENDİ MENÜSÜ: bakılan profili beklemiyor, bu yüzden
    yükleme iskeletiyle hazır görünüm AYNI öğeyi çiziyor ve yeniden kurulmuyor.
  */
  const bakaninSolSutunu =
    kullaniciId && profil ? (
      <div className="space-y-4">
        <ProfilMenusu
          ad={profil.gorunenAd ?? (profil.kullaniciAdi ? `@${profil.kullaniciAdi}` : 'Profilim')}
          kullaniciAdi={profil.kullaniciAdi}
          avatarYolu={profil.avatarYolu ?? null}
          yedekAdres={null}
          onProfil={() => onNavigate('/cv')}
          onPaylasimlar={() => onNavigate('/cv')}
          onAyarlar={() => onNavigate('/cv')}
          onPaylasimYap={() => onNavigate('/agim')}
        />
        {bakan && bakanKaydi && <ProfilUygunIlanlar ogrenci={bakanKaydi} ilanlar={katalogIlanlari} onNavigate={onNavigate} />}
      </div>
    ) : undefined;
  /*
    BAŞKASININ PROFİLİ YÜKLENİRKEN SÜTUNLARIN YERİ AYRILI (29 Aralık 2026,
    kullanıcı sayfa oynamasını istemiyor). İskelet ortada tek başınayken
    profil gelince orta sütun 1280'de 191 piksel sola kayıyordu; iskeletin
    kabı, dolgusu ve sütunları hazır dalla aynı. Hangi profilin geleceği,
    hatta gelip gelmeyeceği burada bilinmiyor: iskelet her ad için aynı.
  */
  const ziyaretciIskeleti = () => (
    <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} {...PROFIL_KABUGU}>
      <ProfilSayfaDuzeni solSutun={bakaninSolSutunu ?? <SutunYerTutucu />} yanSutun={<SutunYerTutucu />} yukleniyor>
        {/* Telefonda kap kenarsız; iskelet kartları kenara yapışmasın. */}
        <div className="max-sm:px-4 max-sm:pt-6">
          <ProfilIskeleti />
        </div>
      </ProfilSayfaDuzeni>
    </SayfaKabugu>
  );

  if (!oturumHazir) {
    /*
      Oturum daha okunuyor. Depoda izi varsa bakan büyük olasılıkla
      oturumlu: sütunlar ilk çizimden ayrılıyor. İz yoksa misafir, ortalı.
    */
    if (!gomulu && rotaAdi !== null && oturumIziVar(window.location, () => Object.keys(window.localStorage)))
      return ziyaretciIskeleti();
    return kabuk(<ProfilIskeleti kip={iskeletKipi} />);
  }

  /* YETKİSİZ (1): oturum yok. Sosyal profil giriş yapmış kullanıcıya açık. */
  if (!kullaniciId) {
    return kabuk(
      <div className={`${KART} space-y-3 text-center`}>
          <h1 className="text-lg font-extrabold text-gray-900">Sosyal profil için giriş gerekiyor</h1>
          <p className="text-sm leading-relaxed text-gray-600">
            Profiller yalnızca giriş yapmış kullanıcılara açık.
          </p>
        {onGirisGerekli && (
          <button type="button" onClick={onGirisGerekli} className={BIRINCIL_EYLEM}>
            Giriş yap
          </button>
        )}
      </div>,
    );
  }

  if (profilDurumu === 'yukleniyor') {
    if (!gomulu && rotaAdi !== null) return ziyaretciIskeleti();
    return kabuk(<ProfilIskeleti kip={iskeletKipi} />);
  }

  /* HATA: boş durumla karıştırılmıyor. */
  if (profilDurumu === 'hata') {
    return kabuk(
      <div className={`${KART} space-y-3 text-center`} role="alert">
        {/*
          Gömülü kipte de `h2` değil `h1` değil — başlık düzeyi sayfanın
          değil bloğun işi. Birleşik ekranda sayfanın `h1`i sol sütundaki
          ada ait; burada `p` yeterli olurdu ama hata bloğunun kendi adı
          okunabilsin diye başlık korunuyor ve gömülü kipte `h2`ye
          iniyor.
        */}
        {gomulu ? (
          <h2 className="text-base font-extrabold text-gray-900">Portfolyon alınamadı</h2>
        ) : (
          <h1 className="text-lg font-extrabold text-gray-900">Profil bilgileri alınamadı</h1>
        )}
        <p className="text-sm leading-relaxed text-gray-600">
          Sunucudan cevap alınamadı. Profilinde bir değişiklik olmadı.
        </p>
        <button
          type="button"
          onClick={() => setProfilDeneme((sayi) => sayi + 1)}
          className={IKINCIL}
        >
          Yeniden dene
        </button>
      </div>,
    );
  }

  /*
    ZİYARETÇİ DALI

    Adresteki ad bu oturuma ait değil. Dört durumun dördü de burada:
    yükleniyor / hazır / hata / yok. "yok" üç ayrı sebebi kapsıyor —
    böyle bir ad yok, profil sana kapalı, farklı alandasınız — ve üçü de
    AYNI güvenli ekrana çıkıyor. Ayrı cümleler adres çubuğunu bir kullanıcı
    adı sözlüğüne çevirirdi.
  */
  if (ziyaretciYolu) {
    if (ziyaretciDurumu === 'yukleniyor') {
      /*
        İSKELET DE HAZIR DURUMLA AYNI GENİŞLİKTE

        İskeletin kendi gerekçesi "içerik gelince sayfa zıplamıyor".
        Aşağıdaki hazır dal `SAYFA_GENISLIGI`ne çıkınca bu iddia genişlik
        ekseninde yanlış hale geldi: iskelet varsayılan `max-w-3xl`te
        çiziliyor, profil gelince kap bir anda site genişliğine atlıyordu.
        İskeletin işi tam olarak gelecek yerleşimin yerini tutmak; değer de
        bu yüzden aynı yerden, `src/lib/duzen`den geliyor.

        Hata kartı bilerek bunun dışında: orada yerini tutacak bir ızgara
        yok, ortalanmış tek bir kart geniş kapta gereksiz yayılırdı.
      */
      return ziyaretciIskeleti();
    }
    if (ziyaretciDurumu === 'hata') {
      return (
        <SayfaKabugu>
          <div className={`${KART} space-y-3 text-center`} role="alert">
            <h1 className="text-lg font-extrabold text-gray-900">Profil bilgileri alınamadı</h1>
            <p className="text-sm leading-relaxed text-gray-600">
              Sunucudan cevap alınamadı. Yeniden deneyebilirsin.
            </p>
          </div>
        </SayfaKabugu>
      );
    }
    if (ziyaretciDurumu === 'yok') {
      return <GuvenliEkran onNavigate={onNavigate} kendiAdi={profil?.kullaniciAdi ?? null} />;
    }
    /*
      ŞİRKET SAYFASI — AYNI ROTA, BAŞKA GÖRÜNÜM

      Satırın `sirket_id`si doluysa (20261014010000) bu bir şirket sayfası:
      okul/bölüm/sınıf yok, sektör · konum var, "Şirket hesabı" etiketi,
      ilanlar ve şirket paylaşımları. Aynı iki adım (ad → kimlik → satır)
      ve aynı RLS kapısından geçti; yalnız çizilen bileşen değişiyor.
      Paylaşımlar ve sayaç yukarıdaki okumalardan geliyor; ikinci kez
      sorulmuyor. Sahip nesnesi verilmiyor: ziyaretçi dalı.
    */
    if (ziyaretciDurumu === 'hazir' && ziyaretciProfili && ziyaretciProfili.sirketId) {
      return (
        <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} {...PROFIL_KABUGU}>
          <ProfilSayfaDuzeni yanSutun={bakaninYanSutunu} yukleniyor={paylasimDurumu === 'yukleniyor'}>
          <React.Suspense fallback={<ProfilIskeleti />}>
            <SirketSayfasi
              profil={ziyaretciProfili}
              paylasimlar={paylasimlar}
              paylasimDurumu={paylasimDurumu}
              paylasimSayaci={
                sayacDurumu === 'hazir' && sayaclar
                  ? { durum: 'hazir', deger: sayaclar.paylasim }
                  : sayacDurumu === 'yukleniyor'
                    ? { durum: 'yukleniyor' }
                    : { durum: 'hata' }
              }
              /* Aynı RPC satırının `takipci` sütunu; ikinci bir sayaç çağrısı yok. */
              takipciSayaci={
                sayacDurumu === 'hazir' && sayaclar
                  ? { durum: 'hazir', deger: sayaclar.takipci }
                  : sayacDurumu === 'yukleniyor'
                    ? { durum: 'yukleniyor' }
                    : { durum: 'hata' }
              }
              /* Takip düğmesi bakanın kimliğini istiyor; ziyaretçi dalı, sahip değil. */
              bakanId={kullaniciId}
              onPaylasimlariYenile={() => setPaylasimDeneme((sayi) => sayi + 1)}
              onNavigate={onNavigate}
              bildirim={bildirim}
              /*
                "Profili paylaş" ikonu (X mobil kalıbı): öğrenci
                ziyaretçisindeki AYNI `paylas`; yalnız yayındaki profil —
                yayında olmayanın adresi alıcıda açılmaz. Sonuç cümlesi
                başlıktaki `bildirim` satırında.
              */
              onPaylas={
                ziyaretciProfili.yayindaMi
                  ? () => void paylas(ziyaretciProfili.kullaniciAdi)
                  : undefined
              }
            />
          </React.Suspense>
          </ProfilSayfaDuzeni>
        </SayfaKabugu>
      );
    }
    if (ziyaretciDurumu === 'hazir' && ziyaretciProfili) {
      return (
        /*
          ZİYARETÇİ PROFİLİ SİTE GENİŞLİĞİNDE

          `SayfaKabugu`nun varsayılanı `max-w-3xl`: uzun metin okuma
          genişliği. Bu ekran metin değil, solda kimlik kartı sağda kare
          ızgara. 3xl'de ölçülen: sol kart ~219 piksel, ızgara hücresi
          ~143 piksel; ad ve rozet truncate oluyordu.

          Sahibin kendi ekranı App'in ana alanında çiziliyor ve orası zaten
          `SAYFA_GENISLIGI`. Aynı tasarımın iki yüzü aynı genişlikte durmak
          zorunda; değer de dosya dosya değil, `src/lib/duzen`de tek yerde.
        */
        /*
          Genişlik main'den, telefondaki kenarsızlık buradan: ikisi
          birbirinin yerine geçmiyor. `SAYFA_GENISLIGI` geniş ekranda iki
          sütunun sıkışmasını önlüyor; `PROFIL_KABUGU` telefonda yan
          boşluğu kaldırıp üst bloğu ekranın kenarına yaslıyor.
        */
        <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} {...PROFIL_KABUGU}>
          {/*
            BAŞKASININ PROFİLİNDE BAKANIN KAMPÜSÜ YOK (8 Aralık 2026, kullanıcı
            kararı): sol sütundaki "Üniversiten" paneli bakanın kendi okulunu
            gösteriyordu; başlıkta bakılan kişinin okulu yazarken aynı sayfada
            iki farklı üniversite okunuyordu. Kampüsüm kendi sayfasında duruyor.
          */}
          {/*
            20 Aralık 2026 (kullanıcı isteği: "kendi profilim gibi olsun"):
            solda bakanın kendi profil menüsü, sağda bakılan kişinin
            Hakkında ve ortak kulüpleri; içerik sekmeli.
          */}
          <ProfilSayfaDuzeni
            solSutun={bakaninSolSutunu}
            yukleniyor={paylasimDurumu === 'yukleniyor'}
            yanSutunUzun={Boolean(bakan)}
            yanSutun={kullaniciId ? <ZiyaretciYanSutun profil={ziyaretciProfili} onNavigate={onNavigate} yetenekler={gosterilenVitrin?.yetenekler} bakan={bakan} /> : undefined}
          >
          <SosyalProfilGorunumu
            profil={ziyaretciProfili}
            sahibiMi={false}
            kampusPaneli={undefined}
            yetenekler={gosterilenVitrin?.yetenekler}
            oneCikanId={gosterilenVitrin?.oneCikanId ?? null}
            bakanId={kullaniciId}
            onNavigate={onNavigate}
            /*
              MESAJ (20261107010000): mesajlaşmanın arka ucu geldi, düğme
              artık veriliyor. Koşullar sunucunun kuralının yansıması
              (`ogrenci_sosyal_mi`, 'kendine-mesaj-yok'):
                - bakan oturumlu ÖĞRENCİ: kendi sosyal satırı var ve
                  `sirketId` boş,
                - hedef öğrenci: `sirketId` boş,
                - kendisi değil,
                - adresi var (kullanıcı adı).
              Şirket sayfasında hiç verilmiyor (şimdilik yalnız öğrenciler).
            */
            onMesaj={
              kullaniciId &&
              profil &&
              !profil.sirketId &&
              !ziyaretciProfili.sirketId &&
              ziyaretciProfili.profilId !== kullaniciId &&
              ziyaretciProfili.kullaniciAdi
                ? () => onNavigate(`/mesajlar/${encodeURIComponent(ziyaretciProfili.kullaniciAdi as string)}`)
                : undefined
            }
            okul={ziyaretciOkulu}
            okulBekliyor={okulSorulacakKimlik !== null && okulCevabi !== okulSorulacakKimlik}
            /*
              Fotoğraf görüntüleyicisinin "Paylaş"ı: bakılan profilin
              adresi, sahibin menüsüyle AYNI `paylas`. Yalnız yayındaki
              profil — yayında olmayanın adresi alıcıda açılmaz.
              Sonuç cümlesi (`bildirim`) başlıktaki durum satırında.
            */
            onPaylas={
              ziyaretciProfili.yayindaMi
                ? () => void paylas(ziyaretciProfili.kullaniciAdi)
                : undefined
            }
            bildirim={bildirim}
            sayaclar={sayaclar}
            sayacDurumu={sayacDurumu}
            paylasimlar={paylasimlar}
            paylasimDurumu={paylasimDurumu}
            onPaylasimlariYenile={() => setPaylasimDeneme((sayi) => sayi + 1)}
            topluluktan={
              bakan && paylasimSahibi === ziyaretciProfili.profilId ? (
                <ProfildeTopluluk
                  kullaniciId={bakan.kullaniciId}
                  ogrenciAvatarAdresi={bakanKaydi?.avatarUrl ?? null}
                  onNavigate={onNavigate}
                />
              ) : undefined
            }
          />
          </ProfilSayfaDuzeni>
        </SayfaKabugu>
      );
    }
    /* Beklenmeyen ara durum da aynı güvenli ekrana çıkıyor: boş bir sayfa
       ya da farklı bir cümle, hedefe göre değişen bir cevap olurdu. */
    return <GuvenliEkran onNavigate={onNavigate} kendiAdi={profil?.kullaniciAdi ?? null} />;
  }

  /*
    SATIR YOK: KURULUM DEĞİL, DÜRÜST HATA

    Burada `SosyalProfilKurulum` çiziliyordu ve kullanıcı kendi sosyal
    profilini elle kuruyordu. O ekranın sorduğu sorunun karşılığı kalmadı:
    20260926050000 öğrenci kaydı tamamlanınca sosyal profili ve kullanıcı
    adını SUNUCUDA açıyor — ad kayıtta, bölüm öğrenci profilinde.

    Buraya düşmek artık normal bir yol değil, bir ARIZA. İki kip de AYNI
    kutuyu çiziyor (`SosyalProfilHazirDegil`) ve kutu tek yerde tanımlı:
    iki kopya olsaydı biri değiştiğinde aynı arıza iki ekranda iki farklı
    cümleyle okunurdu. Başlık düzeyi farklı çünkü gömülü kipte sayfanın
    `h1`i sol sütundaki ada ait.
  */
  if (!profilTamMi) {
    /*
      Fotoğraf parçası: sosyal satır yokken yükleme yapılamıyor (yol
      sosyal satıra yazılıyor). Kart yedek fotoğrafla ve adla duruyor;
      arıza kutusunu 'sosyal' parçası zaten gösteriyor, iki kez değil.
    */
    if (fotografParcasi) {
      return <FotografKimligi ad={fotografKartiAdi ?? ''} yol={null} yedekAdres={ogrenciAvatarAdresi} ek={fotografKartiEk} />;
    }
    if (gomulu) {
      return kabuk(
        <SosyalProfilHazirDegil
          altBaslik
          onTamamlandi={() => setProfilDeneme((sayi) => sayi + 1)}
        />,
      );
    }
    if (rotaAdi === null) {
      return kabuk(
        <SosyalProfilHazirDegil onTamamlandi={() => setProfilDeneme((sayi) => sayi + 1)} />,
      );
    }
    /* Profili olmayan kullanıcı başkasının adresine gitmişse: güvenli ekran. */
    return <GuvenliEkran onNavigate={onNavigate} />;
  }

  /*
    YÖNLENDİRME UÇUŞTA — O KARE İÇİN İSKELET

    Ayrı adresteki sahip (hem `/profil` hem `/profil/<kendi adı>`)
    birleşik ekrana gidiyor ve yönlendirme effect içinde. Aradaki tek
    karede iskelet çiziliyor; profil görünümünü çizip hemen kaldırmak,
    kullanıcıya bir kare için görünüp kaybolan bir ekran gösterirdi.

    Gömülü kipte yönlendirme YOK: koşul `!gomulu` ile başlıyor.
  */
  if (!gomulu) {
    return kabuk(<ProfilIskeleti />);
  }

  /*
    YETKİSİZ (2): adresteki ad bu oturuma ait değil.

    Bu satıra artık yalnız gömülü kip ulaşıyor; ayrı adreste sahip
    yukarıda yönlendiriliyor, sahip olmayan da ziyaretçi dalında
    karşılanıyor. Koşul yine de duruyor: `sahibiMi` false iken aşağıdaki
    sahibe özel ekranların hiçbiri DOM'a girmemeli ve bunu bir yorumla
    değil, gerçek bir dalla garanti ediyoruz.
  */
  if (!sahibiMi) {
    return <GuvenliEkran onNavigate={onNavigate} kendiAdi={profil?.kullaniciAdi ?? null} />;
  }

  /*
    DÜZENLEME KİPİ — TEK EKRANIN SOSYAL BÖLÜMÜ

    `/cv` düzenlemeye geçtiğinde sağ sütun bu dalı çiziyor: öğrenci
    bölümlerinin altında, kendi başlıkları ve kendi kaydetme eylemleriyle.

    KAYIT ATOMİK DEĞİL VE ÖYLE GÖSTERİLMİYOR. Öğrenci alanları
    `student_profiles`e, buradaki alanlar `social_profiles`a yazılıyor;
    kullanıcı adı ve fotoğraf ise kendi yazmaları. Tek bir "Kaydet"
    düğmesi tek bir başarı cümlesi iddia ederdi ve yarısı başarılı bir
    gönderimde o cümle YALAN olurdu. Bu yüzden her bloğun kendi
    gönderimi, kendi durumu ve kendi hata satırı var; ortak bir hata
    şeridi yok.

    FOTOĞRAF DA BURADA. Değiştirme ve kaldırma dişli menüsündeydi; ikisi
    de profilin kendisini değiştiriyor, yani düzenlemenin işi. Menüde
    kalsaydı aynı işin iki kapısı olurdu.

    Dal `if (!sahibiMi) return <GuvenliEkran/>` satırından SONRA geliyor:
    başkasının profilinde bu form DOM'a hiç girmiyor. Sunucu tarafı da
    aynı sınırı ikinci kez çiziyor (`avatar_yolu_kilidi`, 20260924040000);
    arayüzde gizlemek tek başına bir güvenlik sınırı olmazdı.
  */
  if (duzenlemeKipi) {
    /*
      Yükleme ekranı kırpma tuvaliyle birlikte geliyor ve formun yanına
      sığmıyor; kendi katmanında açılıyor. Geri satırı burada VAR çünkü
      dönülecek yer sayfanın kendisi değil, bir üstteki form.
    */
    if (gorunum === 'fotograf') {
      return kabuk(
        <ProfilFotografiYukleme
          kullaniciId={kullaniciId}
          ad={profil!.gorunenAd ?? `@${profil!.kullaniciAdi}`}
          mevcutYol={profil!.avatarYolu}
          yedekAdres={ogrenciAvatarAdresi}
          onVazgec={() => setGorunum('profil')}
          onKaydedildi={(yeniYol) => {
            /*
              Yerel durum ancak sunucu `avatar_path`i yazdıktan sonra
              güncelleniyor. İyimser bir güncelleme, kaydedilmemiş bir
              fotoğrafı profilde göstermek olurdu.
            */
            setProfil((onceki) => (onceki ? { ...onceki, avatarYolu: yeniYol } : onceki));
            /*
              Başarısız bir KALDIRMA denemesinin cümlesi burada siliniyor:
              yeni fotoğraf kaydedildikten sonra "fotoğrafın duruyor"
              satırı artık başka bir fotoğrafı anlatırdı.
            */
            setFotografKaldirmaDurumu('bekliyor');
            setGorunum('profil');
            setBildirim('Profil fotoğrafın güncellendi.');
            window.setTimeout(() => setBildirim(null), 2500);
          }}
        />,
        () => setGorunum('profil'),
      );
    }

    /*
      KAPAK YÜKLEME — fotoğraf ekranıyla aynı katman, aynı geri satırı.
      Tek giriş düzenleme ekranındaki "Kapak fotoğrafın" bölümü; dişli
      menüsünde ya da görüntüleyicide ikinci bir kapı yok.
    */
    if (gorunum === 'kapak') {
      return kabuk(
        <KapakFotografiYukleme
          kullaniciId={kullaniciId}
          ad={profil!.gorunenAd ?? `@${profil!.kullaniciAdi}`}
          mevcutYol={profil!.kapakFotografiYolu}
          onVazgec={() => setGorunum('profil')}
          onKaydedildi={kapakKaydedildi}
        />,
        () => setGorunum('profil'),
      );
    }

    /*
      BÖLÜM / ALAN TALEBİ — FORMUN ÜSTÜNDE, KENDİ KATMANINDA

      Formun içine gömülemezdi: `BolumTalebi` kendi `<form>`unu taşıyor ve
      iç içe form geçersiz HTML. Geri satırı VAR çünkü dönülecek yer
      sayfanın kendisi değil, bir üstteki düzenleme formu — fotoğraf
      yükleme ekranıyla aynı kalıp.

      `talepKipi` null'a düştüyse (bölüm ya da alan sunucuda tamamlandı)
      ekran açılmıyor: yapılacak işi kalmamış kullanıcıya talep formu
      göstermek, olmayan bir eksikliği varmış gibi göstermek olurdu.
    */
    if (gorunum === 'talep' && talepKipi) {
      return kabuk(
        <BolumTalebi
          kip={talepKipi}
          kullaniciId={kullaniciId}
          /*
            Kimlik yalnız `alan-tanimsiz` kipinde anlamlı: orada katalog
            satırı VAR ve yönetimin işi ona alan eşlemek. `bolum-yok`
            kipinde eşleşen satır olmadığı için uydurulmuyor.
          */
          bolum={
            talepKipi === 'alan-tanimsiz' && profil!.bolumId && profil!.bolumAdi
              ? { id: profil!.bolumId, ad: profil!.bolumAdi }
              : null
          }
          onGeri={() => setGorunum('profil')}
        />,
        () => setGorunum('profil'),
      );
    }

    /*
      FOTOĞRAF PARÇASI — "Profilini düzenle" sayfasının üstündeki kart.
      Fotoğraf sayfada yalnız burada düzenleniyor; yükleme yukarıdaki
      `gorunum === 'fotograf'` dalında, bu kartın yerinde açılıyor.
    */
    if (duzenlemeParcasi === 'fotograf') {
      const kartAdi = fotografKartiAdi || profil!.gorunenAd || `@${profil!.kullaniciAdi}`;
      const fotografYok = profilFotografi(profil!.avatarYolu, ogrenciAvatarAdresi).tur === 'yok';
      return (
        <FotografKimligi
          ad={kartAdi}
          yol={profil!.avatarYolu}
          yedekAdres={ogrenciAvatarAdresi}
          fotografYok={fotografYok}
          onDegistir={() => setGorunum('fotograf')}
          ek={fotografKartiEk}
        >
          {/* Kaldırma yalnız `avatar_path` varken; yedek adres kaldırılamaz (aşağıdaki gerekçe). */}
          {profil!.avatarYolu && (
            <button
              type="button"
              onClick={fotografiKaldir}
              disabled={fotografKaldirmaDurumu === 'gonderiliyor'}
              className={`inline-flex min-h-11 cursor-pointer items-center text-xs font-semibold text-gray-600 hover:underline disabled:opacity-40 lg:min-h-6 ${ODAK_HALKASI}`}
            >
              {fotografKaldirmaDurumu === 'gonderiliyor' ? 'Kaldırılıyor…' : 'Fotoğrafı kaldır'}
            </button>
          )}
          {fotografKaldirmaDurumu === 'hata' && (
            <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">
              Profil fotoğrafın kaldırılamadı; fotoğrafın duruyor. Yeniden deneyebilirsin.
            </p>
          )}
          {bildirim && (
            <p role="status" className="text-sm font-semibold text-gray-700">
              {bildirim}
            </p>
          )}
        </FotografKimligi>
      );
    }

    return (
      <div className="min-w-0 space-y-4">
        {duzenlemeParcasi !== 'sosyal' && (
        <section aria-labelledby="sosyal-fotograf-basligi" className={`${KART} space-y-3`}>
          {/* Sayfanın `h1`i `/cv` ekranında; bölüm başlıkları `h2`. */}
          <h2
            id="sosyal-fotograf-basligi"
            className="text-base font-extrabold tracking-tight text-gray-900"
          >
            Profil fotoğrafın
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {/*
              Fotoğrafın kendisi çiziliyor, yer tutucu bir daire değil:
              `ProfilFotografi` yol yokken baş harfleri gösteriyor ve
              "fotoğrafın yok" bilgisi de gerçek.
            */}
            <ProfilFotografi
              ad={profil!.gorunenAd ?? `@${profil!.kullaniciAdi}`}
              yol={profil!.avatarYolu}
              /*
                Eski kamera düğmesiyle yüklenmiş fotoğraf yedek: bu blok
                tek yükleme yeri olduğu için, yolu olmayan kullanıcıya
                "fotoğrafın yok" demek YANLIŞ olurdu — fotoğrafı var,
                başka kolonda duruyor.
              */
              yedekAdres={ogrenciAvatarAdresi}
              className="h-16 w-16 shrink-0 rounded-full"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setGorunum('fotograf')} className={IKINCIL}>
                {/*
                  Etiket EKRANDA GÖRÜNENE göre: yedek adresten bir fotoğraf
                  çiziliyorsa yapılacak iş "ekle" değil "değiştir".
                */}
                {profilFotografi(profil!.avatarYolu, ogrenciAvatarAdresi).tur === 'yok'
                  ? 'Fotoğraf ekle'
                  : 'Fotoğrafı değiştir'}
              </button>
              {/*
                Kaldırma yalnız `avatar_path` VARKEN çiziliyor: olmayan bir
                dosyayı silen bir düğme, hiçbir zaman çalışmayacak bir
                eylem sunmak olurdu.

                YEDEK ADRES BU DÜĞMEYİ AÇMIYOR. Kaldırma yalnız
                `avatar_path`i null'a çekiyor; ekranda görünen fotoğraf
                `student_profiles.avatar_url`den geliyorsa düğme hiçbir
                şeyi kaldırmaz ve kullanıcı kaldırılmamış bir fotoğrafı
                kaldırdığını sanırdı.
              */}
              {profil!.avatarYolu && (
                <button
                  type="button"
                  onClick={fotografiKaldir}
                  disabled={fotografKaldirmaDurumu === 'gonderiliyor'}
                  className={`${IKINCIL} disabled:opacity-40`}
                >
                  {fotografKaldirmaDurumu === 'gonderiliyor' ? 'Kaldırılıyor…' : 'Fotoğrafı kaldır'}
                </button>
              )}
            </div>
          </div>

          {/*
            Hata ve bildirim bu bloğun İÇİNDE: fotoğraf yazması ayrı bir
            yazma ve sonucu, aşağıdaki form alanlarının sonucuyla
            karıştırılmamalı.
          */}
          {fotografKaldirmaDurumu === 'hata' && (
            <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">
              Profil fotoğrafın kaldırılamadı; fotoğrafın duruyor. Yeniden deneyebilirsin.
            </p>
          )}
          {bildirim && (
            <p role="status" className="text-sm font-semibold text-gray-700">
              {bildirim}
            </p>
          )}
        </section>
        )}

        {/*
          KAPAK FOTOĞRAFIN — "Profil fotoğrafın" bölümünün kalıbı

          Aynı sıra: önizleme, "ekle/değiştir", yalnız `kapak_path` varken
          "kaldır", hata ve bildirim bloğun içinde. Önizleme gerçek kapak
          (`KapakFotografi`); kapak yoksa nötr bant ve yanındaki düğme
          "Kapak ekle" diyor — yer tutucu bir görsel çizilmiyor.

          Önizleme dar (`w-40`, 160×53): bu blok yalnız neyin kayıtlı
          olduğunu hatırlatıyor, kırpma ve büyük önizleme yükleme
          ekranında.
        */}
        <section aria-labelledby="sosyal-kapak-basligi" className={`${KART} space-y-3`}>
          <h2 id="sosyal-kapak-basligi" className="text-base font-extrabold tracking-tight text-gray-900">
            Kapak fotoğrafın
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <KapakFotografi
              ad={profil!.gorunenAd ?? `@${profil!.kullaniciAdi}`}
              yol={profil!.kapakFotografiYolu}
              className="w-40 shrink-0 rounded-lg"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setGorunum('kapak')} className={IKINCIL}>
                {profil!.kapakFotografiYolu ? 'Kapağı değiştir' : 'Kapak ekle'}
              </button>
              {/* Olmayan bir dosyayı silen düğme çizilmiyor — fotoğraftaki kuralın aynısı. */}
              {profil!.kapakFotografiYolu && (
                <button
                  type="button"
                  onClick={kapagiKaldir}
                  disabled={kapakKaldirmaDurumu === 'gonderiliyor'}
                  className={`${IKINCIL} disabled:opacity-40`}
                >
                  {kapakKaldirmaDurumu === 'gonderiliyor' ? 'Kaldırılıyor…' : 'Kapağı kaldır'}
                </button>
              )}
            </div>
          </div>
          {kapakKaldirmaDurumu === 'hata' && (
            <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">
              Kapak fotoğrafın kaldırılamadı; kapağın duruyor. Yeniden deneyebilirsin.
            </p>
          )}
          {kapakBildirimi && (
            <p role="status" className="text-sm font-semibold text-gray-700">
              {kapakBildirimi}
            </p>
          )}
        </section>

        <SosyalProfilDuzenleme
          kullaniciId={kullaniciId}
          profil={profil as SosyalProfil}
          /*
            Kaydettikten sonra ekran KAPANMIYOR: kullanıcı aynı düzenleme
            ekranında, öğrenci bölümlerinin altında duruyor. Yerel satır
            yalnız sunucu kabul ettikten sonra güncelleniyor.
          */
          onKaydedildi={(girdi) =>
            setProfil((onceki) => (onceki ? { ...onceki, ...girdi } : onceki))
          }
          /*
            Ad ayrı bir geri çağrı çünkü ayrı bir yazma:
            `sosyalProfilGuncelle` değil kendi RPC'si. İkisini tek geri
            çağrıda toplamak, hangi yazmanın başarılı olduğunu
            belirsizleştirirdi.
          */
          onKullaniciAdiDegisti={(yeniAd) =>
            setProfil((onceki) => (onceki ? { ...onceki, kullaniciAdi: yeniAd } : onceki))
          }
          /*
            Talep satırı yalnız eksiklik varken çiziliyor; `null` geçince
            bölüm/alan kartında hiçbir ek satır DOM'a girmiyor.
          */
          talepKipi={talepKipi}
          onTalepAc={() => setGorunum('talep')}
        />
      </div>
    );
  }

  /*
    PAYLAŞIM OLUŞTURMA — SAHİP DALININ İÇİNDE

    Bu dal, yukarıdaki `if (!sahibiMi) return <GuvenliEkran/>` satırından
    SONRA geliyor: ziyaretçi bu koda hiç ulaşmıyor ve ekran DOM'a hiç
    girmiyor. Görünürlüğü bir bayrakla gizlemek yetmezdi — gizlenmiş bir
    ekran klavyeyle ve adres durumuyla bulunur.
  */
  const paylasimEkrani = (
      <PaylasimOlustur
          onMesgulDegisti={setBesteciMesgul}
          onVazgec={() => setGorunum('profil')}
          onTamamlandi={() => {
            /*
              Bu geri çağrı YALNIZ `sosyal_paylasim_tamamla` döndükten
              sonra çalışıyor; bildirim de o yüzden burada. Daha erken
              bir "paylaşıldı" cümlesi, henüz kimseye görünmeyen bir
              taslağı yayımlanmış göstermek olurdu.
            */
            paylasimlariTazele();
            setGorunum('profil');
            /*
              Cümle "yayımlandı" DEMİYOR: bu üründe "yayın" sözcüğü
              profilin topluluk üyeliğini anlatıyor ve paylaşımın
              eklenmesiyle karıştırılmamalı. Ekran metinleri bu ayrımı
              baştan beri koruyor.
            */
            setBildirim('Paylaşımın eklendi.');
            window.setTimeout(() => setBildirim(null), 2500);
          }}
      />
  );
  if (gorunum === 'paylasimOlustur' && !telefonda) {
    return kabuk(paylasimEkrani, () => setGorunum('profil'));
  }

  /*
    KENDİ LİSTELERİ — ÜÇÜ DE SAHİP DALININ İÇİNDE

    Fotoğraf ve paylaşım ekranlarıyla aynı yerde: `if (!sahibiMi) return
    <GuvenliEkran/>` satırından SONRA. Ekran DOM'a hiç girmiyor, bir
    bayrakla gizlenmiyor. Sunucu tarafı da aynı sınırı ikinci kez
    çiziyor: `post_saves` yalnız satırın sahibine açık, arşiv satırı
    yalnız `author_id = auth.uid()` dalından dönüyor.

    Geri dönüş `onBack` ile profile: geçmişe kayıt eklenmiyor çünkü bu
    ekranların kendi adresi yok — olmayan bir adrese geçmiş yazmak, geri
    tuşunu boş bir sayfaya götürürdü.
  */
  if (gorunum === 'begendiklerim' || gorunum === 'kaydedilenler' || gorunum === 'arsiv') {
    return kabuk(
      <SahipListesi
          kip={
            gorunum === 'begendiklerim' ? 'begeni' : gorunum === 'kaydedilenler' ? 'kayit' : 'arsiv'
          }
          /* Kimlik OTURUMDAN; adresteki kullanıcı adından değil. */
          kullaniciId={kullaniciId}
          /*
            Geri yükleme profil ızgarasını ve "Paylaşım" sayacını
            değiştiriyor. İki sayının aynı ekranda ayrışmaması için ikisi
            de sunucudan yeniden okunuyor; istemcide artırılmıyor.
          */
          onGeriYuklendi={paylasimlariTazele}
      />,
      () => setGorunum('profil'),
    );
  }

  /*
    SAHİBİN PORTFOLYOSU — BİRLEŞİK EKRANIN SAĞ SÜTUNU

    `SosyalProfilGorunumu` burada ÇİZİLMİYOR. O bileşen kimlik alanlarını
    (fotoğraf, ad, kullanıcı adı, alan rozeti, bölüm, biyografi) da
    çiziyor ve birleşik ekranda o bilgilerin hepsi SOL sütunda, profil
    kartında duruyor — ikisini birden çizmek aynı kimliği aynı ekranda iki
    kez göstermek olurdu. Ziyaretçi görünümü (`/profil/<kullaniciadi>`)
    o bileşeni kullanmaya devam ediyor ve kendi sol sütununu KENDİ
    içinde kuruyor: orada kimlik kartı herkese açık alanlardan oluşuyor,
    burada ise sol sütun CV/profil kartı — iki farklı içerik, aynı
    iskelet.

    SAYAÇLAR VE EYLEMLER BURADA DEĞİL

    Sağ sütunun üstünde "N Paylaşım · N Bağlantı", "Paylaş" ve dişli
    menüsü duruyordu (`PortfolyoUstSatiri`). Sol sütundaki kimlik kartı
    zaten üç sayaç ve bir eylem satırı çiziyor; aynı ekranda iki ayrı
    sayaç şeridi ve iki ayrı eylem bölgesi vardı. İkisi tek şeride ve tek
    eylem alanına indi — kartın içine. Veri buradan gidiyor
    (`onPortfolyoSatiri`); sağ sütun doğrudan ızgarayla başlıyor.

    SIRA: (gerekiyorsa) eksik eylemin açıklaması, hata cümleleri ve
    bildirim, sonra ızgara. Açıklama ızgaranın ÜSTÜNDE çünkü "Paylaş"
    düğmesinin neden olmadığını o anlatıyor; altta kalsaydı boş ızgaranın
    arkasına düşerdi.

    Izgara `gorunum="sade"`: hücre çıplak kare fotoğraf. Açıklama ve tarih
    ayrıntı katmanında (`PaylasimDetayi`) duruyor ve o katman ızgaranın
    kendi içinden açılıyor — beğeni, kaydetme ve arşivleme orada zaten
    çalışıyor.
  */
  const kutuAvatari = (
    <ProfilFotografi
      ad={profil?.gorunenAd ?? profil?.kullaniciAdi ?? 'Sen'}
      yol={profil?.avatarYolu ?? null}
      className="h-11 w-11 shrink-0 rounded-full text-sm"
    />
  );
  /*
    Yapışkan çubuktan sekme değişince içerik çubuğun hemen altından başlıyor.
    Yukarı kayınca site başlığı da geri geliyor; hesap onun boyunu katıyor.
  */
  const sekmeSec = (id: 'liste' | 'medya' | 'hakkinda') => {
    setProfilSekmesi(id);
    const kok = document.documentElement;
    if (!telefonda || !kok.style.getPropertyValue('--site-basligi')) return;
    window.requestAnimationFrame(() => {
      const capa = sekmeCapasi.current?.getBoundingClientRect();
      const cubuk = document.querySelector('[data-profil-cubugu] [role="tablist"]')?.parentElement?.offsetTop ?? 0;
      const baslik = parseFloat(kok.style.getPropertyValue('--site-basligi-boyu')) || 0;
      if (capa) window.scrollTo(0, window.scrollY + capa.top - cubuk - baslik + 1);
    });
  };
  /*
    YAPIŞKAN ÇUBUKTAKİ "+ PAYLAŞ" YAZI KUTUSUNU AÇIYOR (29 Aralık 2026,
    kullanıcı onayı): fotoğraf ekranı yalnız yazı paylaşmak isteyene uymuyordu.

    HER ŞEY DOKUNUŞUN İÇİNDE, EŞZAMANLI: iOS klavyeyi yalnız dokunma olayının
    içinde verilen odakta açıyor. Kutu "Hakkında" sekmesinde gizli ve gizli öğe
    odak almıyor; sekme bu yüzden `flushSync` ile hemen çiziliyor.
  */
  const yaziKutusunuAc = () => {
    flushSync(() => setProfilSekmesi('liste'));
    const metin = document.getElementById('profil-paylasim-metni');
    const hedef = engelRef.current ?? metin;
    const cubuk = document.querySelector<HTMLElement>('[data-profil-cubugu]');
    if (!hedef) return;
    const baslik = parseFloat(document.documentElement.style.getPropertyValue('--site-basligi-boyu')) || 0;
    const ust = hedef.getBoundingClientRect().top - (cubuk?.offsetHeight ?? 0) - baslik - 8;
    window.scrollTo({ top: window.scrollY + ust, behavior: 'instant' });
    hedef.focus({ preventScroll: true });
  };
  const sekmeler = (
    <div role="tablist" aria-label="Profil içerikleri" className="flex">
      {(
        [
          { id: 'liste', etiket: 'Paylaşımlar', ikon: SquarePen },
          { id: 'medya', etiket: 'Medya', ikon: ImageIcon },
          ...(hakkindaIcerigi ? [{ id: 'hakkinda', etiket: 'Hakkında', ikon: Info }] : []),
        ] as const
      ).map((t) => {
        const secili = profilSekmesi === t.id;
        const TIkon = t.ikon;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={secili}
            onClick={() => sekmeSec(t.id as 'liste' | 'medya' | 'hakkinda')}
            className={`-mb-px inline-flex min-h-12 max-lg:min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 border-b-2 text-[15px] font-bold transition-colors ${
              t.id === 'hakkinda' ? 'xl:hidden' : ''
            } ${secili ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
          >
            <TIkon aria-hidden className="h-5 w-5" /> {t.etiket}
          </button>
        );
      })}
    </div>
  );
  return kabuk(
    <section aria-labelledby="portfolyo-basligi" className="min-w-0 space-y-4 px-4 pt-1 sm:px-0 sm:pt-0 max-lg:space-y-2.5">
      {/*
        BAŞLIK SATIRI GÖRÜNÜR (17 Eylül 2026 tasarımı)

        Profil kartı artık üstte tam genişlikte; ızgara onun altında tek
        sütun. İki sütunlu düzende sağ sütunda yüzen bir başlık gerekçesi
        kalmadı: solda "Paylaşımlar", sağda paylaşım akışını açan düğme.

        Düğme mevcut akışa bağlı (`paylasimOlustur` → `PaylasimOlustur`
        ekranı) ve yalnız iki sunucu önkoşulu sağlanınca çiziliyor —
        karttaki sayaçlara giden `onPaylasimOlustur` ile aynı koşul. Bu dal
        zaten `if (!sahibiMi)` satırından sonra: ziyaretçi görmüyor.

        TELEFONDA KENAR BOŞLUĞU BURADA: sarmalayıcı (`-mx-4`) paneli ekran
        kenarına yaslıyor, alt ekranlar (arşiv, kaydedilenler) bunu
        kullanıyor. Galeri ayrık karolar olduğu için kenara yapışmıyor;
        `px-4` yalnız bu bölümde.
      */}
      {/*
        SEKMELER VE PAYLAŞIM KUTUSU (20 Aralık 2026, kullanıcı tasarımı):
        "Paylaşımlar" alt alta kartlar, "Medya" fotoğraf ızgarası (arşivleme
        orada). Kutu akıştakiyle aynı (`YaziPaylasimKutusu`; fotoğraf düğmesi
        içinde). Kaydedilenler soldaki profil menüsünde.
      */}
      <h2 id="portfolyo-basligi" className="sr-only">Paylaşımlar</h2>
      <div ref={sekmeCapasi} className="border-b border-gray-200">{sekmeler}</div>
      {profilSekmesi === 'hakkinda' && <div className="space-y-4 xl:hidden">{hakkindaIcerigi}</div>}
      {/*
        TELEFONDA TOPLULUK'TAKİ SIKI KUTU (23 Aralık 2026, kullanıcı isteği):
        düğmeler üç satıra kırılıyor ve kutu ilk gönderiyi ekrandan
        itiyordu (390 pikselde ilk kart y 883). Telefonda çerçeve de yok:
        360 pikselde seçim satırına ancak öyle yer kalıyor. Kutu iki
        genişlikte TEK örnek: ekran dönünce yazılan metin kaybolmuyor.
      */}
      <div className={`flex items-start gap-3 bg-white sm:rounded-2xl sm:border sm:border-gray-200 sm:p-3 lg:p-4 ${profilSekmesi === 'hakkinda' ? 'hidden xl:flex' : ''}`}>
        <YaziPaylasimKutusu
          avatar={kutuAvatari}
          hazirMi
          paylasabilirMi={Boolean(yayindaMi && alaniVarMi)}
          onOnKosulEksik={sabitEylemler.paylasimOlustur}
          onTamamlandi={paylasimlariTazele}
          yerTutucu="Ne paylaşmak istersin?"
          metinId="profil-paylasim-metni"
        />
      </div>

      {/*
        "TOPLULUĞA KATILMADIN" UYARISI KALDIRILDI

        Kutu `yayinda_mi` false iken çiziliyor ve "Alan topluluğuna henüz
        katılmadın" diyordu. O cümle artık YANLIŞ: aynı kolon bugün yalnız
        profil görünürlüğünü anlatıyor (20260926040000) ve üyelik ayrı bir
        tabloda. Katılma eyleminin yeri de değişti — kendi ekranı var
        (`/topluluklar`). Kutuyu "profilin kapalı" diye yeniden yazmak,
        kullanıcının kendi açtığı bir ayarı her açılışta uyarıya
        çevirirdi; durum zaten dişli menüsündeki satırın etiketinde
        yazıyor.

        GÖRÜNÜRLÜK HATASI TEK CÜMLEYE İNDİ

        Eskiden iki dal vardı: katılma hatasını kutu, ayrılma hatasını
        aşağıdaki satır anlatıyordu. Kutu kalkınca iki yön de tek yerden
        bildiriliyor — sessiz başarısızlık başarı gibi okunurdu.
      */}
      {gorunurlukDurumu === 'hata' && (
        <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">
          Profilinin görünürlüğü değiştirilemedi; eski ayarın duruyor. Yeniden deneyebilirsin.
        </p>
      )}

      {/*
        Cümle bir UYARI değil, eksik bir eylemin açıklaması: `role="alert"`
        yerine `role="status"` ve nötr ton. Kırmızı bu üründe hata ve
        reddedilme demek; kendi profilinde eksik bir alanı olan kullanıcı
        bir şeyi yanlış yapmış değil.
      */}
      {paylasimEngeli && (
        <p ref={engelRef} tabIndex={-1} role="status" className={`${KART} text-sm leading-relaxed text-gray-600`}>
          {paylasimEngeli}
        </p>
      )}

      {bildirim && (
        <p role="status" className="text-sm font-semibold text-gray-700">
          {bildirim}
        </p>
      )}

      {/* Kapak telefonda bu ekrandan da değişiyor; düzenleme ekranı kendi satırında yazıyor. */}
      {kapakBildirimi && (
        <p role="status" className="text-sm font-semibold text-gray-700">
          {kapakBildirimi}
        </p>
      )}

      {profilSekmesi === 'liste' && profil && paylasimDurumu === 'hazir' && (
        <div className="-mx-4 sm:mx-0">
          <ProfilPaylasimListesi
            paylasimlar={paylasimlar}
            profil={profil}
            onNavigate={onNavigate}
            oneCikanId={gosterilenVitrin?.oneCikanId ?? null}
            /* Durum okunamadıysa düğme yok: neyin öne çıktığı bilinmeden değiştirilemez. */
            onOneCikar={gosterilenVitrin ? oneCikar : undefined}
            onAlanaAc={alanaAc}
          />
        </div>
      )}
      {/* Telefonda ızgara Instagram'daki gibi ekranın iki kenarına yaslı. */}
      <div className={`-mx-4 sm:mx-0 ${(profilSekmesi === 'liste' && profil && paylasimDurumu === 'hazir') || profilSekmesi === 'hakkinda' ? 'hidden' : ''}`}>
        <PaylasimIzgarasi
          paylasimlar={paylasimlar}
          durum={paylasimDurumu}
          onYenidenDene={() => setPaylasimDeneme((sayi) => sayi + 1)}
          sahibiMi
          onArsivlendi={paylasimlariTazele}
          oneCikarma={gosterilenVitrin ? { oneCikanId: gosterilenVitrin.oneCikanId, onOneCikar: oneCikar } : undefined}
          onAlanaAc={alanaAc}
          gorunum="galeri"
          kullaniciAdi={profil?.kullaniciAdi ?? null}
        />
      </div>
      {/* Paylaşımlar okunduktan sonra: önce çizilseydi liste gelince aşağı kayardı. */}
      {sayfaSonu && paylasimDurumu !== 'yukleniyor' && (
        <div className="-mx-4 -mt-2.5 space-y-2.5 bg-gray-50 px-2.5 py-2.5 [&_.text-xs]:text-[13px]">{sayfaSonu}</div>
      )}
      {telefonda && (
        <ProfilYapiskanCubuk
          ad={adYazimi(profil?.gorunenAd ?? '') || `@${profil?.kullaniciAdi ?? ''}`}
          avatar={
            <ProfilFotografi
              ad={profil?.gorunenAd ?? profil?.kullaniciAdi ?? 'Sen'}
              yol={profil?.avatarYolu ?? null}
              className="h-9 w-9 shrink-0 rounded-full text-xs"
            />
          }
          sekmeler={sekmeler}
          capa={sekmeCapasi}
          onPaylas={yaziKutusunuAc}
        />
      )}
      {telefonda && gorunum === 'kapak' && (
        <TamEkranKatman ad="Kapak fotoğrafı" onKapat={() => setGorunum('profil')}>
          <KapakFotografiYukleme
            kullaniciId={kullaniciId}
            ad={profil!.gorunenAd ?? `@${profil!.kullaniciAdi}`}
            mevcutYol={profil!.kapakFotografiYolu}
            onVazgec={() => setGorunum('profil')}
            onKaydedildi={kapakKaydedildi}
          />
        </TamEkranKatman>
      )}
      {telefonda && gorunum === 'paylasimOlustur' && (
        <TamEkranKatman ad="Paylaşım oluştur" kilitli={besteciMesgul} onKapat={() => setGorunum('profil')}>
          {paylasimEkrani}
        </TamEkranKatman>
      )}
    </section>,
  );
};

/**
 * GÜVENLİ EKRAN
 *
 * Hedefe göre DEĞİŞMİYOR: var olmayan bir kullanıcı adı da, var olan
 * başka birinin adı da bu ekranı gösteriyor. Metin "böyle bir kullanıcı
 * yok" demiyor — o cümle, adres çubuğunu kullanıcı adı sözlüğüne
 * çevirirdi.
 *
 * Alt bağlantı yalnız BAKAN kişiye ait bilgiye dayanıyor (kendi profili
 * kurulu mu), hedefe değil; dolayısıyla bir şey sızdırmıyor.
 */
const GuvenliEkran: React.FC<{
  /** `degistir` geçmişe kayıt eklemeden adresi değiştiriyor; bkz. App.tsx. */
  onNavigate: (yol: string, secenek?: { degistir?: boolean }) => void;
  kendiAdi?: string | null;
}> = ({ onNavigate, kendiAdi }) => {
  /*
    Kendi profili KURULUYSA hedef birleşik ekran, değilse kurulum kısa
    yolu. `profilYolu(kendiAdi)` de aynı yere çıkardı ama bir yönlendirme
    daha üzerinden: sahip için `/profil/<ad>` artık `/cv`ye replace ile
    gidiyor.
  */
  const hedef = kendiAdi ? BIRLESIK_EKRAN : '/profil';
  return (
    <SayfaKabugu>
      <div className={`${KART} space-y-3 text-center`}>
        <h1 className="text-lg font-extrabold text-gray-900">Bu profil şu anda görüntülenemiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Adres yanlış olabilir ya da bu profil sana kapalı olabilir.
        </p>
        <a
          href={hedef}
          onClick={(olay) => {
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0)
              return;
            olay.preventDefault();
            onNavigate(hedef);
          }}
          className={IKINCIL}
        >
          Kendi profiline git
        </a>
      </div>
    </SayfaKabugu>
  );
};
