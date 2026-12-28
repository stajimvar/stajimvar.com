import React from 'react';
import { ChevronDown } from 'lucide-react';
import { BOLUMLER } from '../data/bolumler';
import { STAJ_ILANLARI_METNI } from '../lib/staj-ilanlari-metni.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';
import { useGenisEkran } from './sosyal/useGenisEkran';

/**
 * /staj-ilanlari — "staj ilanları" arama niyetinin BİRİNCİL sayfası.
 *
 * NEDEN AYRI SAYFA, ANA SAYFA DURURKEN
 * ------------------------------------
 * Ana sayfa markayı ve ürünün tamamını anlatıyor: ilanlar, fırsatlar,
 * rehberler, araçlar. Arama motoru bu yüzden onu "StajımVar nedir"
 * sorusuna eşliyor — ölçüldü (Search Console): "staj" içeren sorgularda
 * 137 gösterim, ana sayfadan TEK tıklama yok ve tam "staj ilanları"
 * sorgusunda ana sayfa hiç gösterim almıyor.
 *
 * Bu sayfanın tek konusu ilan aramak. Ana sayfanın kopyası DEĞİL: fırsat
 * şeridi burada yok; buradaki şehir/bölüm dökümü, "nasıl arıyoruz"
 * anlatımı ve staj türü rehberleri de ana sayfada yok.
 *
 * LİSTE ÜSTTE, BİLGİ ALTTA (14 Ekim 2026, kullanıcı kararı)
 * ---------------------------------------------------------
 * Sayfa yalnız bu metinden oluşuyordu: görselsiz, uzun bir okuma sayfası.
 * Üst çubuktaki "Staj İlanları" sekmesi buraya götürdüğü için kullanıcı
 * gerçek ilan listesini (logolu kartlar, süzgeçler, kaydet) hiç
 * görmüyordu. Artık sayfanın üstünde ana sayfadaki GERÇEK liste
 * (MatchedInternshipsView) çiziliyor; h1 ve giriş cümlesi
 * lib/staj-ilanlari-metni.mjs'ten. Bu bileşen yalnız listenin ALTINDAKİ bilgi bölümü:
 * arama motoru için hazırlanan metin ve bağlantılar kaybolmadı, yeri
 * değişti.
 *
 * SAYILAR UYDURULMUYOR
 * --------------------
 * Bu bileşen hiçbir sayı hesaplamıyor ve hiçbir metni kendi üretmiyor:
 * ne verilirse onu yazıyor. Veri gelmediyse ilgili satır HİÇ çizilmiyor
 * — "0 ilan" ya da "—" yazmak, ölçülmemiş bir şeyi ölçülmüş gibi
 * göstermek olurdu. Sayılar listenin kendi katalog sayfasından (aynı
 * RPC, aynı kapsam) geliyor; ikinci bir sayım yok.
 */

export interface SehirSayisi {
  ad: string;
  adet: number;
}

export interface StajIlanlariVerisi {
  /** Yayında olan ilan sayısı. */
  toplam?: number;
  sirketToplam?: number;
  sehirToplam?: number;
  /** Kaynağı son kontrol edilmiş ilan sayısı ve son kontrol anı. */
  dogrulananToplam?: number;
  sonKontrol?: string | null;
  /** İlanı olan şehirler, çoktan aza. */
  sehirler?: SehirSayisi[];
  /**
   * Hangi kapının metni: Türkiye (varsayılan; ön render ve arama motoru
   * bunu görüyor), Yurtdışı ya da Tüm ilanlar. Sayılar çağıranda o kapının
   * kapsamından sayılıyor — Türkiye metninde yurtdışı ilanı yok.
   */
  gorunum?: 'turkiye' | 'yurtdisi' | 'tumu';
}

/** Sayfanın h1'i ve giriş cümlesi — bkz. lib/staj-ilanlari-metni.mjs. */
export const GORUNUM_METNI = STAJ_ILANLARI_METNI;

/* Tasarım sistemi aynen: bölüm ve rehber sayfalarındaki kart ölçüleri. */
const KART = 'rounded-2xl border border-gray-200 bg-white p-5 sm:p-6';
const BASLIK3 = 'text-base font-extrabold tracking-tight text-gray-900 sm:text-lg';
const METIN = 'text-[15px] leading-relaxed text-gray-700';
const BAG = 'font-semibold text-blue-700 hover:underline';

/**
 * BİLGİ KARTI: telefonda dokununca açılan başlık, `sm` ve üstünde açık kart
 * (29 Aralık 2026, kullanıcı isteği). Telefonda beş açık kart ekranlarca
 * sürüyordu.
 *
 * Yerel `<details>`: klavye ve ekran okuyucu kendiliğinden, metin ve
 * bağlantılar kapalıyken de HTML'de. Ön render ekranı bilmiyor ve hep
 * `<details>` basıyor; geniş ekranda uygulama açılana kadar içeriği
 * `::details-content` kuralı gösteriyor, sayfa sonradan uzamıyor.
 */
const Kart: React.FC<{ baslik: React.ReactNode; sinif?: string; children: React.ReactNode }> = ({ baslik, sinif = '', children }) => {
  const genis = useGenisEkran('(min-width: 640px)');
  if (genis) {
    return (
      <div className={`${KART} ${sinif}`}>
        <h3 className={BASLIK3}>{baslik}</h3>
        {children}
      </div>
    );
  }
  return (
    <details
      className={`group sm:rounded-2xl sm:border sm:border-gray-200 sm:bg-white sm:p-6 sm:[&::details-content]:[block-size:auto] sm:[&::details-content]:[content-visibility:visible] ${sinif}`}
    >
      <summary
        className={`flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:min-h-0 sm:p-0 [&::-webkit-details-marker]:hidden ${ODAK_HALKASI} max-sm:focus-visible:-outline-offset-2`}
      >
        <h3 className="text-[15px] font-semibold leading-5 text-gray-900 sm:text-lg sm:font-extrabold sm:tracking-tight">{baslik}</h3>
        <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-gray-500 transition-transform group-open:rotate-180 motion-reduce:transition-none sm:hidden" />
      </summary>
      <div className="px-4 pb-4 sm:p-0">{children}</div>
    </details>
  );
};

/** Tarihi "14 Eylül 2026" biçiminde yazıyor; geçersizse null. */
export function tarihYaz(deger: string | null | undefined): string | null {
  if (!deger) return null;
  const t = new Date(deger);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/*
  BAĞLANTI: GERÇEK <a href>

  Liste öğeleri düğme olsaydı tarayıcı onları bağlantı saymazdı — bu
  sitede daha önce ölçülmüştü: /rehber ve /bolumler'in statik HTML'inde
  hiç bağlantı yoktu ve sayfalar birbirinden kopuk adalardı. Tıklama
  uygulama içi geçişe çevriliyor, yani kullanıcı için tam sayfa
  yenilemesi yok; değiştirici tuşlarda tarayıcıya dokunulmuyor.
*/
const Bag: React.FC<{
  href: string;
  onNavigate?: (yol: string) => void;
  className?: string;
  children: React.ReactNode;
}> = ({ href, onNavigate, className, children }) => (
  <a
    href={href}
    onClick={(olay) => {
      if (!onNavigate) return;
      if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
      olay.preventDefault();
      onNavigate(href);
    }}
    className={className}
  >
    {children}
  </a>
);

/*
  SAYININ KAPSAMI CÜMLEDE (14 Ekim 2026): Türkiye kapısındaki 94 ile tüm
  ülkelerdeki sayfalı arşivin 174'ü aynı sayfada; hangisinin neyi saydığı
  yazılı olmalı. Sayı değişmiyor, yalnız kapsamı söyleniyor.
*/
const SAYI_KAPSAMI = {
  turkiye: "Türkiye'de ",
  yurtdisi: 'Yurtdışında ',
  tumu: 'Tüm ülkelerde ',
} as const;

const STAJ_TURU_REHBERLERI: ReadonlyArray<readonly [string, string]> = [
  ['/rehber/staj-sigortasi-kim-yapar', 'Zorunlu stajda sigortayı kim yapar?'],
  ['/rehber/gonullu-staj-rehberi', 'Gönüllü staj nasıl yapılır?'],
  ['/rehber/uzaktan-staj-kabul-edilir-mi', 'Uzaktan staj kabul ediliyor mu?'],
  ['/rehber/staj-basvurusu-gerekli-belgeler', 'Staj başvurusu için gerekli belgeler'],
  ['/rehber/staj-nasil-bulunur', 'Staj nasıl bulunur?'],
  ['/rehber/staj-defteri-nasil-doldurulur', 'Staj defteri nasıl doldurulur?'],
  ['/araclar/staj-ucreti-hesaplama', 'Staj ücreti hesaplama'],
  ['/staj-belgeleri', 'Staj belgeleri şablonları (Word)'],
  ['/universite-staj', 'Üniversitene göre zorunlu staj kuralları'],
];

/* Konu sayfaları (26 Aralık 2026): lib/seo/sehir-sayfalari.mjs KONU_SAYFALARI; yaz stajı ayrı satırda. */
const STAJ_TURLERI: ReadonlyArray<readonly [string, string]> = [
  ['ucretli-staj', 'Ücretli staj'],
  ['uzaktan-staj', 'Uzaktan staj'],
  ['uzun-donem-staj', 'Uzun dönem staj'],
  ['banka-finans-staji', 'Banka ve finans'],
];

/* İstanbul ve yaz stajı ayrı satırda; bunlar lib/seo/sehir-sayfalari.mjs'teki diğer şehirler. */
const DIGER_SEHIRLER: ReadonlyArray<readonly [string, string]> = [
  ['ankara', 'Ankara'],
  ['izmir', 'İzmir'],
  ['kocaeli', 'Kocaeli'],
  ['bursa', 'Bursa'],
];

type Baglanti = readonly [string, string];
const SIK_SORULANLAR: ReadonlyArray<readonly [string, string, ReadonlyArray<Baglanti>]> = [
  [
    'Staj ilanlarına nasıl başvurulur?',
    'İlan sayfasındaki başvuru bağlantısı çoğu ilanda şirketin kendi kariyer sayfasına gider; başvuruyu orada tamamlarsın. ' +
      'Başvurmadan önce CV’ni ilana göre güncellemek ve kısa bir başvuru metni hazırlamak işini kolaylaştırır.',
    [
      ['/rehber/staj-cv-nasil-yazilir', 'Staj CV’si nasıl yazılır?'],
      ['/rehber/staj-basvuru-epostasi', 'Staj başvuru e-postası'],
    ],
  ],
  [
    'Yaz stajı için ne zaman başvurmalıyım?',
    'Büyük şirketlerin yaz stajı ilanları çoğu zaman yazdan aylar önce, sonbahar ve kış aylarında açılır ve kontenjan dolunca kapanır. ' +
      'Beklemek yerine ilanları erkenden takip etmek daha güvenli.',
    [
      ['/staj-ilanlari/yaz-staji', 'Açık yaz stajı ilanları'],
      ['/rehber/yaz-staji-ne-zaman-basvurulur', 'Yaz stajına ne zaman başvurulur?'],
      ['/rehber/ulusal-staj-programi', 'Ulusal Staj Programı (İŞKUR)'],
    ],
  ],
  [
    'Bir ilanın zorunlu stajı kabul edip etmediğini nasıl anlarım?',
    'İlanların çoğu zorunlu staj kabul edip etmediğini yazmıyor. Başvururken ya da mülakatta şirkete sormak, ' +
      'çoğu okulda staj yerini okulun staj birimine de onaylatmak gerekiyor.',
    [
      ['/rehber/zorunlu-staj-rehberi', 'Zorunlu staj rehberi'],
      ['/rehber/universite-staj-birimi', 'Üniversitenin staj birimi'],
    ],
  ],
  [
    'Staj ücretli mi?',
    'Zorunlu stajda öğrenciye ödenecek en düşük ücret kanunla belirleniyor; gönüllü stajda ücret şirketin kararı. ' +
      'İlanda ücret yazmıyorsa bu, stajın ücretsiz olduğu anlamına gelmez.',
    [
      ['/rehber/staj-ucreti-nasil-hesaplanir', 'Staj ücreti nasıl hesaplanır?'],
      ['/araclar/staj-ucreti-hesaplama', 'Staj ücreti hesaplama'],
    ],
  ],
];

/**
 * LİSTENİN ALTINDAKİ BİLGİ BÖLÜMÜ — canlı rota ve ön render aynı bileşeni
 * çiziyor (scripts/onrender.mjs).
 *
 * Ön render `onNavigate` vermiyor: statik HTML'de bağlantılar düz
 * `<a href>` kalıyor ve tarayıcı onları izleyebiliyor.
 */
export const StajIlanlariIcerik: React.FC<
  StajIlanlariVerisi & { onNavigate?: (yol: string) => void }
> = ({
  toplam,
  sirketToplam,
  sehirToplam,
  dogrulananToplam,
  sonKontrol,
  sehirler = [],
  onNavigate,
  gorunum = 'turkiye',
}) => {
  const metin = GORUNUM_METNI[gorunum];
  const kontrolTarihi = tarihYaz(sonKontrol);

  /*
    BÖLÜM BAĞLANTILARI GERÇEK SAYFALARA

    Her biri `/bolum/<slug>` — hepsi var olan, kendi metni olan sayfalar.
    Buradan üretilmiş bir "şehir sayfası" YOK: şehir süzgeci bu üründe
    adres değil, liste ekranındaki bir seçim. Var olmayan adresler
    üretmek, taranacak ama içi boş yüzlerce sayfa açmak olurdu.
  */
  const bolumler = BOLUMLER.slice().sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

  return (
    <section aria-labelledby="staj-ilanlari-bilgi" className="mt-7 border-gray-200 sm:mt-12 sm:border-t sm:pt-8">
      <h2 id="staj-ilanlari-bilgi" className="text-xl font-extrabold tracking-tight text-gray-900 sm:text-2xl">
        Staj ilanları hakkında
      </h2>

      <div className="mt-3 divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white sm:mt-5 sm:grid sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent lg:grid-cols-2">
        {/*
          SAYILAR VE SON KONTROL

          Her biri ayrı ayrı koşullu: biri gelmediyse yalnız o cümle düşüyor.

          TÜM AÇIK İLANLAR — GERÇEK BAĞLANTI (12 Ekim 2026): sayfalı tam
          liste (`/staj-ilanlari/sayfa/1`) tarayıcının da izleyebildiği bir
          <a href>; her ilan oradan birkaç tık uzakta. Bkz.
          src/lib/seo/ilan-arsivi.mjs.
        */}
        <Kart baslik="Listede şu an ne var?">
          {(typeof toplam === 'number' || kontrolTarihi) && (
            <ul className={`mt-3 space-y-1.5 ${METIN}`}>
              {typeof toplam === 'number' && (
                <li>
                  {SAYI_KAPSAMI[gorunum]}
                  <strong className="font-bold text-gray-900">{toplam}</strong> yayında staj ilanı
                  {typeof sirketToplam === 'number' ? `, ${sirketToplam} şirketten` : ''}
                  {typeof sehirToplam === 'number' ? `, ${sehirToplam} şehirde` : ''}.
                </li>
              )}
              {typeof dogrulananToplam === 'number' && dogrulananToplam > 0 && (
                <li>{dogrulananToplam} ilanın başvuru bağlantısı kaynağından kontrol edildi.</li>
              )}
              {kontrolTarihi && <li>Son kontrol: {kontrolTarihi}.</li>}
            </ul>
          )}
          <p className="mt-3 text-sm">
            <Bag href="/staj-ilanlari/sayfa/1" onNavigate={onNavigate} className={BAG}>
              {gorunum === 'tumu' ? 'Tüm açık ilanları sayfa sayfa gör' : 'Tüm ülkelerdeki açık ilanları sayfa sayfa gör'}
            </Bag>
          </p>
          {/*
            Şehir sayfası (14 Ekim 2026): Türkiye ilanlarının çoğu İstanbul'da;
            kendi sayfası var (lib/seo/sehir-ilanlari). Tek, açıklayıcı bağlantı —
            iki sayfa aynı listeyi taşımasın, birbirine yol göstersin.
          */}
          <p className="mt-1.5 text-sm">
            <Bag href="/staj-ilanlari/istanbul" onNavigate={onNavigate} className={BAG}>
              İstanbul staj ilanları
            </Bag>
          </p>
          {/* Konu sayfası (12 Aralık 2026): başlığında yaz dönemi geçen ilanlar. */}
          <p className="mt-1.5 text-sm">
            <Bag href="/staj-ilanlari/yaz-staji" onNavigate={onNavigate} className={BAG}>
              Yaz stajı ilanları
            </Bag>
          </p>
          {/*
            DİĞER ŞEHİR SAYFALARI (19 Aralık 2026): Ankara, İzmir, Kocaeli ve
            Bursa sayfaları 23 Kasım'dan beri var ama bu sayfadan bağlantı
            almıyordu. Eşik altındaki şehir sayfası noindex kalıyor; bağlantı
            yine ziyaretçiye o şehrin ilanlarını gösteriyor.
          */}
          <p className="mt-1.5 text-sm text-gray-700">
            Diğer şehirler:{' '}
            {DIGER_SEHIRLER.map(([slug, ad], i) => (
              <React.Fragment key={slug}>
                {i > 0 ? ' · ' : ''}
                <Bag href={`/staj-ilanlari/${slug}`} onNavigate={onNavigate} className={BAG}>
                  {ad}
                </Bag>
              </React.Fragment>
            ))}
          </p>
          <p className="mt-1.5 text-sm text-gray-700">
            Staj türüne göre:{' '}
            {STAJ_TURLERI.map(([slug, ad], i) => (
              <React.Fragment key={slug}>
                {i > 0 ? ' · ' : ''}
                <Bag href={`/staj-ilanlari/${slug}`} onNavigate={onNavigate} className={BAG}>
                  {ad}
                </Bag>
              </React.Fragment>
            ))}
          </p>
        </Kart>

        {/*
          İLANLARI NASIL DERLİYORUZ — arama sonucundan gelen kişinin ilk
          sorusu: "bu liste nereden geliyor, başvuruyu kime yapacağım".
        */}
        <Kart baslik="İlanlar nereden geliyor?">
          <p className={`mt-3 ${METIN}`}>
            İlanları aracı sitelerden değil, şirketlerin kendi kariyer sayfalarından
            derliyoruz. Çoğu ilanda başvuru şirketin kendi sayfasında tamamlanıyor.
          </p>
          <p className={`mt-2 ${METIN}`}>
            Kaynağı doğrulanmayan kayıt listeye girmiyor. Bir ilan kapandığında
            listeden düşüyor; kapanmış bir ilan açıkmış gibi gösterilmiyor.
          </p>
        </Kart>

        {/* -------------------------------------------------------- şehir */}
        {sehirler.length > 0 && (
          <Kart baslik={metin.sehir}>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Şehir süzgeci yukarıdaki listenin içinde.
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {sehirler.map((s) => (
                <li
                  key={s.ad}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-sm text-gray-700"
                >
                  {s.ad} <span className="font-bold text-gray-900">{s.adet}</span>
                </li>
              ))}
            </ul>
          </Kart>
        )}

        {/*
          STAJ TÜRÜ — şehir kartı yoksa (canlıda şehir dökümü gelmiyor)
          iki sütunlu ızgarada yalnız kalıp yanında boşluk bırakmasın diye
          tam genişlik.
        */}
        <Kart baslik="Staj türüne göre ne değişiyor?" sinif={sehirler.length === 0 ? 'lg:col-span-2' : ''}>
          <p className={`mt-2 ${METIN}`}>
            Zorunlu staj, gönüllü staj ve uzaktan staj başvuru biçimi, evrak ve sigorta
            tarafında birbirinden ayrılıyor. Her birinin kendi rehberi var:
          </p>
          <ul className="mt-3 space-y-1.5 text-[15px]">
            {STAJ_TURU_REHBERLERI.map(([yol, ad]) => (
              <li key={yol}>
                <Bag href={yol} onNavigate={onNavigate} className={BAG}>
                  {ad}
                </Bag>
              </li>
            ))}
          </ul>
        </Kart>

        {/*
          SIK SORULAN SORULAR (19 Aralık 2026)

          "staj ilanları" arayan kişinin ilandan sonraki soruları: nasıl
          başvurulur, yaz stajına ne zaman, zorunlu staj ilanı nasıl
          anlaşılır, ücret. Cevaplar kısa; ayrıntı her birinin kendi
          rehberinde. Tarih ya da tutar YAZILMIYOR: eskiyen sayı bu sayfada
          kalmasın, güncel bilgi rehberde. Yapısal veri (FAQPage) eklenmiyor:
          Google bu zengin sonucu yalnız resmî ve sağlık sitelerine gösteriyor.
        */}
        <Kart
          baslik={
            /* Telefonda bölüm başlığı hemen üstte aynı sözü söylüyor; orada yalnız "Sık sorulanlar" görünüyor. */
            <>
              <span className="max-sm:hidden">Staj ilanları hakkında </span>
              <span className="max-sm:inline-block max-sm:first-letter:uppercase">sık sorulanlar</span>
            </>
          }
          sinif="lg:col-span-2"
        >
          <dl className="mt-3 space-y-4">
            {SIK_SORULANLAR.map(([soru, cevap, baglantilar]) => (
              <div key={soru}>
                <dt className="text-[15px] font-bold text-gray-900">{soru}</dt>
                <dd className={`mt-1 ${METIN}`}>
                  {cevap}{' '}
                  {baglantilar.map(([yol, ad], i) => (
                    <React.Fragment key={yol}>
                      {i > 0 ? ' · ' : ''}
                      <Bag href={yol} onNavigate={onNavigate} className={BAG}>
                        {ad}
                      </Bag>
                    </React.Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Kart>

        {/* -------------------------------------------------------- bölüm */}
        <Kart baslik="Bölümüne göre staj" sinif="lg:col-span-2">
          <p className={`mt-2 ${METIN}`}>
            Her bölüm için ayrı bir sayfa var: staj nerede yapılır, stajyer gerçekte ne
            iş yapar, başvurmadan önce ne öğrenmek işe yarar.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
            {bolumler.map((b) => (
              <li key={b.slug}>
                <Bag href={`/bolum/${b.slug}`} onNavigate={onNavigate} className={BAG}>
                  {b.ad} stajı
                </Bag>
              </li>
            ))}
          </ul>
        </Kart>
      </div>
    </section>
  );
};
