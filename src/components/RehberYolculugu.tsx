import React from 'react';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { rehberOkumaDakika, type Rehber } from '../data/rehberler';
import { REHBER_SATIR_BOYUTLARI } from '../lib/lcp-gorselleri.mjs';
import { useOkundu } from '../lib/okunan-rehberler';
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
 * - Kaydet düğmesi bağlantının DIŞINDA; bağlantı içinde düğme yok.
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

/*
  Kart ızgarası: telefonda tek, tablette iki, masaüstünde üç sütun.

  SON SATIR DOLU: üçe bölünmeyen listede artan kartlar ikişer geniş kart
  oluyor (10 = 3+3+2+2, 7 = 3+2+2, 2 = 2), sağda boş sütun kalmıyor. Altı
  kolonluk ızgara bunun için. Tablette de tek kalan kart iki sütuna yayılıyor.
*/
const genisKartSayisi = (adet: number) => (adet % 3 === 0 ? 0 : adet % 3 === 2 ? 2 : Math.min(adet, 4));

export const YolculukIzgarasi: React.FC<{
  children: React.ReactNode;
  /** Telefonda yalnız ilk bu kadarı görünüyor; gerisi HTML'de ama gizli. */
  telefondaIlk?: number;
}> = ({ children, telefondaIlk }) => {
  const kartlar = React.Children.toArray(children);
  const genis = genisKartSayisi(kartlar.length);
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-6">
      {kartlar.map((kart, i) => (
        <li
          key={React.isValidElement(kart) ? kart.key : i}
          className={`min-w-0 ${telefondaIlk && i >= telefondaIlk ? 'max-sm:hidden' : ''} ${
            i === kartlar.length - 1 && i % 2 === 0 ? 'sm:col-span-2' : ''
          } ${i >= kartlar.length - genis ? 'lg:col-span-3' : 'lg:col-span-2'}`}
        >
          {kart}
        </li>
      ))}
    </ul>
  );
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
 * Rehber kartı: solda küçük fotoğraf, sağda başlık, iki satır özet, süre.
 *
 * KISA KART (29 Aralık 2026, kullanıcı onaylı görsel): sağdaki ok kalktı,
 * kaydet sağ üst köşeye çıktı. Özet iki satırda kesiliyor; önceden
 * `line-clamp-2` ile `block` aynı öğedeydi ve `block` kesmeyi iptal
 * ediyordu.
 *
 * Kartın tamamı tek bağlantı (`after:inset-0`); fotoğrafın ayrı ikinci
 * bağlantısına gerek kalmadı. Kaydet düğmesi bağlantının üstünde.
 */
export const RehberYolKarti: React.FC<{
  rehber: Rehber;
  onNavigate?: (yol: string) => void;
  kayitli?: boolean;
  onKaydet?: (slug: string) => void;
  kaydetmeEtiketi?: string;
}> = ({ rehber, onNavigate, kayitli = false, onKaydet, kaydetmeEtiketi }) => {
  const yol = `/rehber/${rehber.slug}`;
  const okundu = useOkundu(rehber.slug);
  return (
    <article className={`group relative flex h-full overflow-hidden ${KART} shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-md`}>
      <div className="relative min-h-26 w-24 shrink-0 overflow-hidden bg-gray-100 sm:w-28 xl:w-36">
        <span className="absolute inset-0 block">
          <RehberKapagi slug={rehber.slug} boyutlar={REHBER_SATIR_BOYUTLARI} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-3 py-2.5 lg:px-4 lg:py-3">
        <h3 className={`break-words text-[15px] font-extrabold leading-5 text-gray-900 ${onKaydet ? 'pr-9' : ''}`}>
          <a
            href={yol}
            onClick={icTiklama(onNavigate, yol)}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-blue-600 group-hover:text-blue-700"
          >
            {rehber.baslik}
          </a>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-[18px] text-gray-600">{rehber.ozet}</p>
        <p className="mt-auto flex min-h-6 items-center gap-3 pt-1.5 text-[13px] leading-[18px] text-gray-600">
          <span className="inline-flex items-center gap-1">
            <Clock aria-hidden className="h-3.5 w-3.5" />
            {rehberOkumaDakika(rehber)} dk okuma
          </span>
          {okundu && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-1.5 py-0.5 font-bold text-slate-700">
              <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} />
              Okudun
            </span>
          )}
        </p>
      </div>
      {onKaydet && (
        <span className="absolute right-0.5 top-0.5 z-10">
          <KaydetDugmesi rehber={rehber} kayitli={kayitli} onKaydet={onKaydet} kaydetmeEtiketi={kaydetmeEtiketi} />
        </span>
      )}
    </article>
  );
};
