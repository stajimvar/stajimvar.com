import React from 'react';
import { ArrowRight, ChevronRight, Clock } from 'lucide-react';
import { rehberOkumaDakika, type Rehber } from '../data/rehberler';
import { REHBER_SATIR_BOYUTLARI } from '../lib/lcp-gorselleri.mjs';
import { KaydetDugmesi, RehberKapagi } from './RehberKartlari';

/**
 * Öğrenci rehberinin yolculuk düzeni — İŞVEREN REHBERİYLE AYNI DİL
 *
 * (12 Aralık 2026, kullanıcı isteği: "bunu da şirket rehber arayüzü gibi yap")
 *
 * İşveren rehberi (src/sirket/IsverenRehberi.tsx) başlık + büyük "Yol
 * haritası" kartı + numaralı adım kartları ızgarasıyla açılıyor. Öğrenci
 * sayfası aynı parçaları buradan alıyor: ölçüler, kenar, gölge, rozet ve
 * vurgu rengi işveren sayfasındakilerin AYNISI (renk değerleri
 * `sirket/renk.ts` ile aynı Tailwind karşılıkları: gray-200 kenar,
 * gray-900/600 metin, blue-50 rozet, blue-700 vurgu).
 *
 * İşveren dosyasına dokunulmadı: o sayfanın kendi testleri kaynak
 * metnine bakıyor ve bu değişiklik yalnız öğrenci tarafını istiyor.
 *
 * KART KURALI (işverendeki gibi)
 * - Kartın gövdesi yazıya giden gerçek `<a href>`; orta tuş ve "yeni
 *   sekmede aç" çalışıyor, arama motoru bağlantıyı görüyor.
 * - Kısayol ve kaydet düğmesi bağlantının DIŞINDA, alt satırda; iç içe
 *   bağlantı ya da bağlantı içinde düğme yok.
 * - Telefonda tek sütun, dokunma hedefleri en az 44 px.
 */

const KART = 'rounded-2xl border border-gray-200 bg-white';
const ODAK = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

/** Uygulama içi gezinme; değiştirici tuşlarla tarayıcının kendi davranışı. */
export function icTiklama(onNavigate: ((yol: string) => void) | undefined, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

export const YolculukBasligi: React.FC<{
  id: string;
  baslik: string;
  aciklama?: string;
  sag?: React.ReactNode;
}> = ({ id, baslik, aciklama, sag }) => (
  <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
    <div className="min-w-0">
      <h2 id={id} className="text-lg font-extrabold text-gray-900">
        {baslik}
      </h2>
      {aciklama && <p className="mt-0.5 text-sm text-gray-600">{aciklama}</p>}
    </div>
    {sag}
  </div>
);

/** Kart ızgarası: telefonda tek, tablette iki, masaüstünde üç sütun (işverenle aynı). */
export const YolculukIzgarasi: React.FC<{ sirali?: boolean; children: React.ReactNode }> = ({
  sirali = false,
  children,
}) => {
  const sinif = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
  return sirali ? <ol className={sinif}>{children}</ol> : <ul className={sinif}>{children}</ul>;
};

/**
 * Büyük öne çıkan kart. Telefonda fotoğraf üstte; geniş ekranda yatay
 * kart, fotoğraf solda. Başlık ve özet yazının KENDİ alanlarından.
 */
export const YolHaritasiKarti: React.FC<{
  rehber: Rehber;
  rozet: string;
  onNavigate?: (yol: string) => void;
}> = ({ rehber, rozet, onNavigate }) => {
  const yol = `/rehber/${rehber.slug}`;
  /*
    19 Aralık 2026 (kullanıcı tasarımı): sağ yarı açık mavi zemin, düğme
    dolu mavi. Telefonda fotoğraf üstte; md+ yatay, fotoğraf solda.
  */
  return (
    <a
      href={yol}
      onClick={icTiklama(onNavigate, yol)}
      data-testid="rehber-yol-haritasi"
      className={`group grid overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition-shadow hover:shadow-md md:grid-cols-5 ${ODAK}`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100 md:col-span-2 md:aspect-auto md:min-h-52">
        <span className="absolute inset-0 block">
          <RehberKapagi slug={rehber.slug} oncelikli />
        </span>
      </div>
      <div className="flex flex-col justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-5 pb-5 pt-4 md:col-span-3 md:px-8 md:py-6">
        <span className="w-fit rounded-full bg-blue-100 px-2.5 py-0.5 text-[13px] font-bold uppercase tracking-wide text-blue-700">
          {rozet}
        </span>
        <p className="mt-2 text-xl font-extrabold leading-tight text-gray-900 group-hover:text-blue-700 sm:text-2xl">
          {rehber.baslik}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{rehber.ozet}</p>
        <span className="mt-4 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-colors group-hover:bg-blue-700">
          Rehberi incele
          <ArrowRight aria-hidden className="h-4 w-4" />
        </span>
      </div>
    </a>
  );
};

/**
 * Görselli rehber kartı — işveren rehberindeki adım kartının kalıbı.
 * `adim` verilirse numara ve adım adı, `kisayol` verilirse alt satırda
 * ilgili sayfaya düğme; ikisi de yoksa düz rehber kartı.
 */
export const RehberYolKarti: React.FC<{
  rehber: Rehber;
  onNavigate?: (yol: string) => void;
  adim?: { no: number; ad: string };
  /** Kartın üstünde küçük etiket (ör. konu adı); adım yoksa çiziliyor. */
  ustEtiket?: string;
  kisayol?: { etiket: string; yol: string };
  kayitli?: boolean;
  onKaydet?: (slug: string) => void;
  kaydetmeEtiketi?: string;
}> = ({ rehber, onNavigate, adim, ustEtiket, kisayol, kayitli = false, onKaydet, kaydetmeEtiketi }) => {
  const yol = `/rehber/${rehber.slug}`;
  /*
    YATAY KART (19 Aralık 2026, kullanıcı tasarımı): fotoğraf solda sabit
    genişlikte, sağda başlık + özet + ok. Kartlar satırda aynı yükseklikte
    (h-full), fotoğraf kartın yüksekliğini dolduruyor. Fotoğraf bağlantısı
    ikinci kopya: klavye ve ekran okuyucu yalnız asıl bağlantıyı görüyor.
  */
  return (
    <li className={`flex h-full min-w-0 overflow-hidden ${KART} shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-md`}>
      <a
        href={yol}
        tabIndex={-1}
        aria-hidden="true"
        onClick={icTiklama(onNavigate, yol)}
        className="group relative block min-h-[124px] w-[38%] max-w-[200px] shrink-0 overflow-hidden bg-gray-100"
      >
        <span className="absolute inset-0 block">
          <RehberKapagi slug={rehber.slug} boyutlar={REHBER_SATIR_BOYUTLARI} />
        </span>
      </a>
      <div className="flex min-w-0 flex-1 flex-col">
      <a href={yol} onClick={icTiklama(onNavigate, yol)} className={`group flex flex-1 items-center gap-2 rounded-tr-2xl p-4 pb-1 ${ODAK}`}>
        <span className="block min-w-0 flex-1">
          {adim ? (
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[13px] font-black tabular-nums text-white"
              >
                {adim.no}
              </span>
              <span className="text-[13px] font-bold uppercase tracking-wider text-blue-700">
                <span className="sr-only">Adım {adim.no}: </span>
                {adim.ad}
              </span>
            </span>
          ) : ustEtiket ? (
            <span className="text-[13px] font-bold uppercase tracking-wider text-blue-700">{ustEtiket}</span>
          ) : null}
          <span
            className={`${adim || ustEtiket ? 'mt-1 ' : ''}block break-words text-[15px] font-extrabold leading-snug text-gray-900 group-hover:text-blue-700`}
          >
            {rehber.baslik}
          </span>
          <span className="mt-1 line-clamp-2 block text-sm leading-snug text-gray-600">{rehber.ozet}</span>
        </span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-blue-600 transition-transform group-hover:translate-x-0.5" />
      </a>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-4 pb-2">
        <span className="inline-flex items-center gap-1 text-[13px] leading-[18px] text-gray-500">
          <Clock aria-hidden className="h-3.5 w-3.5" />
          {rehberOkumaDakika(rehber)} dk okuma
        </span>
        <span className="flex items-center gap-1">
          {kisayol && (
            <a
              href={kisayol.yol}
              onClick={icTiklama(onNavigate, kisayol.yol)}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-sm font-bold text-blue-700 hover:bg-gray-50 ${ODAK}`}
            >
              {kisayol.etiket}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </a>
          )}
          {onKaydet && (
            <KaydetDugmesi
              rehber={rehber}
              kayitli={kayitli}
              onKaydet={onKaydet}
              kaydetmeEtiketi={kaydetmeEtiketi}
              className="-mr-2"
            />
          )}
        </span>
      </div>
      </div>
    </li>
  );
};
