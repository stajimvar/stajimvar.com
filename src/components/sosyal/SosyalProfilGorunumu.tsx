import { ProfilPaylasimListesi } from './ProfilPaylasimListesi';
import React from 'react';
import { BookOpen, Briefcase, CalendarDays, GraduationCap, Image as ImageIcon, ImagePlus, Images, Info, Layers, MapPin, MessageCircle, PenLine, Share, SquarePen } from 'lucide-react';
import { ZiyaretciYanSutun, type HakkindaEki } from './ZiyaretciYanSutun';
import { ODAK_HALKASI } from '../../lib/renk-token';
import type { SosyalPaylasim, SosyalProfil, SosyalSayaclar } from '../../lib/queries/sosyal';
import { ogrenciKimligiGorunurMu } from '../../lib/sosyal-profil-kimligi.mjs';
import { katilmaMetni } from '../../lib/tarih.mjs';
import { BaglantiDugmesi } from './BaglantiDugmesi';
import { fotografliMi, PaylasimIzgarasi } from './PaylasimIzgarasi';
import { ProfilFotografi } from './ProfilFotografi';
import {
  BIYOGRAFI,
  HAP,
  HAP_BIRINCIL,
  MesajHapi,
  PaylasIkonDugmesi,
  YARIM_HUCRE,
  ZIYARETCI_EYLEMLERI,
  IKON_HAP,
  MetaOgesi,
  OGRENCI_AD,
  OGRENCI_AD_BLOGU,
  OGRENCI_AVATAR_OLCUSU,
  OGRENCI_AVATAR_SATIRI,
  OGRENCI_HAP_SIRASI,
  OGRENCI_KIMLIK_BANDI,
  OGRENCI_KIMLIK_IZGARASI,
  OGRENCI_META_SATIRI,
  OGRENCI_SAYAC_SATIRI,
  OkulKampusBaglantisi,
  SAYAC_ETIKETI,
  SAYAC_OGESI,
  SAYAC_SATIRI,
  SAYAC_SAYISI,
} from './ProfilKimlikKalibi';
import { ResmiTik } from './ResmiTik';
import { useSolSutunAcik } from './ProfilSayfaDuzeni';
import { ProfilAyarMenusu } from './ProfilAyarMenusu';
import { EngelMenusu } from './EngelMenusu';
import { profilinMeslekiAlani } from '../../lib/queries/mesleki-alan';
import { baglantiDurumu, kurucuRozetleriGetir } from '../../lib/queries/sosyal';
import { adYazimi } from '../../lib/ad';
import { BANT_DUGMESI, ProfilTelefonBasligi } from '../ProfilTelefonBasligi';
import { CUBUK_DUGMESI, ProfilYapiskanCubuk, cubugunAltinaKaydir } from './ProfilYapiskanCubuk';
import { SM_SORGUSU, useGenisEkran } from './useGenisEkran';
import { mesajIstegiAcikMi } from '../../lib/queries/mesajlasma';

/**
 * PROFİL SUNUMU — TEK BİLEŞEN, İKİ YETKİ DURUMU
 *
 * Sahip görünümü ve ziyaretçi görünümü AYRI BİLEŞENE ÇOĞALTILMIYOR. İki
 * kopya olsaydı bir alan birinde değişip ötekinde kalır ve ziyaretçi
 * kopyasına sahibe özel bir şeyin sızması hiçbir yerde yakalanmazdı.
 *
 * Ayrım tek yerde: `sahibiMi`. Sahibe özel her şey (dişli, düzenleme,
 * yayımlama uyarısı) bu koşulun İÇİNDE çiziliyor, yani ziyaretçide DOM'a
 * hiç girmiyor — CSS ile gizlenmiyor. Gizlenmiş bir düğme klavyeyle
 * bulunur.
 *
 * Ziyaretçi dalı artık gerçekten çiziliyor: `/profil/:kullaniciadi`
 * başkasının adı için de açılıyor. Görünmeyen, olmayan ve farklı
 * alandaki üç durum yine TEK güvenli ekrana düşüyor (ayrımı sayfa
 * yapıyor); bu bileşene ancak okunabilen bir profil geliyor.
 *
 * DÜZEN KALIBI X WEB PROFİLİNDEN (kullanıcı kararı, 24 Eylül 2026)
 * ----------------------------------------------------------------
 * Üç profil ekranı (bu, `/cv` kartı, şirket) aynı kalıbı paylaşıyor (20
 * Eylül kararı); referans şirket profiliydi, artık X'in masaüstü profil
 * sayfası. Sıra: kapak → avatar + sağda hap sırası → ad + tik, @ad →
 * biyografi → meta satırı → satır içi sayaçlar → "Paylaşımlar" ızgarası.
 * Dizeler ortak `ProfilKimlikKalibi` modülünde.
 *
 * SEKME YOK — UYDURULMADI: şirkette üç bölüm var (kareler, ilanlar,
 * hakkımızda), öğrencide bir tane (paylaşımlar). Tek bölüm için sekme
 * çubuğu çizmek olmayan bir bölümlemeyi varmış gibi göstermek olurdu.
 * Kimlikle paylaşımlar arasında geçiş yapılacak bir şey de yok: ikisi
 * aynı anda ekranda.
 *
 * ŞİRKETTE OLUP BURADA OLMAYANLAR: "İlan paylaş" düğmesi (öğrencinin
 * ilan açma yetkisi ve rotası yok), "aktif ilan" ve "takipçi" sayaçları
 * (öğrenci profili takip edilemiyor, ilanı da olmuyor — ikisi de burada
 * hep sıfır olurdu), logonun bulanık hâlinden yapılan bant zemini
 * (öğrenci avatarı yetkili indirmeyle geliyor, doğrudan bir adres yok).
 *
 * Yuvarlak "öne çıkanlar" şeridi çizilmiyor çünkü hikâye altyapısı ve
 * `highlights` tablosu yok; boş bir şerit de bir vaat olurdu.
 *
 * ARŞİV GÖRÜNÜMÜ YOK, ARŞİVLEME VAR
 * ---------------------------------
 * Paylaşım oluşturma akışı geldiği için arşiv artık dolabiliyor ve
 * arşivleme eylemi paylaşımın kendi ayrıntı katmanında duruyor. Ayrı bir
 * "Arşiv" GÖRÜNÜMÜ yine çizilmiyor: arşivden geri çıkarma akışı D'de
 * yok, yani o ekranda yapılabilecek tek şey bakmak olurdu. Süzgeç veri
 * katmanında hazır (`paylasimlariGetir({ arsiv: true })`); ekran, geri
 * çıkarma yolu tanımlandığında açılır.
 *
 * PROFİL FOTOĞRAFI ARTIK VAR — DEĞİŞTİRME YOLU YALNIZ SAHİBİNDE
 * -------------------------------------------------------------
 * Fotoğraf hem sahip hem ziyaretçi dalında çiziliyor: okuma politikası
 * (`avatar_dosyasi_gorunur`, 20260924020000) profilin kendi kitle
 * kuralını tekrarlıyor, yani görünmeyen bir profilin fotoğrafı da
 * görünmüyor. DEĞİŞTİRME ve KALDIRMA ise dişli menüsünde; menü
 * `sahibiMi` koşulunun içinde ağaca giriyor ve ekranın kendisi sayfanın
 * sahip dalında. Başkasının fotoğrafına giden bir yol arayüzde yok.
 * Yazma yetkisi 20260924040000 ile geldi (`grant update (avatar_path)` +
 * `avatar_yolu_kilidi`).
 */

/* Sabit kimlik: rozet yokken her çizimde yeni dizi üretilmesin. */
const ROZET_YOK: string[] = [];

interface GorunumProps {
  profil: SosyalProfil;
  sahibiMi: boolean;
  sayaclar: SosyalSayaclar | null;
  sayacDurumu: 'yukleniyor' | 'hazir' | 'hata';
  paylasimlar: SosyalPaylasim[];
  paylasimDurumu: 'yukleniyor' | 'hazir' | 'hata';
  onPaylasimlariYenile: () => void;
  /** Sahibe özel eylemler; ziyaretçide verilmiyor. */
  onDuzenle?: () => void;
  /** Profil BAĞLANTISINI paylaşma (pano / işletim sistemi menüsü). */
  onPaylas?: () => void;
  /**
   * Fotoğraf paylaşma ekranını açıyor.
   *
   * `onPaylas` ile karıştırılmamalı: o profilin adresini kopyalıyor, bu
   * yeni bir paylaşım oluşturuyor. İki eylem aynı adı taşısaydı, hangi
   * düğmenin ne yaptığı kodda okunamazdı.
   */
  onPaylasimOlustur?: () => void;
  /**
   * Profil fotoğrafı ekranını açıyor — SAHİBE ÖZEL.
   *
   * Ziyaretçi dalında verilmiyor ve satır dişli menüsünün içinde; menü
   * de yalnız `sahibiMi` dalında ağaca giriyor, ekranın kendisi ise
   * sayfanın sahip dalında. Bir bayrağı gizlemek yetmezdi: gizlenmiş
   * düğme klavyeyle bulunur.
   *
   * Başlıkta AYRI bir "Fotoğrafı değiştir" düğmesi YOK: eylem tek yerde,
   * dişli menüsünde. Gerekçesi `ProfilAyarMenusu` başlığında.
   */
  onFotografDegistir?: () => void;
  /** `avatar_path`i null'a çekiyor — yalnız fotoğraf varken menüde. */
  onFotografKaldir?: () => void;
  /**
   * Kaldırma isteğinin durumu.
   *
   * 'hata' bir kilit değil: menü tıklanınca kapandığı için hatayı menü
   * değil, aşağıdaki dürüst cümle anlatıyor.
   */
  fotografKaldirmaDurumu?: 'bekliyor' | 'gonderiliyor' | 'hata';
  /** Bir paylaşım arşivlendiğinde listeyi tazeleyen çağrı. */
  onPaylasimArsivlendi?: () => void;
  /**
   * Oturum sahibinin kendi listeleri — dişli menüsündeki üç satır.
   *
   * Ziyaretçi dalında VERİLMİYOR; verilmeyen satır menüde diziye hiç
   * girmiyor ve menünün kendisi zaten `sahibiMi` koşulunun içinde.
   * Ekranlar da sayfanın sahip dalında çiziliyor: gizlenmiş bir ekran
   * klavyeyle bulunur, çizilmeyen ekran bulunmaz.
   */
  onBegendiklerim?: () => void;
  onKaydedilenler?: () => void;
  onArsiv?: () => void;
  /**
   * Dişli menüsündeki çift yönlü eylem. İki eylem de sayfada AYNI
   * fonksiyondan besleniyor; iki ayrı yol olsaydı biri değiştiğinde öteki
   * geride kalırdı.
   */
  onGorunurluk?: () => void;
  yayimlamaDurumu?: 'bekliyor' | 'gonderiliyor' | 'hata';
  /** Panoya kopyalama gibi anlık geri bildirim. */
  bildirim?: string | null;
  /**
   * Bakan kişinin oturum kimliği.
   *
   * Yalnız ziyaretçi dalında kullanılıyor: bağlantı düğmesi hem bakanın
   * hem hedefin kimliğini istiyor. Sahip görünümünde çizilmiyor — kendine
   * bağlantı isteği diye bir şey yok (şemada da `kendine_istek_yok`).
   */
  bakanId?: string | null;
  /** Kart bağlantıları için; uygulama içi gezinme App'ten geliyor. */
  onNavigate?: (yol: string) => void;
  /**
   * Profil sahibinin okulu — sayfa katmanından (`sosyalOkullariniGetir`).
   *
   * Kullanıcı kararı (24 Eylül 2026): okul, profili görebilen herkese
   * görünüyor; bağlantı şartı yok. `null` ya da verilmemiş: okul
   * girilmemiş ya da alınamadı — öğe çizilmiyor, profil yine çiziliyor.
   */
  okul?: string | null;
  /** Okul soruldu, cevabı henüz gelmedi. */
  okulBekliyor?: boolean;
  /**
   * Mesaj ekranını açar — ZİYARETÇİ DALI, isteğe bağlı.
   *
   * Sayfa yalnız öğrenciden öğrenciye veriyor (koşullar
   * `SosyalProfilSayfasi`nde, sunucunun kuralının yansıması); verilmezse
   * düğme çizilmiyor.
   */
  onMesaj?: () => void;
  /**
   * Kampüsüm paneli, 1024–1439 arasında (sol sütun kapalı, başlıkta
   * Kampüsüm düğmesi yok) profil kartının altında ve "Paylaşımlar"dan
   * önce. Panel BAKAN öğrencinin; sayfa hazırlayıp veriyor, bu bileşen
   * yalnız yerini biliyor. Verilmezse (1440 ve üstü: sol sütunda; `lg`
   * altı: başlıktaki düğme açıyor; bakan öğrenci değil) hiçbir şey
   * çizilmiyor.
   */
  kampusPaneli?: React.ReactNode;
  /** Öne çıkan paylaşım; bakanın listesinde yoksa hiçbir iz bırakmıyor. */
  oneCikanId?: string | null;
  /** "Başkası gibi gör"de Hakkında sekmesinin içeriği: orada bakan kimliği yok. */
  hakkindaIcerigi?: (ek: HakkindaEki) => React.ReactNode;
  /** Bakan öğrenciyken, paylaşımı olmayan profilde boş cümlenin altındaki bölüm. */
  topluluktan?: React.ReactNode;
}

/*
  DÜĞME VE DÜZEN DİZELERİ `ProfilKimlikKalibi`nden (X web profili kalıbı,
  24 Eylül 2026). Üç profil ekranı aynı modülü içe aktarıyor; eski
  `BIRINCIL` / `IKINCIL` (48 piksellik `rounded-xl` blok düğmeler) yerini
  `min-h-11` haplara bıraktı.
*/

/**
 * Tek sayaç — satır içi: kalın sayı + gri etiket (X kalıbı).
 *
 * Sayı BİLİNMİYORSA basılmıyor. Sıfır yazmak en kolay yol olurdu ama
 * "sunucu vermedi" ile "gerçekten sıfır" aynı şey değil; birincisini
 * sıfır diye göstermek uydurma veridir. `dt`/`dd` yapısı korunuyor:
 * görsel sıra `order` ile sayı önde, okunuş "paylaşım: 6".
 */
export const Sayac: React.FC<{ etiket: string; deger: number }> = ({ etiket, deger }) => (
  <div className={SAYAC_OGESI}>
    <dt className={`order-2 ${SAYAC_ETIKETI}`}>{etiket}</dt>
    <dd className={`order-1 ${SAYAC_SAYISI}`}>{deger}</dd>
  </div>
);

/**
 * Bağlantı sayacı — kendi profilinde bir bağlantı.
 *
 * Gerçek `<a href>`: orta tuş ve "yeni sekmede aç" çalışıyor. Yalnız
 * SAHİBİNE bağlantı veriliyor, çünkü `/baglantilar` bakan kişinin KENDİ
 * listesi; başkasının sayacına basınca oraya gitmek, kullanıcıya
 * karşısındakinin bağlantılarını göreceğini düşündürürdü.
 */
export const BaglantiSayaci: React.FC<{
  deger: number;
  sahibiMi: boolean;
  onNavigate?: (yol: string) => void;
}> = ({ deger, sahibiMi, onNavigate }) => {
  /* Etiket küçük harf: üç profil ekranı "paylaşım · bağlantı · takip" yazımını paylaşıyor. */
  if (!sahibiMi) return <Sayac etiket="bağlantı" deger={deger} />;
  return (
    <div className={SAYAC_OGESI}>
      <dt className={`order-2 ${SAYAC_ETIKETI}`}>
        <a
          href="/baglantilar"
          onClick={(olay) => {
            if (!onNavigate) return;
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0)
              return;
            olay.preventDefault();
            onNavigate('/baglantilar');
          }}
          /*
            SATIR İÇİ SAYAÇTA `items-center`: eski üst-alt hücrede kutu
            kardeş etiketlerden yüksekti ve metni kaydırmamak için
            `items-start` gerekiyordu. Artık her sayaç aynı `min-h-11`
            kutuda; bağlantının 44 piksellik kutusu satırın kendi
            yüksekliği ve metin kardeşleriyle aynı çizgide.
          */
          className={`inline-flex min-h-11 items-center hover:underline ${ODAK_HALKASI}`}
        >
          bağlantı
        </a>
      </dt>
      <dd className={`order-1 ${SAYAC_SAYISI}`}>{deger}</dd>
    </div>
  );
};

export const SosyalProfilGorunumu: React.FC<GorunumProps> = ({
  profil,
  sahibiMi,
  sayaclar,
  sayacDurumu,
  paylasimlar,
  paylasimDurumu,
  onPaylasimlariYenile,
  onDuzenle,
  onPaylas,
  onPaylasimOlustur,
  onFotografDegistir,
  onFotografKaldir,
  fotografKaldirmaDurumu = 'bekliyor',
  onPaylasimArsivlendi,
  onBegendiklerim,
  onKaydedilenler,
  onArsiv,
  onGorunurluk,
  yayimlamaDurumu = 'bekliyor',
  bildirim,
  bakanId,
  onNavigate,
  okul: gelenOkul = null,
  okulBekliyor = false,
  onMesaj,
  kampusPaneli,
  oneCikanId = null,
  hakkindaIcerigi,
  topluluktan,
}) => {
  /*
    Başlıkta görünen ad yoksa kullanıcı adı geçiyor. Uydurma bir ad
    (örneğin e-postanın baş kısmı) üretilmiyor.
  */
  const baslik = profil.gorunenAd ?? `@${profil.kullaniciAdi}`;
  const [sekme, setSekme] = React.useState<'liste' | 'medya' | 'hakkinda'>('liste');
  const ogrenciKimligiGorunur = ogrenciKimligiGorunurMu(profil.resmiMi);

  /*
    MESLEKİ ALAN (Faz A, 45 alan) — eski 24 ilan alanının adı (`sektorAdi`)
    artık profilde yazılmıyor. Alan bölümden türüyor; resmî hesap ve şirket
    sayfasında sorulmuyor. Alınamazsa öğe çizilmiyor, tahmin yok.
  */
  const [gelenAlanAdi, setMeslekiAlanAdi] = React.useState<string | null>(null);
  /* B-2: ortak program öğrencisinin alanı bölümden değil, kendi seçimi. */
  const [alanSecilmis, setAlanSecilmis] = React.useState(false);
  const [alanBitti, setAlanBitti] = React.useState(false);
  React.useEffect(() => {
    if (!ogrenciKimligiGorunur || profil.sirketId || !profil.bolumId) {
      setMeslekiAlanAdi(null);
      setAlanBitti(true);
      return;
    }
    let iptal = false;
    profilinMeslekiAlani(profil.profilId, profil.bolumId)
      .then((s) => {
        if (iptal) return;
        setMeslekiAlanAdi(s?.alan.ad ?? null);
        setAlanSecilmis(s?.kaynak === 'secim');
      })
      .catch(() => !iptal && setMeslekiAlanAdi(null))
      .finally(() => !iptal && setAlanBitti(true));
    return () => {
      iptal = true;
    };
  }, [ogrenciKimligiGorunur, profil.sirketId, profil.bolumId, profil.profilId]);
  /*
    OKUL VE ALAN BİRLİKTE GÖRÜNÜYOR (başkasının profilinde): ikisi ayrı
    istekte geliyor ve satır sardığı için tek tek gelince altlarındaki her
    şey iki kez oynuyordu. İkisi de bitene kadar yerlerini iskelet tutuyor.
  */
  const metaBekliyor = !sahibiMi && ogrenciKimligiGorunur && (okulBekliyor || !alanBitti);
  const okul = metaBekliyor ? null : gelenOkul;
  const meslekiAlanAdi = metaBekliyor ? null : gelenAlanAdi;

  /*
    MESAJ DÜĞMESİNİN METNİ ERİŞİME GÖRE: bağlantılıysan sohbet doğrudan
    açılıyor ("Mesaj gönder"); değilse ilk mesaj karşı tarafın mesaj
    isteklerine düşüyor ("Mesaj isteği gönder"). Durum sunucudan; okunamazsa
    nötr "Mesaj". Ne alanı ne kulübü ortak olana düğme yok
    (`mesajIstegiAcikMi`). İkisi birlikte bekleniyor, o ana kadar iskelet:
    düğme sonradan belirip ya da kaybolup satırı oynatmıyor.
  */
  const mesajVerildi = Boolean(onMesaj) && !sahibiMi && Boolean(bakanId);
  const [mesaj, setMesaj] = React.useState<{ kisi: string; etiket: string | null } | null>(null);
  React.useEffect(() => {
    if (!mesajVerildi) return;
    let iptal = false;
    void Promise.all([
      baglantiDurumu(profil.profilId).then(
        (b) => (b?.durum === 'kabul' ? 'Mesaj gönder' : 'Mesaj isteği gönder'),
        () => 'Mesaj',
      ),
      mesajIstegiAcikMi(profil.profilId).catch(() => true),
    ]).then(([etiket, acik]) => !iptal && setMesaj({ kisi: profil.profilId, etiket: acik ? etiket : null }));
    return () => {
      iptal = true;
    };
  }, [mesajVerildi, bakanId, profil.profilId]);
  /* Başka profile geçince eski kişinin cevabı sayılmıyor. */
  const mesajBekliyor = mesajVerildi && mesaj?.kisi !== profil.profilId;

  /*
    Görünen ad yoksa başlık zaten "@kullaniciadi"; altında aynı satırı
    ikinci kez yazmak (@stajimvar / @stajimvar) tekrar oluyordu.
  */
  const adAyri = Boolean(profil.gorunenAd);
  const fotograflilar = React.useMemo(() => paylasimlar.filter(fotografliMi), [paylasimlar]);
  /*
    YATAY SIKI KİMLİK (28 Aralık 2026, kullanıcı onayı): üç sütunlu genişlikte
    kendi profilindeki kartın geniş düzeniyle aynı ızgara:
    fotoğraf solda, kimlik sağında. DOM sırası değişmiyor, yalnız hücreler
    veriliyor. Resmî hesap ve dar ekran eski sınıflarla olduğu gibi.
  */
  const solAcik = useSolSutunAcik();
  const yatay = solAcik && !sahibiMi && !profil.resmiMi;
  const duzen = (eski: string, genis: string) => (yatay ? genis : eski);
  /* Meta satırını böler: okul ayrı, bölüm ve sınıf ayrı satırda okunsun. */
  const satirSonu = yatay ? <span aria-hidden className="basis-full" /> : null;
  /*
    Katılma satırı resmî hesapta da var: öğrenci kimliği gibi gizlenecek
    bir bilgi değil, hesabın yaşı. Okunamazsa (null) satır yok.
  */
  const katilma = katilmaMetni(profil.katilmaAni);

  const buyutme = {
    onPaylas,
    kullaniciAdi: profil.yayindaMi ? profil.kullaniciAdi : null,
    onFotografDegistir: sahibiMi ? onFotografDegistir : undefined,
  };

  /*
    TELEFONDA KENDİ PROFİLİYLE AYNI BAŞLIK (29 Aralık 2026, kullanıcı kararı):
    `ProfilTelefonBasligi` ortak, farklı olan yalnız yuvalar. Burada zaten
    ziyaretçiye açık olan bilgiler yazıyor; başlıkta yeri olmayanlar (alan,
    eğitim notu, katılma) kaybolmuyor, kendi profilindeki gibi "Hakkında"da.
  */
  const telefonda = !useGenisEkran(SM_SORGUSU) && !sahibiMi;
  const hakkindaEki: HakkindaEki = telefonda
    ? {
        katilma,
        satirlar: ogrenciKimligiGorunur
          ? [
              meslekiAlanAdi && `${meslekiAlanAdi}${alanSecilmis ? ' (seçilen alan)' : ''}`,
              profil.bolumEtiketi && `Eğitim notu: ${profil.bolumEtiketi}`,
            ].filter((m): m is string => Boolean(m))
          : [],
      }
    : {};
  /*
    KURUCU ROZETİ: yan sütunun okuduğu aynı satırlar, telefonda bir kez burada
    okunup "Hakkında"ya veriliyor. Kimin göreceği RLS'te (aynı kulübün üyesi);
    "Başkası gibi gör"de okunmuyor, sahibin gördüğü rozeti başkası görmeyebilir.
  */
  const [rozetler, setRozetler] = React.useState<{ kisi: string; adlar: string[] } | null>(null);
  const kurucuRozetleri = rozetler?.kisi === profil.profilId ? rozetler.adlar : ROZET_YOK;
  const rozetSorulacak = telefonda && Boolean(bakanId);
  React.useEffect(() => {
    if (!rozetSorulacak) return;
    let iptal = false;
    kurucuRozetleriGetir(profil.profilId)
      .then((r) => !iptal && setRozetler({ kisi: profil.profilId, adlar: r.map((x) => x.sektorAdi).filter(Boolean) }))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [rozetSorulacak, profil.profilId]);
  const sekmeCapasi = React.useRef<HTMLDivElement>(null);
  const sekmeSec = (id: 'liste' | 'medya' | 'hakkinda') => {
    setSekme(id);
    if (telefonda) cubugunAltinaKaydir(sekmeCapasi);
  };

  /* Telefonda kendi profilindeki satırla aynı boşluk. */
  const sayacSinifi = telefonda ? SAYAC_SATIRI : duzen(OGRENCI_SAYAC_SATIRI, 'col-span-3 mt-3 flex flex-wrap items-center gap-x-5');
  const sayacSatiri = (
    <>
      {sayacDurumu === 'yukleniyor' && (
        <div aria-busy="true" className={sayacSinifi}>
          <span aria-hidden className={SAYAC_OGESI}>
            <span className="h-4 w-5 animate-pulse rounded bg-gray-100" />
            <span className="h-4 w-14 animate-pulse rounded bg-gray-100" />
          </span>
          <span aria-hidden className={SAYAC_OGESI}>
            <span className="h-4 w-5 animate-pulse rounded bg-gray-100" />
            <span className="h-4 w-14 animate-pulse rounded bg-gray-100" />
          </span>
          <span aria-hidden className={SAYAC_OGESI}>
            <span className="h-4 w-5 animate-pulse rounded bg-gray-100" />
            <span className="h-4 w-14 animate-pulse rounded bg-gray-100" />
          </span>
        </div>
      )}
      {sayacDurumu === 'hazir' && sayaclar && (
        <dl className={sayacSinifi}>
          <Sayac etiket="paylaşım" deger={sayaclar.paylasim} />
          <BaglantiSayaci deger={sayaclar.baglanti} sahibiMi={sahibiMi} onNavigate={onNavigate} />
          <Sayac etiket="takip" deger={sayaclar.takip} />
        </dl>
      )}
      {(sayacDurumu === 'hata' || (sayacDurumu === 'hazir' && !sayaclar)) && (
        <p className={`${sayacSinifi} ${SAYAC_ETIKETI} min-h-11 text-sm`}>Sayaçlar şu anda alınamadı.</p>
      )}
    </>
  );
  const eylemHucreleri = (
    <>
      {mesajBekliyor ? (
        <span aria-hidden className={`${YARIM_HUCRE} h-11 animate-pulse rounded-full bg-gray-100`} />
      ) : (
        onMesaj && mesaj?.etiket && <MesajHapi onMesaj={onMesaj} etiket={mesaj.etiket} />
      )}
      {bakanId && <BaglantiDugmesi bakanId={bakanId} hedefId={profil.profilId} bekle={mesajBekliyor} />}
    </>
  );
  const engelMenusu = bakanId && (
    <EngelMenusu
      benId={bakanId}
      hedefId={profil.profilId}
      ad={baslik}
      onEngellendi={() => onNavigate?.('/ayarlar/engellenenler')}
    />
  );
  const bildirimSatiri = bildirim && (
    <p role="status" className={`mt-3 text-sm font-semibold text-gray-700 ${duzen('', 'col-span-3')}`}>
      {bildirim}
    </p>
  );
  const sekmeler = (
    <div role="tablist" aria-label="Profil içerikleri" className={telefonda ? 'flex' : 'flex border-b border-gray-200'}>
      {(
        [
          { id: 'liste', etiket: 'Paylaşımlar' },
          { id: 'medya', etiket: 'Medya' },
          ...((bakanId || hakkindaIcerigi) && !sahibiMi ? [{ id: 'hakkinda', etiket: 'Hakkında' }] : []),
        ] as const
      ).map((t) => {
        const secili = sekme === t.id;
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
            {t.id === 'liste' ? (
              <SquarePen aria-hidden className="h-5 w-5" />
            ) : t.id === 'medya' ? (
              telefonda ? <ImageIcon aria-hidden className="h-5 w-5" /> : <Images aria-hidden className="h-5 w-5" />
            ) : (
              <Info aria-hidden className="h-5 w-5" />
            )}{' '}
            {t.etiket}
          </button>
        );
      })}
    </div>
  );
  const telefonAdi = adAyri ? adYazimi(baslik) : baslik;

  return (
    /*
      ÖĞRENCİ PROFİLİ X WEB PROFİLİNİN KALIBINDA (kullanıcı kararı, 24
      Eylül 2026: "stajımvar web profili x in profille girince olan web
      arayuzune uyarla")

      Üç profil ekranı aynı kalıbı paylaşıyor (20 Eylül kararı); referans
      şirket profiliydi, artık X. Sıra ve gerekçeler `ProfilKimlikKalibi`
      başlığında: kapak → avatar + sağda hap sırası → ad + tik, @ad →
      biyografi → meta satırı → satır içi sayaçlar. Her şey başlığın sol
      dolgusundan başlıyor; ortalanmış `max-w-2xl` sütunu kalktı.

      SEKME ÇUBUĞU YOK — UYDURULMADI: şirkette üç bölüm var (kareler,
      ilanlar, hakkımızda), öğrencide tek bölüm var (paylaşımlar). Tek
      bölüm için sekme çizmek, olmayan bir bölümlemeyi varmış gibi
      göstermek olurdu. Bölümün adı ızgaranın üstündeki `h2`de kalıyor.

      Kimlik İÇERİĞİ değişmedi: sahibe özel her şey (dişli, düzenleme,
      paylaşım düğmesi, hata cümleleri) yine `sahibiMi` koşulunun içinde;
      resmî hesapta öğrenci kimliği (`ogrenciKimligiGorunur`) yine gizli.

      TELEFONDA KART DEĞİL YÜZEY: kabuk telefonda kenarsız
      (`PROFIL_KABUGU`), başlık tek alt çizgiyle bitiyor ve ızgara ekranın
      iki kenarına yaslı. Yan boşluk bu yüzden `header`ın kendisinde değil,
      kimlik bandının `px-4`ünde.
    */
    <div className="space-y-0 sm:space-y-6">
      {telefonda ? (
        <header>
          <ProfilTelefonBasligi
            ad={telefonAdi}
            tik={<ResmiTik resmiMi={profil.resmiMi} />}
            avatar={
              <ProfilFotografi
                ad={baslik}
                yol={profil.avatarYolu}
                className="h-23 w-23 rounded-full text-3xl ring-4 ring-white"
                buyutme={buyutme}
              />
            }
            bantEylemi={
              onPaylas && (
                <button type="button" onClick={onPaylas} aria-label="Profili paylaş" className={BANT_DUGMESI}>
                  <Share aria-hidden className="h-5 w-5" />
                </button>
              )
            }
            kurucuRozetleri={kurucuRozetleri}
            kullaniciAdi={adAyri ? profil.kullaniciAdi : null}
            biyografi={profil.biyografi}
            okul={ogrenciKimligiGorunur ? gelenOkul : null}
            okulYolu={`/kampusum/${profil.kullaniciAdi}`}
            okulBekliyor={ogrenciKimligiGorunur && okulBekliyor}
            bilgiler={[...(ogrenciKimligiGorunur ? [profil.bolumAdi, profil.sinifEtiketi] : []), profil.sehir]}
            sayaclar={sayacSatiri}
            eylemler={
              bakanId && (
                <div className="flex items-start gap-2">
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">{eylemHucreleri}</div>
                  {engelMenusu}
                </div>
              )
            }
            onNavigate={onNavigate}
          >
            {bildirimSatiri}
          </ProfilTelefonBasligi>
          <ProfilYapiskanCubuk
            ad={telefonAdi}
            avatar={<ProfilFotografi ad={baslik} yol={profil.avatarYolu} className="h-9 w-9 shrink-0 rounded-full text-xs" />}
            sekmeler={sekmeler}
            capa={sekmeCapasi}
            /*
              Yalnız "Mesaj": bağlantı düğmesi kendi durumunu sunucudan okuyor,
              ikinci bir örneği aynı iki sorguyu tekrar atardı.
            */
            eylem={
              onMesaj &&
              !mesajBekliyor &&
              mesaj?.etiket && (
                <button type="button" onClick={onMesaj} className={CUBUK_DUGMESI}>
                  <MessageCircle aria-hidden className="h-4 w-4" /> Mesaj
                </button>
              )
            }
          />
        </header>
      ) : (
      <header className="border-gray-200 bg-white sm:rounded-2xl sm:border">
        {/*
          KAPAK YOK (29 Aralık 2026, kullanıcı kararı); marka bandı yalnız
          telefon başlığında (`ProfilTelefonBasligi`).
        */}
        {/* ------------------------------------------- kimlik bandı */}
        <div aria-hidden className="h-3 sm:h-4 lg:h-6" />
        <div className={duzen(OGRENCI_KIMLIK_BANDI, 'grid grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_1fr] gap-x-5 px-6 pb-5')}>
          <div className={duzen(OGRENCI_KIMLIK_IZGARASI, 'contents')}>
          <div className={duzen(OGRENCI_AVATAR_SATIRI, 'contents')}>
            {/*
              BÜYÜTME (kullanıcı isteği, 17 Eylül 2026): dokununca tam ekran
              görüntüleyici. Kalem `sahibiMi` kapısının arkasında:
              ziyaretçide prop hiç gitmiyor, DOM'a girmiyor.
            */}
            <div
              className={duzen(
                'relative shrink-0 self-start',
                'relative row-span-2 self-start',
              )}
            >
              <ProfilFotografi
                ad={baslik}
                yol={profil.avatarYolu}
                className={`${duzen(OGRENCI_AVATAR_OLCUSU, 'h-35 w-35 rounded-full text-4xl')} shrink-0`}
                buyutme={buyutme}
              />
            </div>

            {/*
              HAP SIRASI — avatar satırının sağı, alt hiza (X'teki "Edit
              profile" yeri). Üç dal, üçü de kendi yetki kapısında:

                sahip      dişli menüsü (X'teki "…"; @ad satırından buraya
                           taşındı), Fotoğraf paylaş, Profili düzenle
                ziyaretçi  yalnız yuvarlak ikon düğmesi: profili paylaş
                           (X mobil kalıbı, 24 Eylül 2026). Bağlantı
                           durumu ve Mesaj sayaçların altındaki eylem
                           satırında — aşağıda.

              "FOTOĞRAF PAYLAŞ" KALDI: ızgaranın başlığında da var ama
              buradaki kopyanın koşulu sunucunun önkoşulunu ölçüyor
              (`yayinda_mi` + `sector_id`, `sosyal_paylasim_baslat`) ve
              `sosyal-profil-arayuzu` bunu kilitliyor. Telefonda yalnız ikon.
              Ölçüldü (Chromium, yerleşim genişliği 360): avatarın yanında
              236 piksel kalıyor; dişli 44 + ikon hap 48 + "Profili düzenle"
              128.7 + aralar 12 = 232.7, tek satır. Metinli hap 156.1
              piksel olurdu ve sığmazdı. Metin `sr-only` ile erişilebilir
              adda kalıyor.

              CSS ile gizleme yok: sahibe özel her düğme `sahibiMi`
              koşulunun İÇİNDE; ziyaretçide DOM'a girmiyor.
            */}
            <div className={duzen(OGRENCI_HAP_SIRASI, 'col-start-3 row-start-1 self-start')}>
              {sahibiMi && onPaylas && onGorunurluk && (
                <ProfilAyarMenusu
                  onPaylas={onPaylas}
                  yayindaMi={profil.yayindaMi}
                  onGorunurluk={onGorunurluk}
                  onFotografDegistir={onFotografDegistir}
                  /* Kaldırma satırının koşulu ekranda ne olduğunun kendisi: `avatar_path` dolu mu. */
                  avatarVarMi={Boolean(profil.avatarYolu)}
                  onFotografKaldir={onFotografKaldir}
                  onBegendiklerim={onBegendiklerim}
                  onKaydedilenler={onKaydedilenler}
                  onArsiv={onArsiv}
                  fotografDurumu={fotografKaldirmaDurumu === 'gonderiliyor' ? 'gonderiliyor' : 'bekliyor'}
                  gorunurlukDurumu={yayimlamaDurumu === 'gonderiliyor' ? 'gonderiliyor' : 'bekliyor'}
                  tetikSinifi={IKON_HAP}
                />
              )}
              {!sahibiMi && onPaylas && <PaylasIkonDugmesi onPaylas={onPaylas} />}
              {sahibiMi && (onDuzenle || (profil.yayindaMi && profil.sektorId && onPaylasimOlustur)) && (
                <>
                  {profil.yayindaMi && profil.sektorId && onPaylasimOlustur && (
                    <button type="button" onClick={onPaylasimOlustur} className={HAP_BIRINCIL}>
                      <ImagePlus aria-hidden className="h-4 w-4 shrink-0" />
                      <span className="sr-only sm:not-sr-only">Fotoğraf paylaş</span>
                    </button>
                  )}
                  {onDuzenle && (
                    <button type="button" onClick={onDuzenle} className={HAP}>
                      Profili düzenle
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/*
            AD + TİK, ALTINDA @AD (X sırası). `flex-wrap`: uzun ad ile tik
            dar ekranda alt satıra iniyor, kırpılmıyor. Tik kardeş düğüm ve
            `shrink-0` (ResmiTik): ad sarsa da yerinde duruyor.
          */}
          <div className={duzen(OGRENCI_AD_BLOGU, 'col-start-2 row-start-1 min-w-0')}>
          <div className={`flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 ${duzen('lg:mt-3', '')}`}>
            <h1 className={OGRENCI_AD}>
              {baslik}
            </h1>
            <ResmiTik resmiMi={profil.resmiMi} />
          </div>
          {/*
            Görünen ad yoksa başlık zaten "@kullaniciadi"; altında aynı
            satırı ikinci kez yazmak tekrar olurdu.
          */}
          {adAyri && (
            <p className="mt-0.5 min-w-0 max-w-full truncate text-sm text-gray-600 lg:text-base">@{profil.kullaniciAdi}</p>
          )}
          </div>
          </div>

          {/*
            BİYOGRAFİ — X sırası: ad bloğunun altında, meta satırının üstünde.

            Şirkette açıklama `line-clamp-3` ile kısalıyor çünkü tam metni
            "Hakkımızda" sekmesi taşıyor. Öğrencide o sekme YOK —
            kısaltılsaydı metnin geri kalanına giden hiçbir yol kalmazdı.
            Sarma (`break-words`) ve satır sonları (`whitespace-pre-line`)
            aynen duruyor; okunabilirlik için tek genişlik sınırı burada.
          */}
          {profil.biyografi && <p className={duzen(BIYOGRAFI, `${BIYOGRAFI} col-span-3 row-start-3`)}>{profil.biyografi}</p>}

          {/*
            META SATIRI — alan, bölüm · sınıf, şehir, katılma; ikonlu, gri,
            sarıyor. Olmayan öğe çizilmiyor.

            Alan eskiden mavi bir kapsüldü; X kalıbında meta satırının bir
            öğesi. Ad gelmediyse öğe hiç yok — "alanı" sözcüğü tek başına
            bilgi taşımaz. Resmî hesapta alan ve bölüm · sınıf gizli
            (`ogrenciKimligiGorunur`); şehir ve katılma kurum kimliğinin de
            parçası, onlar kalıyor.
          */}
          {((ogrenciKimligiGorunur && (okul || metaBekliyor || meslekiAlanAdi || profil.bolumAdi || profil.sinifEtiketi)) ||
            profil.sehir ||
            katilma) && (
            <div className={duzen(OGRENCI_META_SATIRI, 'col-span-2 col-start-2 row-start-2 mt-2 flex flex-wrap content-start items-center gap-x-4 gap-y-1 text-sm text-gray-600')}>
              {/*
                OKUL: resmî hesapta çizilmiyor — sunucu zaten vermiyor
                (`sosyal_okullari` resmî hesabı dışarıda bırakıyor), arayüz
                de sormuyor; kapı burada ikinci kez çekiliyor.
              */}
              {ogrenciKimligiGorunur && okul && (
                <MetaOgesi ikon={GraduationCap} etiket="Okul">
                  <OkulKampusBaglantisi
                    okul={okul}
                    yol={`/kampusum/${profil.kullaniciAdi}`}
                    onNavigate={onNavigate}
                  />
                </MetaOgesi>
              )}
              {metaBekliyor && (
                <span aria-hidden className="flex h-5 w-40 items-center"><span className="h-4 w-full animate-pulse rounded bg-gray-100" /></span>
              )}
              {ogrenciKimligiGorunur && (okul || metaBekliyor) && satirSonu}
              {/*
                BÖLÜM VE SINIF İKİ AYRI ÖĞE, "·" İLE BİRLEŞMİYOR: bölüm adı
                katalogdan (`departments`), sınıf etiketi kullanıcının
                yazdığı metin. Aynı öğede dursalar, kullanıcı sınıf alanına
                bir bölüm adı yazarak resmî bölümü uzatabilir ya da taklit
                edebilirdi ("Bilgisayar Müh. · Tıp Fakültesi").
              */}
              {ogrenciKimligiGorunur && profil.bolumAdi && (
                <MetaOgesi ikon={BookOpen} etiket="Bölüm">
                  {profil.bolumAdi}
                </MetaOgesi>
              )}
              {ogrenciKimligiGorunur && profil.sinifEtiketi && (
                <MetaOgesi ikon={Layers} etiket="Sınıf">
                  {profil.sinifEtiketi}
                </MetaOgesi>
              )}
              {ogrenciKimligiGorunur && (profil.bolumAdi || profil.sinifEtiketi) && satirSonu}
              {/*
                SIRA İKİ EKRANDA AYNI (kullanıcı bildirimi, 24 Eylül 2026):
                okul → bölüm → sınıf → alan → şehir → katılma. /cv kartında
                okul → bölüm · sınıf → konum → katılma; alan orada yok, öteki
                öğeler aynı sırada. Alan eskiden okulun hemen ardındaydı ve
                bölümle aynı satıra düşüyordu; iki ekranda aynı bilgiler
                farklı sırada okunuyordu.
              */}
              {metaBekliyor && profil.bolumId && (
                <span aria-hidden className="flex h-5 w-36 items-center"><span className="h-4 w-full animate-pulse rounded bg-gray-100" /></span>
              )}
              {ogrenciKimligiGorunur && meslekiAlanAdi && (
                <MetaOgesi ikon={Briefcase} etiket="Mesleki alan">
                  {meslekiAlanAdi}
                  {alanSecilmis && <span className="text-gray-500"> (seçilen alan)</span>}
                </MetaOgesi>
              )}
              {profil.sehir && (
                <MetaOgesi ikon={MapPin} etiket="Şehir">
                  {profil.sehir}
                </MetaOgesi>
              )}
              {katilma && (
                <MetaOgesi ikon={CalendarDays} etiket="Katılma">
                  {katilma}
                </MetaOgesi>
              )}
            </div>
          )}

          {/*
            "EĞİTİM NOTU" META SATIRINA KARIŞMIYOR: resmî bölüm adı
            katalogdan, bu not kullanıcının serbest metni. Aynı satırda
            dursalar, kullanıcının yazdığı bir cümle katalog bilgisiyle aynı
            ağırlıkta okunur ve resmî bölüm adını taklit edebilirdi. Ayrı
            satırda, etiketli ve ikincil tonda kalıyor; `break-words` ile
            sarıyor, sessizce kırpılmıyor.
          */}
          {ogrenciKimligiGorunur && profil.bolumEtiketi && (
            <p className={`mt-1 max-w-2xl break-words text-xs text-gray-600 sm:text-sm ${duzen('', 'col-span-3')}`}>
              <span className="font-semibold">Eğitim notu:</span> {profil.bolumEtiketi}
            </p>
          )}

          {/*
            SAYAÇ SATIRI — tek satır, satır içi: paylaşım, bağlantı, takip.
            "Bağlantıda" diye dördüncü yok — bağlantı simetrik. Takip tek
            yönlü (→ şirket), kişinin kaç şirketi izlediği; sayı herkese
            açık, LİSTE değil. `takipci` çizilmiyor: öğrenci profili takip
            edilemediği için hep sıfır olurdu.

            ÜÇ DURUM, AYNI SATIR: yüklenirken satır içi iskelet, hazırken
            sayılar, alınamadığında cümle — sıfır uydurulmuyor. Üçü de aynı
            `min-h-11` yükseklikte, sayı gelince altı zıplamıyor.
          */}
          {sayacSatiri}

          {/*
            ZİYARETÇİ EYLEM SATIRI — X mobil kalıbı (kullanıcı ekran
            görüntüsü, 24 Eylül 2026): sayaçların altında, tam genişlik.
            [Mesaj] [bağlantı durumu] iki eşit hücre; Mesaj yoksa (bugün
            hep yok, arka ucu yok) bağlantı hapı tek başına tam satır.
            Hücre genişliğini bağlantı düğmesi kendi durumundan seçiyor
            (gelen istekte Kabul et + Reddet tam satır); gerekçe
            `ProfilKimlikKalibi`nde.

            Bağlantı düğmesi YALNIZ ZİYARETÇİ DALINDA: kendine istek
            göndermek şemada da yasak (`kendine_istek_yok`). Düğme kendi
            durumunu sunucudan okuyor.
          */}
          {/*
            ENGELLE (20270225010000): satırın sağında "⋯". Hücreler kendi
            kutularında kalıyor; "⋯" onların genişliğinden pay almıyor.
            Engel konunca bu profil artık okunamıyor: Engellediklerim'e
            gidiliyor, kişi orada adıyla ve "Engeli kaldır"la duruyor.
          */}
          {!sahibiMi && bakanId && (
            <div className={`flex items-start gap-2 ${duzen('', 'col-span-3')}`}>
              <div className={`${ZIYARETCI_EYLEMLERI} min-w-0 flex-1`}>
                {eylemHucreleri}
              </div>
              <div className="mt-3 shrink-0">
                {engelMenusu}
              </div>
            </div>
          )}

          {/* Sahibe özel hata cümleleri: menü tıklanınca kapandığı için burada. */}
          {sahibiMi && yayimlamaDurumu === 'hata' && (
            <p role="alert" className="mt-3 text-xs font-semibold leading-relaxed text-rose-700">
              Profilinin görünürlüğü değiştirilemedi; eski ayarın duruyor. Yeniden deneyebilirsin.
            </p>
          )}
          {sahibiMi && fotografKaldirmaDurumu === 'hata' && (
            <p role="alert" className="mt-3 text-xs font-semibold leading-relaxed text-rose-700">
              Profil fotoğrafın kaldırılamadı; fotoğrafın duruyor. Yeniden deneyebilirsin.
            </p>
          )}
          {bildirimSatiri}
        </div>
      </header>
      )}

      {kampusPaneli}

      {/*
        PAYLAŞIMLAR — Instagram ızgarası (sahibin ekranıyla aynı `galeri`).
        `sahibiMi` ızgaraya da geçiyor: ayrıntı katmanındaki arşivleme bu
        bayrağın içinde, ziyaretçide DOM'a girmiyor.
      */}
      <section aria-labelledby="ziyaretci-paylasimlar" className="min-w-0 space-y-4 max-sm:pt-1 max-lg:space-y-2.5">
        {/* 20 Aralık 2026: kendi profilindeki gibi "Paylaşımlar" (kartlar) / "Medya" (ızgara). */}
        <h2 id="ziyaretci-paylasimlar" className="sr-only">Paylaşımlar</h2>
        {telefonda ? <div ref={sekmeCapasi} className="mx-4 border-b border-gray-200">{sekmeler}</div> : sekmeler}
        {sekme === 'hakkinda' && (bakanId || hakkindaIcerigi) && (
          <div className="space-y-4 px-4 max-sm:pb-4 sm:px-0 xl:hidden">
            {hakkindaIcerigi?.(hakkindaEki) ?? (
              <ZiyaretciYanSutun profil={profil} onNavigate={onNavigate} hakkindaEki={hakkindaEki} kurucuAdlari={telefonda ? kurucuRozetleri : undefined} />
            )}
          </div>
        )}
        {/*
          Cümle, saklanan bir paylaşım olabileceğini hiç söylemiyor (gerekçe
          PaylasimIzgarasi'nin boş durumunda).
        */}
        {sekme === 'liste' && paylasimDurumu === 'hazir' && paylasimlar.length === 0 && topluluktan ? (
          <>
            <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 max-sm:mx-2.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
                <PenLine aria-hidden className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-gray-900">Henüz paylaşım yok.</span>
                <span className="mt-0.5 block text-sm text-gray-600">Paylaşım yaptığında burada göreceksin.</span>
              </span>
            </div>
            {topluluktan}
          </>
        ) : sekme === 'liste' && paylasimDurumu === 'hazir' && (
          <ProfilPaylasimListesi paylasimlar={paylasimlar} profil={profil} onNavigate={onNavigate} oneCikanId={oneCikanId} bosMetin="Henüz paylaşım yok." />
        )}
        <div className={(sekme === 'liste' && paylasimDurumu === 'hazir') || sekme === 'hakkinda' ? 'hidden' : ''}>
        <PaylasimIzgarasi
          paylasimlar={fotograflilar}
          bosMetni="Henüz fotoğraf yok."
          durum={paylasimDurumu}
          onYenidenDene={onPaylasimlariYenile}
          sahibiMi={sahibiMi}
          onArsivlendi={sahibiMi ? onPaylasimArsivlendi : undefined}
          gorunum="galeri"
          kullaniciAdi={profil.kullaniciAdi}
        />
        </div>
      </section>
    </div>
  );
};
