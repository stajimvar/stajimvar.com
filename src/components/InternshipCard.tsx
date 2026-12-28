import React from 'react';
import { Eye,
  BadgeCheck,
  Check,
  MapPin,
  Calendar,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Bookmark,
  Building2,
  ExternalLink,
  ShieldCheck,
  Star,
  ArrowUpRight,
  Briefcase,
  Layers,
  FileText, AlertTriangle} from 'lucide-react';
import { InternshipListing, MatchBreakdown } from '../types';
import { ListingLogo } from './ListingLogo';
import { listingSlug } from '../lib/slug';
import { useBakildi } from '../lib/bakilan-ilanlar-kancasi';
import { SIRKET_KENAR_GUCLU, SIRKET_ROZET, SIRKET_VURGU_KOYU } from '../sirket/renk';
import { calismaEtiketi, ilanKonumEtiketi } from '../lib/sehir';
import { aciklanmisCalisma } from '../lib/karar-seridi.mjs';
import { ulkeAdi } from '../lib/ulke-adi';
import { ulkeRozetiGerekli } from '../lib/ulke-rozeti.mjs';
import { COGRAFYA, ilanCografyasi } from '../lib/ilan-cografyasi.mjs';
import { basvuruYolu } from '../lib/basvuru-yolu.mjs';
import { ILAN_TIPI_ETIKETI } from '../lib/ilan-hedefi.mjs';
import { KART_EYLEMI } from '../lib/kart-cta';
import { ILAN_KAYNAGI } from '../lib/urun-metni';
import { sonBasvuruDurumu } from '../lib/ilan-kart-etiketleri.mjs';
import { kisaTarihMetni, tarihMetni } from '../lib/tarih.mjs';
import { eklenmeMetni } from '../lib/zaman';
import { yeniIlanMi } from '../lib/ilanlar-yan-sutun.mjs';
import { YUZEY } from '../ui/tokens';
/*
  Staj türü kararı ayrı dosyada: kart ve detay AYNI kuralı kullanıyor
  ve kural React ağacı kurmadan sınanabiliyor.
*/

/**
 * SİGORTAYI SAĞLAYAN TARAFIN OKUNABİLİR ADI.
 *
 * "yok" da GÖSTERİLİYOR: kaynağın açık beyanı ve öğrenci için gerçek
 * bir bilgi. Gösterilmeyen tek hâl `undefined` — kaynağın hiç
 * konuşmadığı hâl.
 */

/*
  ALT CTA GEOMETRİSİ — TEK AİLE

  Kartın altındaki iki kutu (ikincil, birincil ve başarı durumu) aynı
  ölçüleri paylaşıyor: aynı yükseklik, aynı köşe, aynı yazı boyu, aynı
  iç boşluk. Böylece ilan durumu değişince — dış ilan, StajımVar ilanı,
  başvurulmuş — alt alan aynı kalıyor ve kartlar arasında zıplama olmuyor.

  Tanımlar `lib/kart-cta` dosyasına taşındı: aynı düğme çifti fırsat
  kartında da var ve iki dosyada elle yazılınca renkleri ters, puntoları
  farklı hâle gelmişti.
*/

interface InternshipCardProps {
  listing: InternshipListing;
  match: MatchBreakdown;
  hasApplied: boolean;
  onViewDetails: () => void;
  onQuickApply: () => void;
  /*
    KAYDET, BAŞVURDUM'DAN AYRI

    İkisi farklı niyet: kaydetmek "ilgileniyorum, henüz başvurmadım",
    başvurdum işaretlemek "resmî sayfada tamamladım". Tek düğmede toplamak,
    kullanıcıyı yapmadığı bir şeyi işaretlemeye zorluyordu.

    Kaydet düğme sırasına DEĞİL kartın köşesine kondu: alt sıra zaten iki
    düğme taşıyor ve üçüncüsü başlığı satırlara sarıyordu (daha önce
    ölçüldü).
  */
  kayitli?: boolean;
  onToggleKayit?: () => void;
  /*
    Misafir kullanıcıda da yer imi GÖRÜNÜYOR ama işaretlenmiş olmuyor:
    düğme gizlendiğinde giriş yapmamış ziyaretçi bu özelliğin varlığından
    haberdar olmuyordu. Tıklayınca giriş penceresi açılıyor.
  */
  girisGerekli?: boolean;
  /*
    Misafirken dış başvuru bağlantısı giriş penceresini açıyor. İlanın
    kendisi açık; kapanan yalnızca son adım — bkz. ui/DisBaglanti.
  */
  onGirisGerekli?: (niyet: {
    tur: 'dis' | 'ic';
    ilanId: string;
    yol: string;
    disAdres?: string;
    baslik?: string;
  }) => void;
  /*
    KENDİ ŞİRKETİNİN İLANI

    Şirket üyesi öğrenci görünümüne geçip kendi ilanını kontrol
    edebiliyor; oradan yanlışlıkla başvurabilmesi ise kendi paneline
    sahte bir aday düşürüyor ve başvuru sayacını şişiriyordu.

    Bu bir GÖRÜNÜM kuralı: veritabanı hâlâ izin veriyor, çünkü kuralı
    RLS'e taşımak ürün kararı ve ayrı ele alınıyor.
  */
  kendiIlanim?: boolean;
  /*
    TELEFONDA KART DEĞİL, YÜZEY

    Liste ekranında kartlar gri zemin üzerinde yüzen kutulardı: iki
    yanında 16 pikselik şeritler, köşelerinde yuvarlatma, aralarında
    12 piksel boşluk. Bu bayrak açıkken telefonda kabuk yerini tek bir
    alt çizgiye bırakıyor ve kart ekranın iki kenarına yaslanıyor;
    `sm:` ve üstünde kart olduğu gibi geri geliyor.

    PROP'A BAĞLI, ÇÜNKÜ KART PAYLAŞILIYOR: aynı bileşen dev
    düzeneğinde ve ileride başka bağlamlarda da çiziliyor. Yüzey
    davranışı yalnız liste ekranının kararı.
  */
  yuzey?: boolean;
  /**
   * "Tüm ilanlar" görünümünde Türkiye ilanlarına da "Türkiye" etiketi.
   * Yurtdışı ilanlarında ülke rozeti her görünümde; konumu belirsiz ilana
   * etiket konmuyor.
   */
  cografyaEtiketi?: boolean;
  /**
   * Geniş ekranda (`xl:`) kompakt kart (16 Aralık 2026; 17 Aralık 2026
   * masaüstü İlanlar tasarımıyla yeniden dizildi): solda logo; ortada
   * pozisyon, "Şirket • Tür" ve tek satırda konum, çalışma biçimi, son
   * başvuru; sağ altta "İlanı İncele". Telefon ve tablette kart
   * değişmiyor. Yalnız ana sayfanın liste görünümünde veriliyor.
   */
  satir?: boolean;
  /**
   * /staj-ilanlari masaüstü yatay kartı (22 Aralık 2026 tasarımı), yalnız
   * `lg:` ve üstünde: yuvarlak logo, başlığın yanında "Yeni" rozeti (son 7
   * gün), konum / çalışma biçimi / tür çipleri ve alt satırda son başvuru
   * ile eklenme zamanı. Telefon ve tablette kart değişmiyor — yeni sınıfların
   * hepsi `lg:` önekli, yeni öğeler `hidden lg:…`.
   */
  yatay?: boolean;
  /**
   * /staj-ilanlari telefon ve tablet kartı (22 Aralık 2026 tasarımı), yalnız
   * `lg` altında: küçük logo, ince ayraç, tek satır bilgi, tek satır tarih ve
   * eylem. Eski düzende tarih ile düğme 390 pikselde yan yana sığmayıp iki
   * satıra bölünüyordu. Yeni sınıflar `max-lg:`, yeni öğeler `lg:hidden`.
   */
  sade?: boolean;
  /** Şirket yönetici onaylı (`companies.verified`). Tik yalnız `sade` telefon kartında. */
  onayli?: boolean;
  /** Öğrenci StajımVar'dan başvurdu (lib/ilan-kart-etiketleri · basvurulduMu). Yalnız `sade` telefon kartında. */
  basvuruldu?: boolean;
}

export const InternshipCard: React.FC<InternshipCardProps> = ({
  listing,
  match,
  hasApplied,
  onViewDetails,
  onQuickApply,
  kayitli = false,
  onToggleKayit,
  girisGerekli = false,
  onGirisGerekli,
  kendiIlanim = false,
  yuzey = false,
  cografyaEtiketi = false,
  satir = false,
  yatay = false,
  sade = false,
  onayli = false,
  basvuruldu = false,
}) => {
  /* Kompakt satırın sınıfları yalnız `satir` verilince; hepsi `xl:` önekli. */
  const S = (sinif: string) => (satir ? ` ${sinif}` : '');
  const Y = (sinif: string) => (yatay ? ` ${sinif}` : '');
  const M = (sinif: string) => (sade ? ` ${sinif}` : '');
  /* /staj-ilanlari: "Baktın" yalnız başvurulmamış ilanda; iki durum yan yana yazılmıyor. */
  const bakildi = useBakildi(listing.id) && sade && !basvuruldu;
  const durum = basvuruldu
    ? { metin: 'Başvurdun', Ikon: Check, sinif: 'bg-emerald-100 text-emerald-800' }
    : bakildi
      ? { metin: 'Baktın', Ikon: Eye, sinif: 'bg-slate-200 text-slate-700' }
      : null;
  const durumHapi = durum && (
    <>
      <durum.Ikon aria-hidden className="h-3.5 w-3.5 shrink-0" />
      {durum.metin}
    </>
  );
  /* Yalnız veride varsa: tarih yoksa rozet de eklenme satırı da yok. */
  const yeni = yatay && yeniIlanMi(listing.postedAt);
  const eklenme = yatay ? eklenmeMetni(listing.postedAt, Boolean(listing.postedAtDogrulandi)) : null;
  /*
    UYUM PUANI LOGONUN ETRAFINDA HALKA OLARAK

    Önce kartın alt satırında "%38 uyum" yazan ayrı bir rozet vardı. Bilgi
    doğruydu ama kendi satırını ve kendi çerçevesini istiyordu; kartın alt
    yarısı zaten üç düğmeyle doluydu.

    Halka, sitede üçüncü kez aynı işi yapıyor ve hep aynı anlamda: ölçülmüş
    bir durumu göstermek. Profilde doluluk, şirket şeridinde "son 24 saatte
    yeni ilan", burada uyum puanı. Dekor değil — yüzde neyse halkanın o
    kadarı doluyor.

    Renk: turuncu bilerek yok, uyarı gibi okunuyor ve düşük puanlı ilanı
    "sorunlu" göstermek istemiyoruz. Düşük puan sessiz gri, iyisi yeşil.
  */
  const halkaRengi =
    match.overallScore >= 75 ? '#10b981' : match.overallScore >= 50 ? '#2563eb' : '#9ca3af';

  /* Başvurunun gerçekte nasıl işlediği — düğmelerin yazısı buradan geliyor. */
  const yol = basvuruYolu(listing);
  /*
    Şirketin StajımVar'da kendi açtığı ilan. `origin` alanının üretilmiş
    tipinde 'employer_posted' henüz yok (tipler yeniden üretilmedi), o
    yüzden karşılaştırma dizeyle yapılıyor.
  */
  const sirketinKendiIlani =
    String(listing.origin) === 'employer_posted' || String(listing.origin) === 'internal';
  /*
    "Kariyer sayfasından" ETİKETİ ARTIK ELLE EKLENEN İLANI DA KAPSIYOR

    Koşul yalnızca `origin === 'scraped'` idi. Ama üçüncü bir tür var:
    otomasyonun derleyemediği bir ilanı kaynağından okuyup elle giriyoruz
    ve `origin` 'manual' oluyor. O ilan da başvuruyu şirketin kendi
    sayfasına yolluyor — düğmesinde "Resmî sitede başvur" yazıyor — ama
    kartında hiçbir kaynak etiketi çıkmıyordu. Yeni eklenen ilanlar
    listede etiketsiz duruyor, komşusu etiketli: öğrenci ikisinin farklı
    işlediğini sanıyor.

    Koşul artık başvurunun gerçekte nereye gittiğine bakıyor
    (`basvuruYolu`), yani düğmenin yazısıyla etiket asla ayrışamıyor.
    Adresi olmayan elle girilmiş ilan hâlâ etiketsiz: onu kariyer
    sayfasına yollayamıyoruz, "kariyer sayfasından" demek de yanıltır.
  */
  const kariyerSayfasindanIlan =
    !sirketinKendiIlani && (listing.origin === 'scraped' || yol.anaEylem === 'resmi-site');

  /* Ham ISO yerine "6 Eylül 2026"; değer yoksa satır hiç basılmıyor. */
  const sonBasvuru = tarihMetni(listing.applicationDeadline);


  /*
    İLAN KARTI — HİYERARŞİ (mobil sadeleştirme, 25 Eylül 2026)

      SOL     logo 80 × 80, her genişlikte (26 Eylül 2026; önce telefonda 56)
      ORTA    pozisyon (ana başlık) · şirket · konum/çalışma biçimi ve
              yanında ilan türü · varsa son başvuru
      SAĞ ÜST kaydet (kartın köşesine sabit)
      ALT BLOK solda konum/tür ve hemen altında kaynak; sağ altta
              "İlanı incele" bu iki satırın hizasında

    Önce şirket adı başlıktı, pozisyon ikinci satırdı; öğrencinin sorusu
    "nereye başvurabilirim" — pozisyon önde.

    DETAY ÖNCE (kullanıcı kararı, 25 Eylül 2026): kartın tek eylemi
    StajımVar'daki ilan sayfası. Öğrenci şartları — ücret, sigorta, staj
    türü, doğrulama — orada görüp dış siteye oradan gidiyor; o düğmenin
    yazısı gerçek hedefi söylüyor (`ilanHedefi`, ListingPage). Kaydet ile
    eylem örtünün üstünde (`relative z-10`), birbirinden bağımsız.

    TÜR KONUM SATIRINDA (kullanıcı kararı, 26 Eylül 2026): "Staj" /
    "Uzun dönem staj" etiketi kendi satırını kaplıyordu; artık konum ve
    çalışma biçiminin yanında ("İstanbul · Ofisten [Staj]"). Satır
    `flex-wrap`: dar ekranda etiket alt satıra geçiyor, yazı küçülmüyor
    ya da kesilmiyor.

    BOŞLUK KALKTI (kullanıcı kararı, 26 Eylül 2026): kaynak ve eylem
    kartın altında ayrı bir sıraydı; 44 px'lik düğme yüzünden konumla
    kaynak arasında ve kaynağın altında boş bant kalıyordu. Artık kaynak
    konumun hemen altında, düğme bu iki satırın sağında ve alta hizalı
    (`items-end`); iki satır ≈ düğme yüksekliği, bant yok. Telefonda da
    aynı. Kaydet köşeye sabitlendi (`absolute`); başlık ve şirket onun
    altına girmesin diye `pr-10`. Sol blok 112 px'in (`basis-28`)
    altına düşerse düğme alt satıra sarıyor; yazı kesilmiyor. Logo 80
    olunca 360 px'te sol blok 124 px kalıyor (ölçüldü): 128 eşiğinde
    düğme her kartta alta düşüp bandı geri getiriyordu; 112'de düğme
    yanda, yalnız konum iki satıra sarabiliyor.

    Tarih ve tür yalnız veride varsa: ölçüldü (25 Eylül 2026) yayındaki
    186 ilanın 9'unda son başvuru, 177'sinde tür var. Tahmin basılmıyor.
  */
  const ilanAdresi = `/ilan/${listingSlug(listing)}`;
  const ilanaGit = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onViewDetails();
  };
  const tipEtiketi = listing.ilanTipi ? ILAN_TIPI_ETIKETI[listing.ilanTipi] : null;
  /* Konum önce normalize il/ilçeden; ülke adı şehir gibi basılmıyor (lib/sehir). */
  /* Çalışma biçimi yalnız açıkça beyan edildiyse (lib/karar-seridi, 30 Kasım 2026). */
  const yurtdisi = ilanCografyasi(listing) === COGRAFYA.YURTDISI;
  const ulkeKodu = yurtdisi ? ulkeRozetiGerekli(listing.countryCode) : null;
  const konumMetni = [ilanKonumEtiketi(listing), ulkeKodu ? ulkeAdi(ulkeKodu) : null]
    .filter(Boolean)
    .filter((x, i, a) => a.indexOf(x) === i)
    .join(', ');
  const calismaMetni = calismaEtiketi(aciklanmisCalisma(listing));
  const turkiyeEtiketi = cografyaEtiketi && ilanCografyasi(listing) === COGRAFYA.TURKIYE;
  /* Şehri yazmayan Türkiye ilanında satır konumsuz kalmasın; ülke veriden biliniyor. */
  const sadeKonum = konumMetni || (turkiyeEtiketi ? 'Türkiye' : '');
  const sadeBilgiler = [
    { metin: sadeKonum, Ikon: MapPin, sinif: 'min-w-0' },
    { metin: calismaMetni, Ikon: Briefcase, sinif: 'shrink-0' },
    { metin: tipEtiketi, Ikon: Layers, sinif: 'min-w-0' },
  ].filter((b) => b.metin);
  /*
    TELEFON HAPLARI, masaüstü kartıyla aynı kural (IlanYanAyrinti ·
    KompaktIlanKarti): düz "Staj" yazılmıyor, listenin çoğu o ve ayırt
    etmiyor; son başvuru yaklaşınca kalan gün, uzaksa tarih (yıl yalnız bu
    yıl değilse, lib/ilan-kart-etiketleri).
  */
  const telefonHaplari = sadeBilgiler.filter((b) => b.Ikon !== Layers || listing.ilanTipi !== 'staj');
  const telefonSonu = sade ? sonBasvuruDurumu(listing.applicationDeadline) : null;
  const kayitMetni = girisGerekli
    ? 'Kaydetmek için giriş yap'
    : kayitli
      ? 'Kayıtlardan çıkar'
      : 'Daha sonra bakmak için kaydet';

  return (
    <div
      id={`internship-card-${listing.id}`}
      className={`group relative flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300 focus-within:ring-2 focus-within:ring-blue-600 ${
        yuzey ? '' : 'sm:hover:border-blue-400'
      }${S('xl:px-4 xl:py-2.5')}${M('max-lg:p-2.5 max-lg:shadow-xs')}${bakildi ? ' !bg-slate-50' : ''}${
        /* Son masaüstü tasarımı (17 Aralık 2026): öne çıkarılan ilan vurgulu. Yalnız `featured` ilanda. */
        satir && listing.featured ? ' xl:border-blue-300 xl:bg-blue-50/40 xl:ring-1 xl:ring-blue-100' : ''
      }`}
    >
      <div className={`flex min-w-0 items-start gap-3${S('xl:items-center xl:gap-4')}${M('max-lg:gap-2.5')}`}>
        {/* ---- SOL: logo ---- */}
        <div className="shrink-0" title={listing.companyName}>
          <ListingLogo
            name={listing.companyName}
            logoUrl={listing.companyLogo || undefined}
            className={`!h-20 !w-20 !rounded-xl !p-2 !text-2xl${S('xl:!h-14 xl:!w-14 xl:!text-lg')}${Y('lg:!rounded-full lg:!p-3 lg:shadow-xs')}${M('max-lg:!h-15 max-lg:!w-15 max-lg:!p-1 max-lg:!text-lg max-[23.6875rem]:!h-13 max-[23.6875rem]:!w-13')}${bakildi ? ' opacity-60' : ''}`}
          />
        </div>

        {sade && <span aria-hidden className="w-px shrink-0 self-stretch bg-gray-200 max-sm:hidden lg:hidden" />}

        {/* ---- ORTA: bilgiler ---- */}
        <div
          className={`min-w-0 flex-1${S(
            'xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end xl:gap-x-5 xl:gap-y-1 xl:pr-10',
          )}`}
        >
          <h3 className={`break-words text-base font-semibold leading-[22px] text-slate-900 pr-10${S('xl:col-start-1 xl:row-start-1 xl:pr-0')}${bakildi ? ' !text-slate-600' : ''}${M('max-lg:line-clamp-2 max-lg:pr-9 max-lg:text-[15px] max-lg:leading-5')}`}>
            {satir && listing.featured && (
              <span className="mr-2 hidden items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 align-middle text-[11px] font-bold text-white xl:inline-flex">
                <Star aria-hidden className="h-3 w-3 fill-white" />
                Öne Çıkan
              </span>
            )}
            <a
              href={ilanAdresi}
              onClick={ilanaGit}
              className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-blue-700"
            >
              {listing.title}
            </a>
            {yeni && (
              <span className="ml-2 hidden rounded-full bg-blue-600 px-2 py-0.5 align-middle text-[11px] font-bold leading-4 text-white lg:inline-block">
                Yeni
              </span>
            )}
          </h3>
          <p className={`mt-0.5 break-words pr-10 text-sm leading-5 text-gray-700${S('xl:col-start-1 xl:row-start-2 xl:mt-0 xl:pr-0')}${M('max-lg:truncate max-lg:pr-9 max-lg:text-[13px] max-sm:whitespace-normal')}`}>
            {listing.companyName}
            {sade && onayli && (
              <span className="sm:hidden">
                {' '}
                <BadgeCheck aria-hidden className="inline h-4 w-4 fill-blue-600 align-[-3px] text-white" />
                <span className="sr-only"> (onaylı şirket)</span>
              </span>
            )}
            {listing.department && <span className="text-gray-500"> · {listing.department}</span>}
            {/* 17 Aralık 2026 masaüstü tasarımı: kompakt satırda tür şirketin yanında ("Şirket • Staj"). */}
            {satir && tipEtiketi && <span className="hidden text-gray-500 xl:inline"> • {tipEtiketi}</span>}
          </p>

          {/*
            TELEFON (25 Aralık 2026 tasarımı): gri bilgi hapları, uzunu alta
            geçiyor. Düğme yok; kartın tamamı başlıktaki bağlantı.
          */}
          {sade && (telefonHaplari.length > 0 || telefonSonu || durum) && (
            <ul aria-label="Kısa bilgiler" data-telefon-haplari className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5 text-xs leading-4 text-slate-700 sm:hidden">
              {telefonHaplari.map(({ metin, Ikon }, i) => (
                <li key={i} className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-lg bg-gray-100 px-2 py-1">
                  <Ikon aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span className="min-w-0 break-words">{metin}</span>
                </li>
              ))}
              {telefonSonu &&
                (telefonSonu.kalanMetni ? (
                  <li className={`inline-flex items-center rounded-lg px-2 py-1 font-semibold ${telefonSonu.yakin ? 'bg-rose-50 text-rose-700' : 'bg-blue-100 text-blue-800'}`}>
                    {!telefonSonu.bugun && <span className="sr-only">Son başvuru {telefonSonu.metin} </span>}
                    {telefonSonu.kalanMetni}
                  </li>
                ) : (
                  <li className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1">
                    <Calendar aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    Son gün: {telefonSonu.metin}
                  </li>
                ))}
              {durum && (
                <li className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold ${durum.sinif}`}>{durumHapi}</li>
              )}
            </ul>
          )}

          {sade && (
            <div className="hidden sm:block lg:hidden">
              {sadeBilgiler.length > 0 && (
                <p data-sade-satir="bilgi" className="mt-1 flex min-w-0 items-center gap-2 text-xs leading-5 text-gray-600">
                  {sadeBilgiler.map(({ metin, Ikon, sinif }, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span aria-hidden className="h-3 w-px shrink-0 bg-gray-300" />}
                      <span className={`inline-flex items-center gap-1 ${sinif}`} title={metin ?? undefined}>
                        <Ikon aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                        <span className="truncate">{metin}</span>
                      </span>
                    </React.Fragment>
                  ))}
                </p>
              )}
              {/*
                Uzun ay adı düğmeyle yan yana ancak geniş telefonda sığıyor;
                altında kısa ay ("21 Ara 2027"), 380 pikselin altında simge de
                yok. Tarihi olmayan kartta düğme aynı yerde, sağda.
              */}
              <div data-sade-satir="tarih" className="mt-1 flex h-8 items-center justify-between gap-1.5">
                <p className="flex min-w-0 items-center gap-1 whitespace-nowrap text-xs leading-4 text-gray-600">
                  {sonBasvuru && (
                    <>
                      <Calendar aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-500 max-[23.6875rem]:hidden" />
                      <span>
                        Son başvuru:{' '}
                        <strong className="font-semibold text-gray-800">
                          <span className="min-[430px]:hidden">{kisaTarihMetni(listing.applicationDeadline)}</span>
                          <span className="hidden min-[430px]:inline">{sonBasvuru}</span>
                        </strong>
                      </span>
                    </>
                  )}
                  {durum && <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[13px] font-semibold ${durum.sinif}`}>{durumHapi}</span>}
                </p>
                {/* Görünen kutu 32, dokunma alanı 44 piksel: kart alçak kalıyor, hedef küçülmüyor. */}
                <a
                  href={ilanAdresi}
                  onClick={ilanaGit}
                  aria-label={`${listing.title} ilanını incele`}
                  className="group/incele relative z-10 -my-1.5 inline-flex min-h-11 shrink-0 items-center outline-none"
                >
                  <span className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white transition-colors group-hover/incele:bg-blue-700 group-focus-visible/incele:outline-2 group-focus-visible/incele:outline-offset-2 group-focus-visible/incele:outline-blue-600">
                    İlanı İncele
                    <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                  </span>
                </a>
              </div>
            </div>
          )}

          {/* ---- ALT BLOK: solda konum/tür ve kaynak, sağ altta eylem ---- */}
          <div className={`mt-1 flex min-w-0 flex-wrap items-end gap-x-3 gap-y-2${S('xl:contents')}${M('max-lg:hidden')}`}>
            <div className={`min-w-0 flex-1 basis-28${S('xl:col-start-1 xl:row-start-3 xl:mt-1 xl:flex xl:flex-wrap xl:items-center xl:gap-x-6 xl:gap-y-1')}`}>
              {/*
                KART TASARIMI (16 Aralık 2026, kullanıcının gönderdiği tasarım):
                konum ve çalışma biçimi bir satırda; altında coğrafya ve tür
                etiketleri; varsa son başvuru takvim simgesiyle; sağda dolu
                mavi "İlanı İncele →". Kaynak bilgisi ilan sayfasında duruyor
                (`title` olarak kartta da var).
              */}
              {(konumMetni || calismaMetni) && (
                <p className={`flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5 text-gray-600${S('xl:flex-nowrap')}${Y('lg:hidden')}`}>
                  {konumMetni && (
                    <span className="inline-flex min-w-0 items-start gap-1.5">
                      <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                      <span className="min-w-0 break-words">{konumMetni}</span>
                    </span>
                  )}
                  {konumMetni && calismaMetni && <span aria-hidden className="text-gray-400">·</span>}
                  {calismaMetni && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase aria-hidden className="h-4 w-4 shrink-0 text-gray-500" />
                      {calismaMetni}
                    </span>
                  )}
                </p>
              )}
              {(yurtdisi || turkiyeEtiketi || tipEtiketi) && (
                <p className={`mt-2 flex min-w-0 flex-wrap items-center gap-1.5${S('xl:hidden')}${Y('lg:hidden')}`}>
                  {turkiyeEtiketi && (
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold leading-5 text-blue-700">
                      Türkiye
                    </span>
                  )}
                  {yurtdisi && (
                    <span className="inline-flex items-center rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold leading-5 text-violet-700">
                      Yurtdışı
                    </span>
                  )}
                  {tipEtiketi && (
                    <span className="inline-flex items-center break-words rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold leading-5 text-violet-700">
                      {tipEtiketi}
                    </span>
                  )}
                </p>
              )}
              {sonBasvuru && (
                <p className={`mt-2 flex items-center gap-1.5 text-xs leading-4 text-gray-600${S('xl:mt-0 xl:whitespace-nowrap xl:text-sm xl:leading-5')}${Y('lg:hidden')}`}>
                  <Calendar aria-hidden className="h-4 w-4 shrink-0 text-gray-500" />
                  <span>
                    Son başvuru: <strong className="font-semibold text-gray-800">{sonBasvuru}</strong>
                  </span>
                </p>
              )}
              {yatay && (konumMetni || calismaMetni || tipEtiketi || yurtdisi || turkiyeEtiketi || durum) && (
                /*
                  Masaüstü çipleri: aynı üç bilgi (konum, çalışma biçimi, tür)
                  ince kenarlı kutularda. Satır `flex-wrap`: sığmayan çip alt
                  satıra iniyor, yatay kaydırma yok.
                */
                <ul aria-label="İlan bilgileri" className="mt-2 hidden flex-wrap items-center gap-1.5 lg:flex">
                  {konumMetni && (
                    <li className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[13px] leading-4 text-slate-700">
                      <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="min-w-0 break-words">{konumMetni}</span>
                    </li>
                  )}
                  {calismaMetni && (
                    <li className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[13px] leading-4 text-slate-700">
                      <Building2 aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      {calismaMetni}
                    </li>
                  )}
                  {tipEtiketi && (
                    <li className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[13px] leading-4 text-slate-700">
                      <Briefcase aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      {tipEtiketi}
                    </li>
                  )}
                  {(yurtdisi || turkiyeEtiketi) && (
                    <li className="inline-flex items-center rounded-lg bg-blue-50 px-2 py-1 text-[13px] font-semibold leading-4 text-blue-700">
                      {yurtdisi ? 'Yurtdışı' : 'Türkiye'}
                    </li>
                  )}
                  {durum && (
                    <li className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold leading-4 ${durum.sinif}`}>{durumHapi}</li>
                  )}
                </ul>
              )}
              {yatay && (sonBasvuru || eklenme) && (
                <p className="mt-2 hidden flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 text-slate-600 lg:flex">
                  {sonBasvuru && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar aria-hidden className="h-4 w-4 shrink-0 text-slate-500" />
                      <span>
                        Son başvuru: <strong className="font-semibold text-slate-800">{sonBasvuru}</strong>
                      </span>
                    </span>
                  )}
                  {sonBasvuru && eklenme && <span aria-hidden className="text-slate-400">•</span>}
                  {eklenme && <span>{eklenme}</span>}
                </p>
              )}
            </div>
            <div
              className={`relative z-10 ml-auto shrink-0${Y('lg:self-center')}${S(
                'xl:col-start-2 xl:row-span-3 xl:row-start-1 xl:ml-0 xl:self-end xl:justify-self-end',
              )}`}
            >
              <a
                href={ilanAdresi}
                onClick={ilanaGit}
                aria-label={`${listing.title} ilanını incele`}
                title={
                  kariyerSayfasindanIlan
                    ? `${ILAN_KAYNAGI.dis.etiket}: bu ilan şirketin kendi kariyer sayfasından alındı`
                    : `${ILAN_KAYNAGI.ic.etiket}: bu ilanı şirket doğrudan StajımVar'da yayımladı`
                }
                className={KART_EYLEMI.dolu}
              >
                İlanı İncele
                <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* ---- SAĞ ÜST: kaydet ---- */}
        <div className={`absolute right-2 top-2 z-10${M('max-lg:right-0.5 max-lg:top-0.5')}`}>
          {onToggleKayit ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleKayit();
              }}
              aria-pressed={girisGerekli ? undefined : kayitli}
              aria-label={kayitMetni}
              title={kayitMetni}
              className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                kayitli ? 'text-blue-600' : 'text-slate-700 hover:bg-gray-100 hover:text-blue-600'
              }`}
            >
              <Bookmark aria-hidden className={`h-6 w-6 ${kayitli ? 'fill-blue-600' : ''}`} strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
