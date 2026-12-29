import React from 'react';
import { Building2, CalendarDays, Calculator, MapPin, TrendingUp, Wallet } from 'lucide-react';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { profilMerkezi } from '../lib/rehber-arama.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';
import { icTiklama } from './RehberYolculugu';
import type { StudentProfile } from '../types';

/**
 * Staj yol haritası — rehber girişinin ana bölümü.
 *
 * NEDEN DEĞİŞTİ
 * -------------
 * Burada "Keşfet" başlığı altında dört eşit kutu vardı: bölümler,
 * araçlar, işverenler, kariyer merkezleri. Dördü de aynı büyüklükte ve
 * aynı biçimde olduğu için "bunlar sıradan bağlantı" hissi veriyordu.
 * Oysa arkalarında 34 bölüm rehberi, 46 doğrulanmış işveren, 22 kariyer
 * merkezi ve 4 araç duruyor. Sorun içerik eksikliği değildi; içeriğin
 * görünmemesiydi.
 *
 * Şimdi önem sırası var ve her kart içinden ne çıkacağını gösteriyor:
 * işveren ve üniversite kartları gerçek logo önizlemesi taşıyor, araçlar
 * küçük satırlara indi.
 *
 * Bir ara en üstte tam genişlikte bir bölüm kartı da vardı; ilk ekranı tek
 * başına doldurduğu için kaldırıldı. Bölümlere giden yol sayfanın altındaki
 * "Bölüme göre staj" bölümünde ve altbilgide duruyor.
 *
 * LOGOLAR SÜS DEĞİL, KANIT
 * ------------------------
 * Kartta "46 doğrulanmış işveren" yazmak bir iddia; altında Aselsan,
 * Bosch, Turkcell amblemlerini görmek o iddianın kanıtı. Logolar
 * kurumların kendi sitelerinden indirildi (scripts/marka-logolari.mjs) ve
 * ortaklık anlamına gelmiyor — bunu yazan satır işveren dizininin
 * başında duruyor.
 */

/*
  Logosu indirilebilmiş, tanınırlığı yüksek işverenler önizlemede.
  TUSAŞ çıktı (29 Aralık 2026): dosyası saydam zeminde BEYAZ logo, beyaz
  kutuda boş kare gibi duruyordu. Buraya eklenen logo beyazda okunmalı.
*/
const ONIZLEME_ISVERENLER = [
  'aselsan',
  'turkcell',
  'tupras',
  'bosch-turkiye',
  'arcelik',
  'turk-telekom',
  'is-bankasi',
  'garanti-bbva',
];

const ONIZLEME_UNIVERSITELER: [string, string][] = [
  ['bogazici-universitesi', 'Boğaziçi Üniversitesi'],
  ['yildiz-teknik-universitesi', 'Yıldız Teknik Üniversitesi'],
  ['hacettepe-universitesi', 'Hacettepe Üniversitesi'],
  ['ege-universitesi', 'Ege Üniversitesi'],
  ['marmara-universitesi', 'Marmara Üniversitesi'],
  ['sabanci-universitesi', 'Sabancı Üniversitesi'],
];

/** Telefonda aşağıdaki blokta, bilgisayarda sol sütunda (RehberMasaustu). */
export const HESAPLAMA_ARACLARI = [
  { yol: '/araclar/staj-ucreti-hesaplama', ad: 'Staj ücretini hesapla', ikon: Wallet },
  { yol: '/araclar/staj-gunu-hesaplama', ad: 'Bitiş tarihini bul', ikon: CalendarDays },
  { yol: '/araclar/net-hesaplama', ad: 'Netini hesapla', ikon: Calculator },
  { yol: '/araclar/siralama-tahmini', ad: 'Sıralamanı tahmin et', ikon: TrendingUp },
];

/**
 * Logo şeridi.
 *
 * Logo dosyası yoksa öğe hiç çizilmiyor: harfli bir yer tutucu koymak,
 * "logo var" izlenimi verip aslında olmadığını göstermek olurdu.
 */
const LogoSeridi: React.FC<{ klasor: string; kodlar: string[]; adlar: string[] }> = ({
  klasor,
  kodlar,
  adlar,
}) => (
  /* Tek satır: kutular dar kartta küçülüyor, sekizinci logo alta düşmüyor. */
  <span className="flex items-center gap-1 sm:gap-1.5">
    {kodlar.map((kod, i) => (
      <span
        key={kod}
        title={adlar[i]}
        className="flex aspect-square min-w-0 max-w-9 flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white p-1"
      >
        <img
          src={`/${klasor}/${kod}.png`}
          alt={adlar[i]}
          width={28}
          height={28}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const kap = e.currentTarget.parentElement;
            if (kap) kap.style.display = 'none';
          }}
          className="h-full w-full object-contain"
        />
      </span>
    ))}
  </span>
);

export const YolHaritasi: React.FC<{
  onNavigate: (yol: string) => void;
  ogrenci?: StudentProfile | null;
  /** Araçlar sol sütundaysa burada tekrar edilmiyor. */
  araclarYanda?: boolean;
}> = ({ onNavigate, ogrenci = null, araclarYanda = false }) => {
  const merkez = profilMerkezi(ogrenci?.university, KARIYER_MERKEZLERI) as
    | { universite: string; sehir: string; url: string }
    | null;

  const isverenAdlari = React.useMemo(
    () =>
      ONIZLEME_ISVERENLER.map(
        (kod) => STAJ_PROGRAMLARI.find((p) => p.slug === kod)?.isveren ?? kod
      ),
    []
  );

  return (
    <section className="space-y-3">
      {/*
        SAYFANIN H1'İ

        Üstündeki karşılama bloğu kaldırıldı ve o bloğun h1'i onunla gitti.
        Sayfanın başlıksız kalması hem arama motoru hem ekran okuyucu için
        kayıp; bu bölüm artık ilk başlık, dolayısıyla h1.

        KALIP DÖRT SEKMEDE ORTAK

        "Staj yol haritan burada" idi. Diğer üç sekme aynı cümleyi kuruyor:
        "<ne var>, tek listede." — İş & Staj'da staj ilanları, Fırsatlar'da
        burslar, Keşfet'te etkinlikler. Rehber tek başına başka bir kalıpla
        konuşuyordu; sekmeler arasında gezerken sayfanın kendini tanıtma
        biçimi her seferinde değişiyordu.

        Vurgu "tek listede"de ve mavi: cümlenin verdiği söz orada — dağınık
        kaynakları tek yerde toplamak. Üç sayfada da aynı kelime aynı renkte.

        Ölçü de kardeşlerinkiyle aynı `clamp`; sabit `text-xl sm:text-2xl`
        375 pikselde 20'ye denk geliyordu ama kırılma noktaları farklıydı,
        yani aradaki genişliklerde başlık sekmeden sekmeye zıplıyordu.
      */}
      <div className="space-y-1">
        {/*
          BURASI ARTIK SAYFA BAŞLIĞI DEĞİL

          Blok rehber listesinin ALTINA indi; sayfanın `<h1>`i sol sütunda
          duruyor. Burada da `<h1>` kalsaydı aynı sayfada iki birinci
          seviye başlık — üstelik aynı cümleyle — olurdu: ekran okuyucu
          "Öğrencilikte bilmen gerekenler" başlığını iki kez duyurur,
          arama motoru hangisinin sayfa başlığı olduğunu bilemezdi.

          Cümle de değişti: bu blok bir dizin, listenin devamı değil.
          "Başka nereye bakabilirsin" sorusunu cevaplıyor.
        */}
        <h2 className="min-w-0 text-center lg:text-left [font-size:clamp(1.125rem,2vw,1.5rem)] font-extrabold leading-tight tracking-tight text-gray-950">
          Başka nereye <span className="text-blue-600">bakabilirsin</span>?
        </h2>
        {/*
          Cümle "Bölümünü ve okulunu seç; sana uygun ilanları, işverenleri,
          belgeleri ve araçları tek yerde gör." idi. "Bölümünü seç"in
          karşılığı hemen altındaki bölüm kartıydı; kart kalkınca cümle
          olmayan bir şeye işaret ediyordu. Şimdi altında gerçekten duran
          üç şeyi sayıyor.
        */}
        <p className="text-center text-sm leading-relaxed text-gray-600 lg:text-left">
          {araclarYanda
            ? 'Doğrulanmış işverenler ve üniversitelerin kariyer merkezleri.'
            : 'Doğrulanmış işverenler, üniversitelerin kariyer merkezleri ve hesaplama araçları — hepsi burada.'}
        </p>
      </div>

      {/*
        BÖLÜM KARTI KALDIRILDI

        Sayfanın en büyük kartıydı: mavi gradyanlı, tam genişlikte, "34
        bölüm için ayrı ayrı" diyen bir blok. Rehberin ilk ekranını tek
        başına yiyordu ve asıl liste — öne çıkan rehberler — onun altına
        düşüyordu.

        Bölümlere yol 29 Aralık 2026'da geri geldi: konu menüsünün
        sekizinci kutusu ("Bölümler", RehberMerkezi) /bolumler'e gidiyor.
      */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* İŞVERENLER */}
        <a
          href="/staj-programlari"
          onClick={icTiklama(onNavigate, '/staj-programlari')}
          className={`flex flex-col gap-2.5 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-300 ${ODAK_HALKASI}`}
        >
          <span className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Building2 className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-gray-900">Büyük işverenler</span>
              <span className="block text-[13px] leading-[18px] font-semibold text-indigo-700">
                {STAJ_PROGRAMLARI.length} doğrulanmış işveren
              </span>
            </span>
          </span>

          <LogoSeridi klasor="isveren-logolari" kodlar={ONIZLEME_ISVERENLER} adlar={isverenAdlari} />

          <span className="text-[13px] leading-relaxed text-gray-600">
            Başvurular şirketin kendi kariyer sayfasından alınıyor; adresleri biz doğruladık.
          </span>
        </a>

        {/* KARİYER MERKEZLERİ */}
        <a
          href="/universite-kariyer-merkezleri"
          onClick={icTiklama(onNavigate, '/universite-kariyer-merkezleri')}
          className={`flex flex-col gap-2.5 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-300 ${ODAK_HALKASI}`}
        >
          <span className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <MapPin className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-gray-900">Kariyer merkezleri</span>
              <span className="block text-[13px] leading-[18px] font-semibold text-amber-700">
                {merkez ? merkez.universite : `${KARIYER_MERKEZLERI.length} üniversite`}
              </span>
            </span>
          </span>

          <LogoSeridi
            klasor="universite-logolari"
            kodlar={ONIZLEME_UNIVERSITELER.map((u) => u[0])}
            adlar={ONIZLEME_UNIVERSITELER.map((u) => u[1])}
          />

          <span className="text-[13px] leading-relaxed text-gray-600">
            {merkez
              ? 'Kariyer merkezine, staj yönergesine ve gerekli belgelere buradan ulaş.'
              : 'Üniversiteni bul: staj formu, sigorta yazısı ve onay imzası oradan geçiyor.'}
          </span>
        </a>
      </div>

      {/*
        ARAÇLAR KÜÇÜLDÜ

        Dört dev kutu, dört küçük eyleme indi. Buradaki metin aracın adı
        değil ne yaptığı: "Staj ücreti hesaplama" bir raf etiketi,
        "Staj ücretini hesapla" ise kullanıcının yapmak istediği şey.
      */}
      {!araclarYanda && (
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {HESAPLAMA_ARACLARI.map(({ yol, ad, ikon: Ikon }) => (
          <a
            key={yol}
            href={yol}
            onClick={icTiklama(onNavigate, yol)}
            className={`flex min-h-13 items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 transition-colors hover:border-blue-300 ${ODAK_HALKASI}`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Ikon aria-hidden className="h-4 w-4" />
            </span>
            <span className="min-w-0 text-[13px] leading-[18px] font-bold text-gray-900">
              {ad}
            </span>
          </a>
        ))}
      </div>
      )}
    </section>
  );
};
