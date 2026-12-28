import { LG_SORGUSU, useGenisEkran } from './useGenisEkran';
import { useKulupHareketleri } from './useKulupHareketleri';
import { useYapiskanUst } from './useYapiskanUst';
import React from 'react';
import { Bell, Search, X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  akisiGetir,
  baglantilarimiGetir,
  begeniDurumuGetir,
  yorumSayilariGetir,
  kaydetmeDurumuGetir,
  kendiSosyalProfiliGetir,
  resmiSessizMi,
  resmiSessizYaz,
  takipEttiklerimiGetir,
  type AkisPaylasimi,
  type BaglantiKisisi,
  type BegeniDurumu,
  type SosyalProfil,
  type PaylasimTuru,
} from '../../lib/queries/sosyal';
import { AkisKarti } from './AkisKarti';
import { AkisIskeleti } from './AkisIskeleti';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { GununSorusu } from './GununSorusu';
import { SoruCevaplari } from './SoruCevaplari';
import { KulupAkisBasligi, KulupleriKesfet, Kuluplerim, useToplulukKulupleri } from './ToplulukKulupleri';
import { KulupAkisPaneli } from './KulupAkisi';
import { ToplulukMenusu } from './ToplulukMenusu';
import { MesajKutusuDugmesi } from '../mesaj/MesajKutusuDugmesi';
import { SAYFA_GENISLIGI } from '../../lib/duzen';
import { gununSorusu } from '../../lib/gunun-sorusu.mjs';
import { BaglantiSeridi, BaglantiSeridiIskeleti } from './BaglantiSeridi';
import { YaziPaylasimKutusu, type YaziTaslagi } from './YaziPaylasimKutusu';
import { ProfilFotografi } from './ProfilFotografi';
import { KisiListesi, KullaniciAramaSonuclari } from './KullaniciArama';
import { TakipListesi, useTakipListesi } from './TakipListesi';
import {
  OneriSeridi,
  TaniyorOlabilecegin,
  AlanimUyeleri,
  IliskiliAlanlarKesfi,
  MeslekiAlanKarti,
  useMeslekiAlan,
} from './MeslekiAlanParcalari';

/**
 * /agim — bağlantılarının ve alanının akışı.
 *
 * YOĞUNLUK INSTAGRAM'DAN, KURALLAR SUNUCUDAN
 * ------------------------------------------
 * Telefonda: kompakt başlık ve kenardan kenara paylaşımlar. Kart kutusu ve gri bant yok — akış tek bir beyaz yüzey.
 * Masaüstünde ortalanmış tek sütun ve sağda öneri şeridi.
 *
 * GÖRÜNÜRLÜK BURADA KARAR VERİLMİYOR. `akisiGetir` "bütün paylaşımları"
 * istiyor; hangisinin geleceğine `posts` okuma politikası karar veriyor
 * (aynı sektör + yayında + engelsiz + kitleye göre bağlantı şartı).
 * İstemciye ikinci bir kural yazmak, iki tanımın zamanla ayrışması
 * demek olurdu.
 *
 * BAĞLANTI KUTULARI BURADA DEĞİL
 * ------------------------------
 * "Bağlantılar / Gelen istekler / Gönderilen istekler" üç kutusu
 * akıştan çıktı ve `/agim/baglantilar` ekranına taşındı. Üst
 * başlıktaki kişiler ikonu oraya götürüyor ve bekleyen istek varsa
 * üzerinde GERÇEK sayı taşıyor.
 *
 * TAKİP ETTİĞİN ŞİRKETLER
 * ------------------------
 * Telefonda akışın ALTINDA (`takip_ettiklerim`, yalnız kendi listesi). Geniş
 * ekranda sağ sütundan 28 Aralık 2026'da kalktı (kullanıcı tasarımı); aynı
 * liste kendi sayfasında ve İlanlar'ın sağ sütununda. Boşsa kısa cümle.
 *
 * GENİŞ EKRAN DÜZENİ (28 Aralık 2026, kullanıcı tasarımı)
 * -------------------------------------------------------
 * Solda menü ve "Kulüplerim", ortada kutu, sekmeler ve akış, sağda
 * tanışabileceğin kişiler; günün sorusu akışın başında. Yan sütunlar yapışkan.
 */

interface Props {
  kullaniciId: string | null;
  oturumHazir: boolean;
  onNavigate: (yol: string) => void;
  onGirisGerekli?: () => void;
  /**
   * PAYLAŞIMA HAZIR OLMAYAN KULLANICI İÇİN ÇIKIŞ.
   *
   * Fotoğraf simgesi artık telefonun seçicisini doğrudan açıyor ve
   * paylaşım akıştan tamamlanıyor. Ama paylaşabilmenin ön koşulu var
   * (profil yayında + alan seçili; bkz. `paylasabilirMi`); koşul
   * sağlanmıyorsa seçiciyi açmak kullanıcıya fotoğraflarını
   * seçtirip sonra reddetmek olurdu. O durumda profil tarafına
   * gidiliyor, eksik orada söyleniyor.
   */
  onPaylasimOlustur?: () => void;
  /**
   * Oturum sahibinin eski kamera düğmesiyle yüklenmiş fotoğrafı.
   * `social_profiles.avatar_path` boşsa kendi paylaşımlarında yedek
   * olarak kullanılıyor; bkz. `AkisKarti.yedekAvatarAdresi`.
   */
  ogrenciAvatarAdresi?: string | null;
  /**
   * MESLEKİ ALAN GÖRÜNÜMLERİ: /agim (akış) ve /agim/alanim (Üyeler), aynı
   * kabukta. /agim/kesfet de Üyeler'i açıyor (28 Aralık 2026): kullanıcı iki
   * sayfayı ayırt edemedi; eski bağlantılar ve bildirimler çalışmaya devam ediyor.
   */
  bolum?: 'akis' | 'alanim' | 'kesfet';
  /** `/agim?kulup=<slug>`: orta sütun o kulübün paylaşımlarını gösteriyor (28 Aralık 2026). */
  kulupSlug?: string | null;
}

type Durum = 'yukleniyor' | 'hazir' | 'hata';

/*
  İKON DÜĞMESİ ORTAK ÜST ÇUBUKLA AYNI ÖLÇÜDE

  40 pikseldi; paylaşılan üst çubukta (Header.tsx) ikon düğmeleri 44.
  Çubuğun kendi yüksekliği de o düğmeden türüyordu, yani Ağım'ın üst
  çubuğu öteki sayfalardan 8 piksel kısa duruyordu (ölçüldü: 53'e karşı
  61). İkonun kendisi zaten 24 piksel ve öyle kalıyor — değişen yalnız
  dokunma kutusu.
*/
const IKON = `relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`;

/*
  Yalnız kısayollarla verilebilen türler (28 Aralık 2026): Projeler ve
  Etkinlikler artık seçilemiyor, sekmeleri giderek boşalırdı. Eski
  paylaşımların etiketi kartta duruyor.
*/
const TUR_SEKMELERI: { deger: PaylasimTuru | null; etiket: string }[] = [
  { deger: null, etiket: 'Tümü' },
  { deger: 'deneyim', etiket: 'Deneyimler' },
  { deger: 'soru', etiket: 'Soru & Cevap' },
];

/** Son görülen hâl (bkz. lib/oturum-bellegi). */
interface AkisBellegi {
  akis: AkisPaylasimi[];
  begeniler: Map<string, BegeniDurumu>;
  kayitlilar: Set<string> | null;
  yorumSayilari: Map<string, number>;
}
type BaglantiBellegi = { kabul: BaglantiKisisi[]; bekleyen: number; haric: Set<string> };

/* Kullanıcı değişince durum baştan: öncekinin akışı bir an bile görünmesin. */
export const AgimSayfasi: React.FC<Props> = (props) => <AgimIcerigi key={props.kullaniciId ?? 'misafir'} {...props} />;

const AgimIcerigi: React.FC<Props> = ({
  kullaniciId,
  oturumHazir,
  onNavigate,
  onGirisGerekli,
  onPaylasimOlustur,
  ogrenciAvatarAdresi = null,
  bolum: gelenBolum = 'akis',
  kulupSlug = null,
}) => {
  const bolum = gelenBolum === 'akis' ? 'akis' : 'alanim';
  const [bellek] = React.useState(() => ({
    akis: bellektenOku(kullaniciId, 'akis') as AkisBellegi | undefined,
    profil: bellektenOku(kullaniciId, 'profil') as SosyalProfil | null | undefined,
    baglantilar: bellektenOku(kullaniciId, 'baglantilar') as BaglantiBellegi | undefined,
    resmiSessiz: bellektenOku(kullaniciId, 'resmi') as boolean | undefined,
  }));
  const [durum, setDurum] = React.useState<Durum>(bellek.akis ? 'hazir' : 'yukleniyor');
  const [akis, setAkis] = React.useState<AkisPaylasimi[]>(bellek.akis?.akis ?? []);
  const [benim, setBenim] = React.useState<SosyalProfil | null>(bellek.profil ?? null);
  /* Akıştan ayrı: profil gelir gelmez alan okunuyor, akış da profili beklemiyor. */
  const [profilDurumu, setProfilDurumu] = React.useState<Durum>(bellek.profil === undefined ? 'yukleniyor' : 'hazir');
  const [bekleyenIstek, setBekleyenIstek] = React.useState(bellek.baglantilar?.bekleyen ?? 0);
  /*
    BAĞLANTI KÜRELERİ (kullanıcı kararı, 24 Eylül 2026: küre profile götürür)

    Küreler akışı süzmüyor; her küre kişinin profiline giden bağlantı
    (gerekçe BaglantiSeridi'nde). Akış her zaman bütün akış.
  */
  const [baglantilar, setBaglantilar] = React.useState<BaglantiKisisi[]>(bellek.baglantilar?.kabul ?? []);
  /* Öneriden çıkarılacaklar: kendin, bağlantıların, iki yöndeki bekleyen istekler. */
  const [haric, setHaric] = React.useState<Set<string> | null>(bellek.baglantilar?.haric ?? null);
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(bellek.akis?.begeniler ?? new Map());
  /* null: henüz okunmadı ya da okunamadı; kaydet düğmesi o hâlde pasif. */
  const [kayitlilar, setKayitlilar] = React.useState<Set<string> | null>(bellek.akis?.kayitlilar ?? null);
  const [yorumSayilari, setYorumSayilari] = React.useState<Map<string, number>>(bellek.akis?.yorumSayilari ?? new Map());
  /*
    ARAMA BAŞLIKTA BİR SİMGE, KUTU DEĞİL.

    Telefonda sitenin büyük üst çubuğu bu sayfada gizli, yani oradaki
    arama kutusu da yok. Kutuyu doğrudan başlığa koymak markayı ve dört
    simgeyi sıkıştırırdı; simge açılıp altında tam genişlikte bir alan
    veriyor. Sonuçları çizen bileşen üst çubuktakiyle AYNI
    (`KullaniciAramaSonuclari`) — ikinci bir arama arayüzü yazmak, aynı
    sorgunun iki farklı sonuç listesi demek olurdu.
  */
  const [aramaAcik, setAramaAcik] = React.useState(false);
  const [arama, setArama] = React.useState('');


  /*
    Paylaşım tamamlanınca akış yeniden okunuyor. Yeni paylaşımı elle
    listeye eklemek, sunucunun görünürlük kurallarını istemcide ikinci
    kez yazmak olurdu.
  */
  const [tazeleme, setTazeleme] = React.useState(0);
  const akisTaze = React.useRef(false);
  /*
    FOTOĞRAF PAYLAŞMA GİRİŞİ ORTAK BİLEŞENDEN

    Simge, gizli dosya kutusu ve besteci burada yazılmıştı; profil
    sayfasına da aynı giriş istendi. İkinci bir kopya, iki ekranın
    zamanla ayrışması demekti. (Boş durumdaki geniş düğme ve onun için
    tutulan kol 25 Eylül 2026'da kalktı: akışın başındaki oluşturucu aynı
    işi yapıyor.)
  */
  /*
    RESMÎ İÇERİK SESSİZDE Mİ

    Sunucu sessizliği bir YETKİ kuralı saymıyor (bkz.
    20260928010000): süzgeç akış sorgusunda. Ekranın da bilmesi
    gerekiyor, çünkü sessize alan kullanıcıya geri dönüş yolunu
    göstermek zorundayız — susturduğu şeyi nasıl geri açacağını
    bilmeyen kullanıcı, sessizliği kalıcı bir kayıp sanır.
  */
  const [resmiSessiz, setResmiSessiz] = React.useState(bellek.resmiSessiz ?? false);
  /*
    KIRILIM KANCASI DA KAPILARIN ÜSTÜNDE: altındayken /agim doğrudan
    açılınca (yenileme, bildirim) oturum okunurken bir kanca eksik
    çağrılıyor, sayfa "Rendered more hooks" ile bomboş kalıyordu
    (ölçüldü, 22 Aralık 2026).

    Takip ettiğin şirketler — oturum kapılarının ÜSTÜNDE (kancalar dallara
    giremez; bkz. aşağıdaki keşif etkisinin gerekçesi). Oturum yokken
    `etkin` false ve istek atılmıyor.
  */
  const genisEkran = useGenisEkran(LG_SORGUSU);
  /* Liste yalnız telefonda çiziliyor; geniş ekran boşuna istek atmıyor. */
  const takipEttiklerim = useTakipListesi(takipEttiklerimiGetir, Boolean(oturumHazir && kullaniciId && !genisEkran));
  const kulupVerisi = useToplulukKulupleri(oturumHazir ? kullaniciId : null);
  const kulupHareketleri = useKulupHareketleri(oturumHazir && kullaniciId ? kullaniciId : null);
  const [solSutun, setSolSutun] = React.useState<HTMLElement | null>(null);
  const solUst = useYapiskanUst(solSutun);
  const [kulupTazeleme, setKulupTazeleme] = React.useState(0);
  /* Yarım yazı her yer için ayrı (akış ve her kulüp); sayfadan çıkınca gidiyor. */
  const taslaklar = React.useRef(new Map<string, YaziTaslagi>());
  const taslak = (yer: string) => {
    if (!taslaklar.current.has(yer)) taslaklar.current.set(yer, {});
    return taslaklar.current.get(yer);
  };
  /* Günün sorusu kutuyu açıyor; `no` aynı soruya ikinci basışı da ayırt ediyor. */
  const [soruIstegi, setSoruIstegi] = React.useState<{ soru: string; no: number } | null>(null);

  React.useEffect(() => {
    if (!oturumHazir || !kullaniciId) return;
    let iptal = false;
    const yaz = <T,>(uygula: (deger: T) => void) => (deger: T) => {
      if (!iptal) uygula(deger);
    };
    /* Eldeki akış duruyor, yenisi gelince değişiyor; iskelet yalnız hiç veri yokken. */
    akisTaze.current = false;
    setDurum((d) => (d === 'hazir' ? d : 'yukleniyor'));
    setProfilDurumu((d) => (d === 'hazir' ? d : 'yukleniyor'));

    /*
      HER PARÇA KENDİ GELDİĞİNDE ÇİZİLİYOR (22 Aralık 2026)

      Akış, profil, bağlantılar, sessizlik, beğeni, kayıt ve yorumların
      tamamı bitene kadar iskelette duruyordu; istek başına 200 ms ile ilk
      gönderi 1332 ms'de geliyordu (ölçüldü). Artık yalnız kendi sorgusunu
      bekliyor. Beğeni ve kayıt gelene kadar düğmeleri pasif (AkisKarti).
    */
    akisiGetir({
      kullaniciId,
      /*
        Beğeni ve kayıt durumu TOPLU okunuyor. Her kart kendi isteğini
        atsaydı yirmi paylaşımlık bir akış kırk istek açardı. Üçü de kimlik
        belli olunca başlıyor: yorum sayısı kartın boyunu değiştirdiği için
        akıştan önce gelmesi, kartın sonradan uzamaması demek.
      */
      onKimlikler: (idler) => {
        if (iptal) return;
        begeniDurumuGetir(idler).then(yaz(setBegeniler)).catch(() => {});
        kaydetmeDurumuGetir(idler).then(yaz(setKayitlilar)).catch(() => {});
        yorumSayilariGetir(idler).then(yaz(setYorumSayilari)).catch(() => {});
      },
    })
      .then(
        yaz((paylasimlar) => {
          akisTaze.current = true;
          setAkis(paylasimlar);
          setDurum('hazir');
        }),
      )
      .catch(yaz(() => setDurum((d) => (d === 'hazir' ? d : 'hata'))));

    /* Aynı anda `akisiGetir` de soruyor; istek paylaşılıyor (`ucustaPaylas`). */
    resmiSessizMi(kullaniciId)
      .catch(() => false)
      .then(
        yaz((sessiz) => {
          bellegeYaz(kullaniciId, 'resmi', sessiz);
          setResmiSessiz(sessiz);
        }),
      );

    kendiSosyalProfiliGetir(kullaniciId)
      .then(
        yaz((profil) => {
          bellegeYaz(kullaniciId, 'profil', profil);
          setBenim(profil);
          setProfilDurumu('hazir');
        }),
      )
      .catch(yaz(() => setProfilDurumu((d) => (d === 'hazir' ? d : 'hata'))));

    baglantilarimiGetir(kullaniciId)
      .then((b) => {
        const veri: BaglantiBellegi = {
          kabul: b.kabul,
          bekleyen: b.gelen.length,
          haric: new Set([kullaniciId, ...[...b.kabul, ...b.gelen, ...b.giden].map((k) => k.kisiId)]),
        };
        if (!iptal) bellegeYaz(kullaniciId, 'baglantilar', veri);
        return veri;
      })
      /* Alınamadıysa eldeki liste kalıyor; hiç yoksa boş liste. */
      .catch(() => bellek.baglantilar ?? { kabul: [], bekleyen: 0, haric: new Set([kullaniciId]) })
      .then(
        yaz((b) => {
          setBekleyenIstek(b.bekleyen);
          setBaglantilar(b.kabul);
          setHaric(b.haric);
        }),
      );

    return () => {
      iptal = true;
    };
  }, [kullaniciId, oturumHazir, tazeleme]);

  /* Beğeni ve kaydetme de işlensin diye durumdan yazılıyor; tazeleme sürerken yazılmıyor. */
  React.useEffect(() => {
    if (!akisTaze.current) return;
    bellegeYaz(kullaniciId, 'akis', { akis, begeniler, kayitlilar, yorumSayilari } satisfies AkisBellegi);
  }, [kullaniciId, akis, begeniler, kayitlilar, yorumSayilari]);

  /*
    KEŞİF ETKİSİ YETKİ KAPISININ ÜSTÜNDE

    Kancalar dallara giremez. Bu etki aşağıdaki `if (!oturumHazir)
    return` satırlarının ALTINDAYDI ve oturum okunurken çalışan render
    daha az kanca çağırıyordu: React #310, ekran bomboş (canlıda
    ölçüldü, 13 Eylül 2026). Veri okuyan her kanca kapıların üstünde
    duruyor; kapılar yalnız ÇİZİMİ kesiyor.
  */
  /*
    "KULLANICI İÇERİĞİ" = RESMÎ OLMAYAN PAYLAŞIM

    Sayıya değil TÜRE bakılıyor: akışta yirmi resmî paylaşım olsa da
    kullanıcı hâlâ kimseyi tanımıyor demektir.
  */
  const kullaniciIcerigiVar = akis.some((p) => !p.resmiMi);

  /*
    MESLEKİ ALAN (Faz A tabloları): alan, ilişkili alanlar, üyeler, sayılar
    ve istek atılabilen öneriler. Profil okunana kadar (`benim` null)
    istek atılmıyor; kanca kapıların üstünde (kanca sırası sabit).
  */
  const okunanAlan = useMeslekiAlan(
    kullaniciId,
    profilDurumu === 'hazir' ? (benim?.bolumId ?? null) : undefined,
    haric,
    tazeleme,
  );
  /* Profil okunamadıysa alan da bilinmiyor: sonsuz iskelet yerine hata cümlesi. */
  const alanVerisi = React.useMemo(
    () => (profilDurumu === 'hata' ? { ...okunanAlan, durum: 'hata' as const, alan: null } : okunanAlan),
    [okunanAlan, profilDurumu],
  );

  /*
    ANA AKIŞ KURALI SUNUCUDA (Faz B-1, 20270227010000)

    Faz C'de akış burada, tarayıcıda daraltılıyordu. Kural artık
    `akis_paylasimlari`nda: kendi paylaşımın, resmî duyurular, takip ettiğin
    şirketler ve aynı mesleki alandaki öğrenciler. Gelen liste olduğu gibi
    çiziliyor; istemcide ikinci bir kural yok.
  */
  /*
    TÜR SÜZGECİ (19 Aralık 2026). Süzme istemcide, yüklenmiş akış üzerinde; görünürlük
    kuralı yine sunucuda (bkz. yukarı). Türsüz eski paylaşımlar yalnız
    "Tümü"nde.
  */
  const [turSuzgeci, setTurSuzgeci] = React.useState<PaylasimTuru | null>(null);
  /* Bu oturumda istek gönderilenler; şerit yeniden kurulunca hatırlanıyor. */
  const [istekGonderilenler, setIstekGonderilenler] = React.useState<Set<string>>(new Set());
  const gosterilenAkis = turSuzgeci ? akis.filter((p) => p.tur === turSuzgeci) : akis;
  /* --------------------------------------------------------- yetki kapısı */

  if (!oturumHazir) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  if (!kullaniciId) {
    return (
      <div className="mx-auto max-w-md space-y-3 px-4 py-12 text-center">
        <h1 className="text-lg font-extrabold text-gray-900">Topluluk için giriş gerekiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Akış, bağlantılarının ve alanındaki kişilerin paylaşımlarından oluşuyor.
        </p>
        {onGirisGerekli && (
          <button
            type="button"
            onClick={onGirisGerekli}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            Giriş yap
          </button>
        )}
      </div>
    );
  }

  /*
    KULÜP GÖRÜNÜMÜ yalnız üye olunan kulüpte; üye olunmayan ya da bilinmeyen
    adreste normal akış. Liste gelene kadar ikisi de çizilmiyor: yenilemede
    önce akış görünüp sonra kulübe dönmesin.
  */
  const istenenSlug = bolum === 'akis' ? kulupSlug : null;
  const kulupBekleniyor = Boolean(istenenSlug) && kulupVerisi.durum === 'yukleniyor';
  const seciliKulup = kulupVerisi.kulupler.find((k) => k.uyeMiyim && k.slug === istenenSlug) ?? null;
  const kulupte = kulupBekleniyor || seciliKulup !== null;

  const benimAd = benim?.gorunenAd ?? (benim?.kullaniciAdi ? `@${benim.kullaniciAdi}` : 'Sen');

  /*
    Sunucunun koyduğu ön koşulun aynısı: profil yayında değilken ya da
    alan seçilmemişken paylaşım satırı zaten reddediliyor
    (`paylasim_kitlesi_kilidi` ve profil politikaları). Kapı burada da
    var ki kullanıcı fotoğraflarını yükledikten SONRA reddedilmesin.
  */
  const paylasabilirMi = Boolean(benim?.yayindaMi && benim?.sektorId);


  /* ------------------------------------------------------------- başlık */

  const baslik = (
    /*
      ÜST ÇUBUK ÖTEKİ SAYFALARLA AYNI KUTUDA

      Yükseklik `py-1.5` ile düğmeden türüyordu (40 + 12 = 52) ve
      paylaşılan üst çubuk 60 pikseldi; Ağım'a geçince çubuk gözle
      görülür şekilde alçalıyordu. Artık yükseklik SABİT (`h-15` = 60) ve
      Header.tsx'teki satırla birebir aynı: aynı yan boşluk (`px-2.5`),
      aynı dikey ortalama, aynı 1 piksellik alt çizgi.

      `relative`: marka mutlak konumla ortalanıyor (aşağıda).
    */
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white lg:hidden">
      {/* 56 px ve 16 px yan boşluk: sitenin üst çubuğuyla aynı (25 Eylül 2026). */}
      <div className="relative flex h-14 items-center gap-1 px-4">
      {/*
        MARKA ORTADA, SİMGELER İKİ YANDA (kullanıcı isteği, 16 Eylül 2026)

        Site üst çubuğuyla aynı kural: marka mutlak konumla tam ortada.
        Solda paylaş, sağda arama ve zil yan yana (sitenin her sayfasında
        arama zilin yanında). Bağlantılar simgesi başlıktan kalktı: bağlantılar
        artık akışın üstündeki küre şeridinde, bekleyen istek rozeti de orada.

        Ölçü SİTE LOGOSUYLA AYNI: `Logo` bileşeni `md` boyutunda
        `text-[28px] sm:text-2xl tracking-[-0.03em]` ve `font-black`
        kullanıyor.
      */}
      {/*
        MARKA İLANLARA GÖTÜRÜYOR, EV SİMGESİ KALKTI (kullanıcı isteği,
        25 Eylül 2026). Ev simgesi logoyla aynı adrese (`/`, öğrencide
        İlanlar) gidiyordu; artık o işi marka yapıyor, sitenin ortak üst
        çubuğundaki logo gibi. Gerçek `<a>`: orta tuş ve yeni sekme çalışıyor.
      */}
      {/* 360 pikselin altında 28 piksellik marka zilin altına giriyordu; orada 20. */}
      <h1 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[28px] font-black leading-none tracking-[-0.03em] text-gray-900 max-[359px]:text-[20px] sm:text-2xl">
        <a
          href="/"
          aria-label="StajımVar — staj ilanları"
          onClick={(olay) => {
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
            olay.preventDefault();
            onNavigate('/');
          }}
          className={`rounded-lg ${ODAK_HALKASI}`}
        >
          Stajım<span className="text-blue-600">Var</span>
        </a>
      </h1>

      {/*
        FOTOĞRAF PAYLAŞ SİMGESİ ÜST ÇUBUKTAN KALKTI (mobil sadeleştirme,
        25 Eylül 2026): paylaşımın tek girişi akışın başındaki "Bir şey
        paylaş…" oluşturucusu (aşağıda, `olusturucu`). Solda yalnız mesajlar.
      */}
      {/*
        MESAJLAR — sitenin üst çubuğundaki ikonun aynısı (kendi rozetini
        kendisi okuyor). Telefonda Ağım'da büyük çubuk gizli olduğu için
        burada ayrıca duruyor; yoksa akıştaki öğrencinin mesaj kutusuna
        giden bir yolu kalmazdı. Ağım'ın tek sol aksiyonu.
      */}
      <MesajKutusuDugmesi onNavigate={onNavigate} className="-ml-2.5 rounded-full text-gray-800 hover:bg-gray-100" />

      {/* Sağ küme: zil ve arama yan yana. */}
      <span aria-hidden className="flex-1" />

      <button
        type="button"
        onClick={() => onNavigate('/agim/baglantilar')}
        aria-label="Bildirimler"
        className={IKON}
      >
        <Bell aria-hidden className="h-6 w-6" />
      </button>

      {/* Arama en sağda: sitenin üst çubuğuyla aynı sıra (zil, sonra arama). */}
      <button
        type="button"
        onClick={() => {
          setAramaAcik((a) => !a);
          if (aramaAcik) setArama('');
        }}
        aria-label={aramaAcik ? 'Aramayı kapat' : 'Kişi ara'}
        aria-expanded={aramaAcik}
        className={IKON}
      >
        {aramaAcik ? (
          <X aria-hidden className="h-6 w-6" />
        ) : (
          <Search aria-hidden className="h-6 w-6" />
        )}
      </button>
      </div>
    </header>
  );

  /* Arama alanı başlığın ALTINDA, tam genişlikte; başlık sıkışmıyor. */
  const aramaAlani = aramaAcik ? (
    <div className="border-b border-gray-200 bg-white px-4 py-2.5 lg:hidden">
      <label className="relative block">
        <span className="sr-only">Kişi ara</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={arama}
          autoFocus
          onChange={(o) => setArama(o.target.value)}
          placeholder="Kullanıcı adı ara"
          className={`h-11 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-500 ${ODAK_HALKASI}`}
        />
      </label>

      {/*
        Sonuçları çizen bileşen üst çubuktakiyle aynı: sorgu üç harften
        kısaysa istek atmıyor ve "sonuç yok" ile "henüz arama yok"
        ayrımını kendisi yapıyor.
      */}
      <div className="mt-2">
        <KullaniciAramaSonuclari
          sorgu={arama}
          onNavigate={onNavigate}
          onSecildi={() => {
            setArama('');
            setAramaAcik(false);
          }}
          gomuluBaslik="Kişiler"
        />
      </div>
    </div>
  ) : null;

  /* ---------------------------------------------------------------- akış */

  const begeniYaz = (postId: string, yeni: BegeniDurumu) =>
    setBegeniler((o) => new Map(o).set(postId, yeni));

  const kayitYaz = (postId: string, kayitli: boolean) =>
    setKayitlilar((o) => {
      const y = new Set(o ?? []);
      if (kayitli) y.add(postId);
      else y.delete(postId);
      return y;
    });

  const profilAc = (kullaniciAdi: string) => onNavigate(`/profil/${kullaniciAdi}`);

  /*
    SESSİZLİK ANINDA EKRANA YANSIYOR

    Sunucu yazması beklenip sonra akış yeniden okunsaydı, kullanıcı
    "Sessize al"a bastıktan sonra resmî kartlara bakmaya devam ederdi.
    Yazma başarısız olursa liste ESKİ hâline dönüyor — yalan söylemeden
    hızlı olmanın yolu bu.
  */
  const sessizligiDegistir = async (sessiz: boolean) => {
    if (!kullaniciId) return;
    const oncekiAkis = akis;
    setResmiSessiz(sessiz);
    if (sessiz) setAkis((o) => o.filter((p) => !p.resmiMi));
    try {
      await resmiSessizYaz(kullaniciId, sessiz);
      if (!sessiz) setAkis(await akisiGetir({ kullaniciId }));
    } catch {
      setResmiSessiz(!sessiz);
      setAkis(oncekiAkis);
    }
  };

  const bosDurum = (
    /*
      ÜÇ AYRI BOŞ KUTU YOK.

      Eskiden boşluk üç kutuya bölünmüştü ("bağlantın yok", "istek yok",
      "gönderdiğin istek yok") ve üçü de kullanıcıya YAPACAK BİR ŞEY
      söylemiyordu. Boş akışta gereken şey açıklama değil, çıkış: nasıl
      bağlanacağın ve ne paylaşacağın.

      ÖNERİLEN KİŞİ LİSTESİ KALDIRILDI — hem buradan hem üstteki halka
      şeridinden hem de masaüstü sütunundan. Satırlar `social_profiles`
      tablosundan gerçekten geliyordu ama arkalarındaki hesapların bir
      kısmı deneme kaydı; onları "alanındaki kişiler" diye önermek,
      kullanıcıya gerçek olmayan bir topluluk göstermek olurdu.
      Sorgusu da silindi (bkz. lib/queries/sosyal): kullanılmayan bir
      dışa aktarım, yarın yanlışlıkla geri bağlanmayı kolaylaştırır.
    */
    <div className="space-y-6 px-4 py-8">
      <div className="space-y-1.5 text-center">
        <h2 className="text-base font-extrabold text-gray-900">Akışın henüz boş</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          Akışın, mesleki alanındaki öğrencilerin paylaşımlarından ve takip ettiğin şirketlerden oluşuyor.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onNavigate('/agim/baglantilar')}
          className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          Bağlantılarını yönet
        </button>
        {/*
          "İlk paylaşımını oluştur" KALKTI (25 Eylül 2026): hemen üstteki
          "Bir şey paylaş…" oluşturucusu aynı kolu açıyor; ikinci bir mavi
          düğme aynı işi tekrarlıyordu. Geniş ekranda sol sütundaki
          "Fotoğraf paylaş" duruyor.
        */}
      </div>
    </div>
  );

  /*
    SESSİZE ALINAN ŞEY GERİ AÇILABİLİR OLMALI

    Sessizlik ayarlar ekranının dibinde saklansaydı, kullanıcı
    susturduğu kaynağı bir daha bulamazdı. Satır yalnız sessizken
    çiziliyor ve akışın en üstünde: kaybolan içeriğin yerinde duruyor.
  */
  const sessizlikSatiri = resmiSessiz ? (
    <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 max-lg:mx-2.5 max-lg:rounded-2xl max-lg:border max-lg:bg-white max-lg:py-1">
      <p className="text-[13px] text-gray-700">StajımVar'ın resmî içerikleri sessizde.</p>
      <button
        type="button"
        onClick={() => void sessizligiDegistir(false)}
        className={`shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[13px] font-bold text-blue-700 min-h-11 hover:bg-blue-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        Sesi aç
      </button>
    </div>
  ) : null;

  /*
    KEŞİF — RESMÎ İÇERİĞİN YANINDA, YERİNE DEĞİL

    Akışta kullanıcı içeriği yokken çiziliyor; resmî paylaşımlar
    kalkmıyor, blok onların altına giriyor. Kullanıcı içeriği geldiği
    anda kayboluyor (bkz. `kullaniciIcerigiVar`).

    Kimlerin listeye girdiği sunucuda sınırlı: aynı alan, yayında ve
    adı doldurulmuş profiller — yarım bırakılmış deneme kayıtları
    dışarıda (bkz. `alanindakiKisiler`).
  */
  const kesif = genisEkran && !kullaniciIcerigiVar ? alanVerisi.oneriAyni : [];
  /*
    TELEFONDA KİŞİLER VE KULÜPLER (22 Aralık 2026, kullanıcı isteği)

    Kişiler ikinci paylaşımdan sonra yana kaydırılan kartlarla; kulüpler
    üst üste yığılmasın diye beşinciden sonra, akış kısaysa sayfanın
    sonunda. Yalnız bir yerleşim çiziliyor: kanca geniş ekranı
    biliyor, gizli kopya kendi isteğini atmıyor.
  */
  /* Alan belliyse (ya da okunuyorsa) kart değil tek satır; boşluğu da küçük. */
  const alanSatiri = alanVerisi.durum === 'yukleniyor' || Boolean(alanVerisi.alan);
  /*
    ALAN BELLİ OLMADAN KART YERİ AÇILMIYOR (28 Aralık 2026, kullanıcı
    şikâyeti): iskelet geniş ekranda paylaşım kutusunu 176 piksel aşağı
    itiyor, alanı olan üyede kart hiç gelmediği için sayfa yukarı
    zıplıyordu (ölçüldü). Telefonda Üyeler'de alan satırı
    gerçekten çiziliyor; yalnız orada yeri tutuluyor.
  */
  const alanKartiVar =
    !kulupte && (alanVerisi.durum === 'yukleniyor' ? !genisEkran && bolum !== 'akis' : bolum !== 'akis' || !alanVerisi.alan);
  /* Üyeler'de önce kendi alanın: boyu bilinmeden altına ikinci bölüm çizilse aşağı itilirdi. */
  const uyelerOkunuyor = bolum === 'alanim' && alanVerisi.durum === 'yukleniyor';
  const mobilOneriler = !genisEkran ? (
    <OneriSeridi
      veri={alanVerisi}
      benId={kullaniciId}
      onNavigate={onNavigate}
      gonderilenler={istekGonderilenler}
      onGonderildi={(id) => setIstekGonderilenler((o) => new Set(o).add(id))}
    />
  ) : null;
  /* Geniş ekranda ilk gönderiden sonra (kullanıcı tasarımı); telefonda kişi şeridiyle yığılmasın diye beşinciden sonra. */
  const kulupSirasi = genisEkran ? 0 : 4;
  const kuluplerAkista = gosterilenAkis.length > kulupSirasi;
  const kulupSatiri = durum === 'hazir' && <KulupleriKesfet veri={kulupVerisi} onNavigate={onNavigate} />;
  /* Yalnız "Tümü"nde: tür süzgeci seçiliyken soru o türden bir paylaşım gibi görünürdü. */
  const soru = gununSorusu();
  const soruKarti = !turSuzgeci && (
    <div className="pb-3 sm:pb-4">
      <GununSorusu
        soru={soru}
        onProfilAc={profilAc}
        onCevapla={() => setSoruIstegi((o) => ({ soru, no: (o?.no ?? 0) + 1 }))}
        cevaplar={
          <SoruCevaplari
            key={soru}
            soru={soru}
            kullaniciId={kullaniciId}
            ogrenciAvatarAdresi={ogrenciAvatarAdresi}
            tazele={tazeleme}
            onNavigate={onNavigate}
          />
        }
      />
    </div>
  );

  const kesifBlogu = kesif.length > 0 ? (
    <section className="space-y-3 border-t border-gray-200 px-4 py-5">
      <div className="space-y-1">
        <h2 className="text-base font-extrabold text-gray-900">Alanındaki kişiler</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          Bağlantı kurduğunda paylaşımları akışına düşüyor.
        </p>
      </div>
      <KisiListesi kisiler={kesif} onNavigate={onNavigate} />
    </section>
  ) : null;

  /* Aynı liste iki yerleşimde; hangisinin göründüğüne kırılım karar veriyor. */
  const takipListesi = (
    <TakipListesi
      liste={takipEttiklerim}
      bosMetin="Henüz şirket takip etmiyorsun."
      hataMetni="Takip ettiğin şirketler alınamadı."
      onNavigate={onNavigate}
      bakanId={kullaniciId}
      takipBirakilabilir
    />
  );
  const takipBlogu = (
    <section aria-labelledby="agim-takip-mobil" className="mx-2.5 mt-3 space-y-3 rounded-2xl border border-gray-200 bg-white p-3.5 lg:hidden">
      <h2 id="agim-takip-mobil" className="text-base font-extrabold text-gray-900">
        Takip ettiğin şirketler
      </h2>
      {takipListesi}
    </section>
  );

  const kucukAvatarim = (
    <ProfilFotografi
      ad={benimAd}
      yol={benim?.avatarYolu ?? null}
      yedekAdres={ogrenciAvatarAdresi}
      className="h-9 w-9 shrink-0 rounded-full text-sm"
    />
  );

  const akisGovdesi =
    durum === 'yukleniyor' ? (
      <AkisIskeleti />
    ) : durum === 'hata' ? (
      <div role="alert" className="space-y-2 px-4 py-8 text-center">
        <p className="text-sm font-bold text-gray-900">Akış alınamadı.</p>
        <p className="text-sm text-gray-600">
          Bağlantı ya da sunucu kaynaklı olabilir. İçeriğinde bir değişiklik olmadı.
        </p>
      </div>
    ) : gosterilenAkis.length === 0 && turSuzgeci && akis.length > 0 ? (
      <div className="space-y-2 px-4 py-8 text-center">
        <p className="text-sm font-bold text-gray-900">
          Bu türde henüz paylaşım yok.
        </p>
        <button
          type="button"
          onClick={() => setTurSuzgeci(null)}
          className={`min-h-11 cursor-pointer rounded-xl px-3 text-sm font-bold text-blue-700 hover:bg-blue-50 ${ODAK_HALKASI}`}
        >
          Tüm paylaşımlara dön
        </button>
      </div>
    ) : gosterilenAkis.length === 0 ? (
      <>
        {/*
          Sessizlik satırı BOŞ AKIŞTA DA çiziliyor: sessize almış
          kullanıcının akışı bomboş kalabiliyor ve o ekranda "sesi aç"
          yoksa susturduğu şeyi geri getirmesinin hiçbir yolu olmaz.
        */}
        {sessizlikSatiri}
        {bosDurum}
        {mobilOneriler}
        {kesifBlogu}
      </>
    ) : (
      /*
        AYIRICI ARTIK KARTIN KENDİSİNDE

        Burada `divide-y` vardı; kart da ortak kabuğa (YUZEY.kabuk)
        geçince aynı yere ikinci bir çizgi daha düşüyordu. Ayırıcının
        kartta durması doğrusu: liste ekranlarında da öyle ve akış tek
        başına farklı bir kurala göre çizilmemeli.
      */
      <div className="space-y-3 sm:space-y-4">
        {/* Sessizlik satırı akışın en üstünde: kaybolan içeriğin yerinde. */}
        {sessizlikSatiri}
        {gosterilenAkis.map((p, sira) => (
          <React.Fragment key={p.id}>
          <AkisKarti
            paylasim={p}
            begeni={begeniler.get(p.id)}
            kayitliMi={kayitlilar?.has(p.id) ?? false}
            kayitBilinmiyor={kayitlilar === null}
            /* Yedek yalnız KENDİ paylaşımında: başkasının eski kolonu okunmuyor. */
            yedekAvatarAdresi={p.yazarId === kullaniciId ? ogrenciAvatarAdresi : null}
            onProfilAc={profilAc}
            onSessizeAl={p.resmiMi ? () => sessizligiDegistir(true) : undefined}
            onBegeniDegisti={begeniYaz}
            onKayitDegisti={kayitYaz}
            yorumAdedi={yorumSayilari.get(p.id) ?? 0}
            telefonKarti
            yazili
            benimAvatarim={kucukAvatarim}
          />
          {sira === Math.min(1, gosterilenAkis.length - 1) && mobilOneriler}
          {sira === kulupSirasi && kulupSatiri}
          </React.Fragment>
        ))}
        {kesifBlogu}
      </div>
    );

  /*
    19 Aralık 2026: bağlantı şeridi geniş ekranda kalktı (kullanıcı işareti); telefonda duruyor.
    Kulüpler de şeritte: ikisi ve profil (şirket mi) okunana kadar iskelet, yuvalar yer değiştirmiyor.
    Akışta en üstte, Üyeler'de üyelerin altında: orada önce kişiler görünmeli (kullanıcı isteği).
  */
  const baglantiSeridi =
    (baglantilar.length === 0 && haric === null) ||
    profilDurumu === 'yukleniyor' ||
    (!benim?.sirketId && kulupVerisi.durum === 'yukleniyor') ? (
      <BaglantiSeridiIskeleti />
    ) : (
      <BaglantiSeridi
        kisiler={baglantilar}
        bekleyenIstek={bekleyenIstek}
        kulupVerisi={benim?.sirketId ? null : kulupVerisi}
        hareketler={kulupHareketleri}
        secili={seciliKulup}
        onBaglantilar={() => onNavigate('/agim/baglantilar')}
        onNavigate={onNavigate}
      />
    );

  /* ------------------------------------------------------------- düzen */

  return (
    <div className={`bg-gray-50 pb-4 lg:bg-transparent lg:pb-0`}>
      {baslik}
      {aramaAlani}

      {/*
        MASAÜSTÜ: ortalanmış akış + sağda kendi kimliğin ve bağlantı
        girişi. TELEFON: tek sütun, kenardan kenara.

        Sağ sütunda ÖNERİ LİSTESİ YOK — gerekçe boş durumun yanında.
      */}
      {/*
        GENİŞLİK ÜST ÇUBUKLA AYNI (kullanıcı isteği, 17 Eylül 2026): kap
        `SAYFA_GENISLIGI` ve aynı yan boşluklar; akış ortada genişliyor,
        sağ sütunda öneriler, yeni ilanlar ve rehberler.
      */}
      <div className={`mx-auto w-full ${SAYFA_GENISLIGI} gap-6 px-0 lg:flex lg:items-start lg:px-8 lg:pt-6 xl:px-10`}>
        {/*
          YAN SÜTUNLAR YAPIŞKAN (88 = üst çubuk 72 + 16 aralık): akış uzarken
          menü ve kişi önerileri elinin altında kalıyor. 1024'te ikisi de
          daralıyor; eski 260 + 320'de orta sütuna 332 piksel kalıyordu.
          Sol sütunun yeri `useYapiskanUst`tan: ekrandan uzunsa sayfayla akıyor.
        */}
        {genisEkran && (
          <aside aria-label="Topluluk menüsü" ref={setSolSutun} style={{ top: solUst }} className="sticky w-[220px] shrink-0 space-y-3 xl:w-[260px]">
            <ToplulukMenusu bolum={kulupte ? 'kulup' : bolum} onNavigate={onNavigate} />
            {!benim?.sirketId && <Kuluplerim veri={kulupVerisi} hareketler={kulupHareketleri} seciliSlug={seciliKulup?.slug ?? null} onNavigate={onNavigate} />}
          </aside>
        )}

        <main className="min-w-0 flex-1">
          {!genisEkran && <ToplulukMenusu bolum={kulupte ? 'kulup' : bolum} onNavigate={onNavigate} kisa />}
          {/*
            MESLEKİ ALAN KARTI (Faz C, 8 Aralık 2026) — "Topluluğunu burada
            büyüt" karşılama şeridinin yerini aldı. Kullanıcının alanı ve
            alandaki gerçek sayılar (öğrenci, paylaşım, ilişkili alan); veri
            Faz A tablolarından.
          */}
          {/*
            19 Aralık 2026: geniş ekranda alan kartı kalktı (bilgisi sağdaki
            profil kartında). Alan henüz yoksa tamamlama kartı yine görünüyor;
            telefonda Üyeler'de tek satır.

            22 Aralık 2026 (kullanıcı isteği): telefonda akışın başından kalktı,
            iskeleti de. Yalnız alanı olmayana tamamlama kartı (ya da hata cümlesi)
            çıkıyor.
          */}
          {alanKartiVar && (
            <div className={`${alanSatiri ? 'px-4 pt-1' : 'px-4 py-3 max-lg:empty:hidden sm:py-0 sm:mb-4'} sm:px-0 ${alanVerisi.alan ? 'lg:hidden' : ''}`}>
              <MeslekiAlanKarti
                veri={alanVerisi}
                bolumVar={Boolean(benim?.bolumId)}
                onNavigate={onNavigate}
                kullaniciId={kullaniciId}
                bolumId={benim?.bolumId ?? null}
                /* B-2: bölüm ya da alan kaydedilince profil ve alan yeniden okunuyor. */
                onAlanDegisti={() => setTazeleme((n) => n + 1)}
              />
            </div>
          )}
          {bolum === 'akis' && <div className="px-4 sm:mb-4 sm:px-0 lg:hidden">{baglantiSeridi}</div>}
          {seciliKulup && <KulupAkisBasligi kulup={seciliKulup} onNavigate={onNavigate} />}
          {/*
            PAYLAŞIM KUTUSU TEK ÖRNEK: günün sorusu bu kutuyu açıyor; telefon
            ve geniş ekran için iki kopya olsaydı soru gizli olana da yazılırdı.
            Üyeler'de yok: orası yalnız kişiler.
          */}
          {bolum === 'akis' && !kulupBekleniyor && (
            <div className="flex border-b border-gray-200 bg-white px-4 pb-3 pt-3 lg:pb-1 lg:mb-3 lg:rounded-2xl lg:border lg:pt-4 lg:shadow-sm">
              <YaziPaylasimKutusu
                /* Kulüp değişince kutu yeni: yarım yazı yanlış yere gitmesin. */
                key={seciliKulup?.sektorId ?? 'akis'}
                taslak={taslak(seciliKulup?.sektorId ?? 'akis')}
                kulupId={seciliKulup?.sektorId}
                hazirMi={seciliKulup ? profilDurumu !== 'yukleniyor' : profilDurumu === 'hazir'}
                /* Kulüpte alan şartı yok (TopluluklarSayfasi ile aynı koşul); okunamayan profilde kararı sunucu veriyor. */
                paylasabilirMi={seciliKulup ? profilDurumu === 'hata' || Boolean(benim?.yayindaMi && benim?.kullaniciAdi) : paylasabilirMi}
                onOnKosulEksik={() => (onPaylasimOlustur ? onPaylasimOlustur() : onNavigate('/cv'))}
                /* Paylaşım bitince akış sunucudan yeniden okunuyor. */
                onTamamlandi={() => (seciliKulup ? setKulupTazeleme : setTazeleme)((n) => n + 1)}
                yerTutucu={seciliKulup ? 'Kulübe bir şey yaz…' : 'Ne paylaşmak istersin?'}
                sade
                tekSatir={!genisEkran}
                soruIstegi={soruIstegi}
                avatar={
                  /* Profil okunurken "SE" (Sen) harfleri görünüp değişiyordu. */
                  profilDurumu === 'yukleniyor' ? (
                    <span aria-hidden className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-gray-100" />
                  ) : (
                    <ProfilFotografi
                      ad={benimAd}
                      yol={benim?.avatarYolu ?? null}
                      yedekAdres={ogrenciAvatarAdresi}
                      className="h-11 w-11 shrink-0 rounded-full text-sm"
                    />
                  )
                }
              />
            </div>
          )}
          {seciliKulup ? (
            <div className="max-lg:bg-gray-50 max-lg:pt-3">
              <KulupAkisPaneli
                key={seciliKulup.sektorId}
                kulup={seciliKulup}
                kullaniciId={kullaniciId}
                ogrenciAvatarAdresi={ogrenciAvatarAdresi}
                tazele={kulupTazeleme}
                onNavigate={onNavigate}
                benimAvatarim={kucukAvatarim}
              />
            </div>
          ) : kulupBekleniyor ? (
            <div className="max-lg:mt-3">
              <AkisIskeleti />
            </div>
          ) : bolum === 'alanim' ? (
            /*
              ÜYELER (28 Aralık 2026): Alanım ile Keşfet tek sayfa. "Alanının
              paylaşımları" kalktı: ana akışın süzülmüş kopyasıydı, akışta
              olmayan hiçbir paylaşım göstermiyordu.
            */
            /* `key`: iskelet yerinde kayıp içeriğe dönüşmüyor, içerik kendi yerinde açılıyor (alanı olmayanda kart satırdan uzun). */
            <div key={uyelerOkunuyor ? 'iskelet' : 'icerik'} className="min-h-dvh space-y-6 pb-6 max-lg:pt-1">
              <div className="px-4 empty:hidden sm:px-0">
                <AlanimUyeleri veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />
              </div>
              {!uyelerOkunuyor && <div className="px-4 sm:px-0 lg:hidden">{baglantiSeridi}</div>}
              {!uyelerOkunuyor && <IliskiliAlanlarKesfi veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />}
            </div>
          ) : (
            <>
              {/*
                İNCE SEKMELER (28 Aralık 2026, kullanıcı tasarımı): dolu haplar
                yerine altı çizili yazı. Satırın yeri yüklenirken de duruyor,
                sonradan gelince akışı aşağı itiyordu.
              */}
              {durum === 'yukleniyor' && (
                <div aria-hidden className="mb-4 flex h-[45px] items-center gap-6 border-b border-gray-200 px-3.5 max-lg:mb-0 max-lg:bg-white">
                  {['w-10', 'w-20', 'w-24'].map((en) => (
                    <span key={en} className={`h-3.5 ${en} animate-pulse rounded bg-gray-100`} />
                  ))}
                </div>
              )}
              {durum === 'hazir' && akis.length > 0 && (
                <div
                  role="group"
                  aria-label="Paylaşım türü"
                  className="mb-4 flex justify-between overflow-x-auto border-b border-gray-200 px-2 [scrollbar-width:none] max-lg:mb-0 max-lg:bg-white lg:justify-start lg:px-0"
                >
                  {TUR_SEKMELERI.map((t) => {
                    const secili = turSuzgeci === t.deger;
                    return (
                      <button
                        key={t.etiket}
                        type="button"
                        aria-pressed={secili}
                        onClick={() => setTurSuzgeci(t.deger)}
                        className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap max-lg:flex-1 border-b-[3px] px-1 text-[13px] sm:px-2 sm:text-sm xl:px-3.5 xl:text-[15px] focus-visible:-outline-offset-2 ${RENK_GECISI} ${ODAK_HALKASI} ${
                          secili
                            ? 'border-blue-600 font-bold text-blue-700'
                            : 'border-transparent font-semibold text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {t.etiket}
                      </button>
                    );
                  })}
                </div>
              )}
              {/* Telefonda beyaz kartların zemini; geniş ekranda sayfanın kendi grisi. */}
              <div className="max-lg:bg-gray-50 max-lg:pt-3">
                {/* Akış yüklenirken, boşken ve alınamadığında da burada. */}
                {soruKarti}
                {akisGovdesi}
              </div>
            </>
          )}
          {!kulupte && bolum === 'akis' && takipBlogu}
          {!kulupte && bolum === 'akis' && !kuluplerAkista && kulupSatiri && <div className="pt-3">{kulupSatiri}</div>}
        </main>

        {/*
          28 Aralık 2026 (kullanıcı tasarımı): kulüpler, takip ettiğin
          şirketler, yeni ilanlar ve rehberler sağ sütundan kalktı.
          Günün sorusu da akışa taşındı. Alanı olmayan hesapta (resmî hesap,
          şirket) öneri yok; boş sütun yer tutmasın diye hiç çizilmiyor.
        */}
        {genisEkran && (alanVerisi.durum === 'yukleniyor' || (alanVerisi.durum === 'hazir' && alanVerisi.alan)) && (
          <aside aria-label="Kişi önerileri" className="sticky top-[88px] w-[280px] shrink-0 space-y-4 xl:w-[320px]">
            <TaniyorOlabilecegin veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />
          </aside>
        )}
      </div>
    </div>
  );
};
