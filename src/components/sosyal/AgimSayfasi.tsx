import { LG_SORGUSU, useGenisEkran } from './useGenisEkran';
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
  PAYLASIM_TURLERI,
  type PaylasimTuru,
} from '../../lib/queries/sosyal';
import { AkisKarti } from './AkisKarti';
import { AgimYanSutun } from './AgimYanSutun';
import { SektorKulupleri } from './SektorKulupleri';
import { ToplulukMenusu } from './ToplulukMenusu';
import { MesajKutusuDugmesi } from '../mesaj/MesajKutusuDugmesi';
import { SAYFA_GENISLIGI } from '../../lib/duzen';
import { BaglantiSeridi, BaglantiSeridiIskeleti } from './BaglantiSeridi';
import { YaziPaylasimKutusu } from './YaziPaylasimKutusu';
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
 * TAKİP ETTİĞİN ŞİRKETLER (karar: 18 Eylül 2026)
 * ----------------------------------------------
 * Öğrencinin takip ettiği şirket sayfaları (`takip_ettiklerim`, yalnız
 * kendi listesi). Geniş ekranda sağ sütunda kendi kartı (öneriler ve
 * ilanlarla aynı kalıp); telefonda akışın ALTINDA, keşif bloğuyla aynı
 * kalıpta — akışın üstüne koymak her açılışta paylaşımları aşağı
 * iterdi. Veri bir kez okunuyor, iki yerleşimden yalnız biri görünüyor
 * (`lg:hidden` / `hidden lg:block`). Boşsa kısa cümle; sahte satır yok.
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
   * MESLEKİ ALAN GÖRÜNÜMLERİ (Faz C, 8 Aralık 2026): /agim (akış),
   * /agim/alanim, /agim/kesfet. Üçü aynı kabukta; sol menü ve sağ sütun ortak.
   */
  bolum?: 'akis' | 'alanim' | 'kesfet';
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

export const AgimSayfasi: React.FC<Props> = ({
  kullaniciId,
  oturumHazir,
  onNavigate,
  onGirisGerekli,
  onPaylasimOlustur,
  ogrenciAvatarAdresi = null,
  bolum = 'akis',
}) => {
  const [durum, setDurum] = React.useState<Durum>('yukleniyor');
  const [akis, setAkis] = React.useState<AkisPaylasimi[]>([]);
  const [benim, setBenim] = React.useState<SosyalProfil | null>(null);
  /* Akıştan ayrı: profil gelir gelmez alan okunuyor, akış da profili beklemiyor. */
  const [profilDurumu, setProfilDurumu] = React.useState<Durum>('yukleniyor');
  const [bekleyenIstek, setBekleyenIstek] = React.useState(0);
  /*
    BAĞLANTI KÜRELERİ (kullanıcı kararı, 24 Eylül 2026: küre profile götürür)

    Küreler akışı süzmüyor; her küre kişinin profiline giden bağlantı
    (gerekçe BaglantiSeridi'nde). Akış her zaman bütün akış.
  */
  const [baglantilar, setBaglantilar] = React.useState<BaglantiKisisi[]>([]);
  /* Öneriden çıkarılacaklar: kendin, bağlantıların, iki yöndeki bekleyen istekler. */
  const [haric, setHaric] = React.useState<Set<string> | null>(null);
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  /* null: henüz okunmadı ya da okunamadı; kaydet düğmesi o hâlde pasif. */
  const [kayitlilar, setKayitlilar] = React.useState<Set<string> | null>(null);
  const [yorumSayilari, setYorumSayilari] = React.useState<Map<string, number>>(new Map());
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
  const [resmiSessiz, setResmiSessiz] = React.useState(false);
  /*
    Takip ettiğin şirketler — oturum kapılarının ÜSTÜNDE (kancalar dallara
    giremez; bkz. aşağıdaki keşif etkisinin gerekçesi). Oturum yokken
    `etkin` false ve istek atılmıyor.
  */
  const takipEttiklerim = useTakipListesi(takipEttiklerimiGetir, Boolean(oturumHazir && kullaniciId));

  React.useEffect(() => {
    if (!oturumHazir || !kullaniciId) return;
    let iptal = false;
    const yaz = <T,>(uygula: (deger: T) => void) => (deger: T) => {
      if (!iptal) uygula(deger);
    };
    setDurum('yukleniyor');
    setProfilDurumu('yukleniyor');
    setHaric(null);
    setBegeniler(new Map());
    setKayitlilar(null);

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
          setAkis(paylasimlar);
          setDurum('hazir');
        }),
      )
      .catch(yaz(() => setDurum('hata')));

    /* Aynı anda `akisiGetir` de soruyor; istek paylaşılıyor (`ucustaPaylas`). */
    resmiSessizMi(kullaniciId).catch(() => false).then(yaz(setResmiSessiz));

    kendiSosyalProfiliGetir(kullaniciId)
      .then(
        yaz((profil) => {
          setBenim(profil);
          setProfilDurumu('hazir');
        }),
      )
      .catch(yaz(() => setProfilDurumu('hata')));

    baglantilarimiGetir(kullaniciId)
      .catch(() => ({ kabul: [], gelen: [], giden: [] }))
      .then(
        yaz((baglantilar) => {
          setBekleyenIstek(baglantilar.gelen.length);
          setBaglantilar(baglantilar.kabul);
          setHaric(
            new Set([kullaniciId, ...[...baglantilar.kabul, ...baglantilar.gelen, ...baglantilar.giden].map((b) => b.kisiId)]),
          );
        }),
      );

    return () => {
      iptal = true;
    };
  }, [kullaniciId, oturumHazir, tazeleme]);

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
  const alanUyeSeti = React.useMemo(
    () => new Set((alanVerisi.alan ? alanVerisi.uyeler.get(alanVerisi.alan.id) ?? [] : []).map((u) => u.profilId)),
    [alanVerisi],
  );


  /*
    ANA AKIŞ KURALI SUNUCUDA (Faz B-1, 20270227010000)

    Faz C'de akış burada, tarayıcıda daraltılıyordu. Kural artık
    `akis_paylasimlari`nda: kendi paylaşımın, resmî duyurular, takip ettiğin
    şirketler ve aynı mesleki alandaki öğrenciler. Gelen liste olduğu gibi
    çiziliyor; istemcide ikinci bir kural yok.
  */
  const alanHazir = alanVerisi.durum === 'hazir';
  const akistakiler = akis;
  /* Alanım: yalnız alandaki öğrencilerin (ve senin) paylaşımları. */
  const alanPaylasimlari = alanHazir
    ? akis.filter((p) => !p.resmiMi && !p.yazar.sirketId && (p.yazarId === kullaniciId || alanUyeSeti.has(p.yazarId)))
    : [];
  const tabanAkis = bolum === 'alanim' ? alanPaylasimlari : akistakiler;
  /*
    TÜR SÜZGECİ (19 Aralık 2026): Tümü / Deneyimler / Sorular / Projeler /
    Etkinlikler. Süzme istemcide, yüklenmiş akış üzerinde; görünürlük
    kuralı yine sunucuda (bkz. yukarı). Türsüz eski paylaşımlar yalnız
    "Tümü"nde.
  */
  const [turSuzgeci, setTurSuzgeci] = React.useState<PaylasimTuru | null>(null);
  /*
    KIRILIM KANCASI DA KAPILARIN ÜSTÜNDE: altındayken /agim doğrudan
    açılınca (yenileme, bildirim) oturum okunurken bir kanca eksik
    çağrılıyor, sayfa "Rendered more hooks" ile bomboş kalıyordu
    (ölçüldü, 22 Aralık 2026).
  */
  const genisEkran = useGenisEkran(LG_SORGUSU);
  /* Bu oturumda istek gönderilenler; şerit yeniden kurulunca hatırlanıyor. */
  const [istekGonderilenler, setIstekGonderilenler] = React.useState<Set<string>>(new Set());
  const gosterilenAkis = turSuzgeci ? tabanAkis.filter((p) => p.tur === turSuzgeci) : tabanAkis;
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
          {bolum === 'alanim'
            ? 'Alanındaki öğrencilerin paylaşımları burada görünür.'
            : 'Akışın, mesleki alanındaki öğrencilerin paylaşımlarından ve takip ettiğin şirketlerden oluşuyor.'}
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
      <p className="text-xs text-gray-700">StajımVar'ın resmî içerikleri sessizde.</p>
      <button
        type="button"
        onClick={() => void sessizligiDegistir(false)}
        className={`shrink-0 cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-blue-700 max-lg:min-h-11 hover:bg-blue-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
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
    sonunda. Kişiler Alanım'da tekrar çizilmiyor: aynı öğrenciler orada
    zaten listede. Yalnız bir yerleşim çiziliyor: kanca geniş ekranı
    biliyor, gizli kopya kendi isteğini atmıyor.
  */
  /* Akışta telefonda alan kartı yok; yüklenirken geniş ekranın iskeleti duruyor. */
  const alanKartiVar = bolum !== 'akis' || !alanVerisi.alan;
  const mobilOneriler = !genisEkran && bolum === 'akis' ? (
    <OneriSeridi
      veri={alanVerisi}
      benId={kullaniciId}
      onNavigate={onNavigate}
      gonderilenler={istekGonderilenler}
      onGonderildi={(id) => setIstekGonderilenler((o) => new Set(o).add(id))}
    />
  ) : null;
  const kulupSirasi = 4;
  const kuluplerAkista = gosterilenAkis.length > kulupSirasi;
  const mobilKulupler = !genisEkran && durum === 'hazir' ? (
    <div className="space-y-3 px-2.5 empty:hidden">
      <SektorKulupleri onNavigate={onNavigate} katilabilirMi={!benim?.resmiMi && !benim?.sirketId} />
    </div>
  ) : null;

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

  const akisGovdesi =
    durum === 'yukleniyor' ? (
      <div aria-busy="true" className="space-y-6 py-3 max-lg:space-y-3 max-lg:py-0">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-2 max-lg:mx-2.5 max-lg:rounded-2xl max-lg:border max-lg:border-gray-200 max-lg:bg-white max-lg:p-3.5">
            <div className="flex items-center gap-3 px-4 max-lg:px-0">
              <span className="h-9 w-9 animate-pulse rounded-full bg-gray-100" />
              <span className="h-3.5 w-32 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="aspect-[4/5] w-full animate-pulse bg-gray-100 max-lg:rounded-xl" />
          </div>
        ))}
      </div>
    ) : durum === 'hata' ? (
      <div role="alert" className="space-y-2 px-4 py-8 text-center">
        <p className="text-sm font-bold text-gray-900">Akış alınamadı.</p>
        <p className="text-sm text-gray-600">
          Bağlantı ya da sunucu kaynaklı olabilir. İçeriğinde bir değişiklik olmadı.
        </p>
      </div>
    ) : gosterilenAkis.length === 0 && turSuzgeci && tabanAkis.length > 0 ? (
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
          />
          {sira === Math.min(1, gosterilenAkis.length - 1) && mobilOneriler}
          {sira === kulupSirasi && mobilKulupler}
          </React.Fragment>
        ))}
        {kesifBlogu}
      </div>
    );

  /* ------------------------------------------------------------- düzen */

  return (
    <div className={`${bolum === 'kesfet' ? 'bg-white' : 'bg-gray-50'} pb-4 lg:bg-transparent lg:pb-0`}>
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
      <div className={`mx-auto w-full ${SAYFA_GENISLIGI} gap-6 px-0 lg:flex lg:items-start lg:px-8 lg:pt-6 xl:gap-8 xl:px-10`}>
        {/*
          SOL SÜTUN — YALNIZ GENİŞ EKRAN: SEKTÖR KULÜPLERİ

          19 Aralık 2026 (kullanıcı isteği, işaretli ekran görüntüsü): Akış /
          Alanım / Keşfet / Bağlantılar / Profilim bağlantıları ve "Fotoğraf
          paylaş" düğmesi kalktı. Yerleri: paylaşım akışın başındaki kutuda,
          Bağlantılar ve alanın sağdaki profil kartında, Keşfet sağdaki
          "Tanıyor olabileceğin kişiler" kartında, Profilim üst çubukta.
          Telefonda alt menü ve alan kartı aynen duruyor.
        */}
        {/*
          20 Aralık 2026 (kullanıcı tasarımı): solda Topluluk menüsü ve kurallar;
          Sektör Kulüpleri sağ sütunun başına taşındı.
        */}
        <aside aria-label="Topluluk menüsü" className="hidden w-[260px] shrink-0 space-y-4 lg:block xl:w-[280px]">
          <ToplulukMenusu bolum={bolum} onNavigate={onNavigate} />
        </aside>

        <main className="min-w-0 flex-1">
          {/*
            MESLEKİ ALAN KARTI (Faz C, 8 Aralık 2026) — "Topluluğunu burada
            büyüt" karşılama şeridinin yerini aldı. Kullanıcının alanı ve
            alandaki gerçek sayılar (öğrenci, paylaşım, ilişkili alan); veri
            Faz A tablolarından.
          */}
          {/*
            19 Aralık 2026: geniş ekranda alan kartı kalktı (bilgisi sağdaki
            profil kartında). Alan henüz yoksa tamamlama kartı yine görünüyor;
            telefonda kart Alanım ve Keşfet'te duruyor.

            22 Aralık 2026 (kullanıcı isteği): telefonda akışın başından kalktı,
            iskeleti de. Yalnız alanı olmayana tamamlama kartı (ya da hata cümlesi)
            çıkıyor. Alanım ve Keşfet'in bağlantıları Bağlantılar sayfasının başında.
          */}
          {alanKartiVar && (
            <div className={`px-4 py-3 max-lg:empty:hidden sm:px-0 sm:py-0 sm:mb-4 ${alanVerisi.alan ? 'lg:hidden' : bolum === 'akis' && alanVerisi.durum === 'yukleniyor' ? 'max-lg:hidden' : ''}`}>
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
          {/* 19 Aralık 2026: bağlantı şeridi geniş ekranda kalktı (kullanıcı işareti); telefonda duruyor. */}
          <div className="px-4 sm:mb-4 sm:px-0 lg:hidden">
            {baglantilar.length === 0 && haric === null ? (
              <BaglantiSeridiIskeleti />
            ) : (
              <BaglantiSeridi
                kisiler={baglantilar}
                bekleyenIstek={bekleyenIstek}
                onBaglantilar={() => onNavigate('/agim/baglantilar')}
                onNavigate={onNavigate}
              />
            )}
          </div>
          {/*
            "BİR ŞEY PAYLAŞ…" OLUŞTURUCUSU — akışın başında, telefonda
            (mobil sadeleştirme, 25 Eylül 2026). Üst çubuktaki simgenin
            yerini aldı; aynı `FotografPaylasGirisi`. Boş akıştaki "İlk
            paylaşımını oluştur" düğmesi de kalktı: aynı işi yapıyordu.
            Paylaşım akışı fotoğrafla başlıyor; ikon bunu söylüyor. Geniş
            ekranda sol sütundaki düğme duruyor; ikinci bir FAB yok.
          */}
          <div className="flex border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
            {/* 19 Aralık 2026: yazı paylaşımı (X gibi); fotoğraf düğmesi kutunun içinde. */}
            <YaziPaylasimKutusu
              hazirMi={profilDurumu === 'hazir'}
              paylasabilirMi={paylasabilirMi}
              onOnKosulEksik={() => (onPaylasimOlustur ? onPaylasimOlustur() : onNavigate('/cv'))}
              /* Paylaşım bitince akış sunucudan yeniden okunuyor. */
              onTamamlandi={() => setTazeleme((n) => n + 1)}
              siki
              avatar={
                <ProfilFotografi
                  ad={benimAd}
                  yol={benim?.avatarYolu ?? null}
                  yedekAdres={ogrenciAvatarAdresi}
                  className="h-11 w-11 shrink-0 rounded-full text-sm"
                />
              }
            />
          </div>
          {/*
            PAYLAŞIM ALANI GENİŞ EKRANDA (Faz C): sol sütundaki düğmenin
            akıştaki karşılığı. Aynı `FotografPaylasGirisi`; ikinci bir paylaşım
            yolu değil. Kimin göreceği paylaşırken seçiliyor (kitle).
          */}
          {bolum === 'akis' && (
            <div className="mb-4 hidden rounded-2xl border border-gray-200 bg-white p-4 lg:block">
              <div className="flex items-start gap-3">
                <ProfilFotografi
                  ad={benimAd}
                  yol={benim?.avatarYolu ?? null}
                  yedekAdres={ogrenciAvatarAdresi}
                  className="h-11 w-11 shrink-0 rounded-full text-sm"
                />
                <YaziPaylasimKutusu
                  hazirMi={profilDurumu === 'hazir'}
                  paylasabilirMi={paylasabilirMi}
                  onOnKosulEksik={() => (onPaylasimOlustur ? onPaylasimOlustur() : onNavigate('/cv'))}
                  onTamamlandi={() => setTazeleme((n) => n + 1)}
                  yerTutucu="Toplulukta bir paylaşım yap…"
                />
              </div>
            </div>
          )}
          {bolum === 'kesfet' ? (
            <div className="pb-6">
              {kullaniciId && <IliskiliAlanlarKesfi veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />}
            </div>
          ) : (
            <>
              {bolum === 'alanim' && kullaniciId && (
                <div className="mb-4 px-4 max-lg:mb-0 max-lg:pt-3 sm:px-0">
                  <AlanimUyeleri veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />
                  {alanVerisi.alan && (
                    <h2 className="mt-5 text-base font-extrabold text-slate-900">Alanının paylaşımları</h2>
                  )}
                </div>
              )}
              {/* Süzgecin yeri yüklenirken de duruyor: sonradan gelince akış 68 piksel iniyordu (390'da ölçüldü). */}
              {durum === 'yukleniyor' && (
                <div aria-hidden className="flex gap-2 overflow-hidden bg-white px-4 py-3 lg:hidden">
                  {['w-20', 'w-28', 'w-32'].map((g) => (
                    <span key={g} className={`h-11 shrink-0 animate-pulse rounded-full bg-gray-100 ${g}`} />
                  ))}
                </div>
              )}
              {durum === 'hazir' && tabanAkis.length > 0 && (
                <div
                  role="group"
                  aria-label="Paylaşım türü"
                  className="mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] max-lg:mb-0 max-lg:bg-white max-lg:py-3 lg:px-0"
                >
                  {[{ deger: null, cogul: 'Tümü' }, ...PAYLASIM_TURLERI].map((t) => {
                    const secili = turSuzgeci === t.deger;
                    return (
                      <button
                        key={t.cogul}
                        type="button"
                        aria-pressed={secili}
                        onClick={() => setTurSuzgeci(t.deger as PaylasimTuru | null)}
                        className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold max-lg:min-h-11 ${RENK_GECISI} ${ODAK_HALKASI} ${
                          secili
                            ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-700'
                        }`}
                      >
                        {t.deger === 'soru' ? 'Soru & Cevap' : t.cogul}
                      </button>
                    );
                  })}
                </div>
              )}
              {/* Telefonda beyaz kartların zemini; geniş ekranda sayfanın kendi grisi. */}
              <div className="max-lg:bg-gray-50 max-lg:pt-3">{akisGovdesi}</div>
            </>
          )}
          {takipBlogu}
          {bolum !== 'kesfet' && !kuluplerAkista && mobilKulupler && <div className="pt-3">{mobilKulupler}</div>}
        </main>

        <aside className="hidden w-[320px] shrink-0 lg:block xl:w-[360px]">
          <div className="space-y-4">
            {/* 20 Aralık 2026: profil kartı kalktı (tasarım); kulüpler sağ sütunun başında. */}
            <SektorKulupleri onNavigate={onNavigate} katilabilirMi={!benim?.resmiMi && !benim?.sirketId} />

            {/* 19 Aralık 2026 (kullanıcı isteği): kişi önerileri şirketlerin ÜSTÜNDE. */}
            {kullaniciId && <TaniyorOlabilecegin veri={alanVerisi} benId={kullaniciId} onNavigate={onNavigate} />}

            <section aria-labelledby="agim-takip" className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 id="agim-takip" className="mb-3 text-sm font-extrabold text-gray-900">
                Takip ettiğin şirketler
              </h2>
              {takipListesi}
            </section>

            {/*
              ÖNERİLER MESLEKİ ALANDAN (Faz C): aynı alandan ve ilişkili
              alanlardan, yalnız bağlantı isteği atılabilen kişiler. Eski
              sütunun "aynı alandaki kişiler" kartı (24 ilan alanına bakıyordu)
              kapalı: `sektorId={null}`; ilan ve rehber kartları aynen duruyor.
            */}
            {kullaniciId && <AgimYanSutun kullaniciId={kullaniciId} sektorId={null} onNavigate={onNavigate} />}
          </div>
        </aside>
      </div>
    </div>
  );
};
