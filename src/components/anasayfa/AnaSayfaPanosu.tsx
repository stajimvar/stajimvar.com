import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ANASAYFA_PANOSU, ANASAYFA_PANO_ARALIGI } from '../../lib/anasayfa-panosu.mjs';
import { PANO_BOYUTLARI, PANO_TEL, PANO_TEL_MEDYA, panoGorseli } from '../../lib/lcp-gorselleri.mjs';
import { useGenisEkran } from '../sosyal/useGenisEkran';
import { PanoTelefonYazisi } from './PanoTelefonYazisi';
import { usePanoKaydirma } from '../usePanoKaydirma';
import { OkuldaYaptiklarinSlayti } from './OkuldaYaptiklarinSlayti';

/**
 * Ana sayfa vitrini yerine dönüşümlü pano (19 Aralık 2026, kullanıcı isteği).
 * Rehber panosuyla aynı davranış: 6 sn'de bir yumuşak geçiş; fare üstünde ve
 * klavye odağında duruyor; "hareketi azalt" tercihinde dönmüyor; noktalar ve
 * önceki/sonraki düğmeleri; elle seçimde sayaç baştan.
 *
 * TELEFONDA (`sm` altı, 28 Aralık 2026) yazı görselde değil HTML'de ve
 * fotoğraf ayrı dosya (`PANO_TEL`, lib/lcp-gorselleri); davranış aynı.
 */
const OK_GORUNURLUGU =
  'pointer-events-none opacity-0 group-hover/pano:pointer-events-auto group-hover/pano:opacity-100 group-has-[:focus-visible]/pano:pointer-events-auto group-has-[:focus-visible]/pano:opacity-100';

type Tik = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => void;

export const AnaSayfaPanosu: React.FC<{
  tik: Tik;
  /**
   * İLK PAYLAŞIM TEŞVİKİ (29 Aralık 2026, kullanıcı kararı): verilirse öteki
   * afişlerin önünde. Karar oturumdan sonra geliyor; görselli afişlerin
   * numarası değişmesin diye içeride sonda (`TESVIK`), noktalarda başta.
   * Sıra döngüsel olduğu için ikisi aynı şey.
   */
  onYaptiginiPaylas?: () => void;
  /** Paylaşım ekranı açıkken afişler dönmüyor: kapanınca düğme yerinde olsun. */
  beklet?: boolean;
}> = ({ tik, onYaptiginiPaylas, beklet = false }) => {
  const liste = ANASAYFA_PANOSU;
  const TESVIK = liste.length;
  const tesvikVar = Boolean(onYaptiginiPaylas);
  const adet = liste.length + (tesvikVar ? 1 : 0);
  /* Yalnız erişilebilir ad için: ekranda hangi yazı varsa ad da o olmalı. */
  const telefon = !useGenisEkran('(min-width: 640px)');
  const [sira, setSira] = React.useState(0);
  const [durdu, setDurdu] = React.useState(false);

  React.useEffect(() => {
    if (adet < 2 || durdu || beklet) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const z = window.setTimeout(() => setSira((s) => (s + 1) % adet), ANASAYFA_PANO_ARALIGI);
    return () => window.clearTimeout(z);
  }, [adet, durdu, beklet, sira]);

  /*
    GÖRÜNMEYEN SLAYTLAR SONRADAN İNİYOR (22 Aralık 2026)

    Beş görsel birden isteniyordu; dördü (telefonda ~138 KB) ilk ekranda
    görünmüyor. Artık ilk slayt yüklenip tarayıcı boşa çıkınca, ya da
    kullanıcı panoya dokununca isteniyor. İlk görsel hiç gelmezse 3 saniye
    sonra yine isteniyor (otomatik geçiş 6 saniyede).

    BOŞ SLAYT YOK: `sira` istenen, `gorunen` ekrandaki slayt. İstenen
    slaytın görseli gelene kadar öncekinde kalınıyor. Hata da "geldi"
    sayılıyor; yoksa bozuk tek görsel panoyu kilitlerdi.
  */
  const [digerleri, setDigerleri] = React.useState(false);
  const [gelenler, setGelenler] = React.useState<ReadonlySet<number>>(() => new Set());
  const [gorunen, setGorunen] = React.useState(0);
  const geldi = React.useCallback(
    (i: number) => setGelenler((o) => (o.has(i) ? o : new Set(o).add(i))),
    [],
  );
  const ilkGeldi = gelenler.has(0);
  React.useEffect(() => {
    if (digerleri) return;
    const getir = () => setDigerleri(true);
    if (!ilkGeldi) {
      const z = window.setTimeout(getir, 3000);
      return () => window.clearTimeout(z);
    }
    /* Safari'de requestIdleCallback yok. */
    if (typeof window.requestIdleCallback === 'function') {
      const k = window.requestIdleCallback(getir, { timeout: 2000 });
      return () => window.cancelIdleCallback(k);
    }
    const z = window.setTimeout(getir, 300);
    return () => window.clearTimeout(z);
  }, [digerleri, ilkGeldi]);
  React.useEffect(() => {
    if (sira !== 0 && sira !== TESVIK) setDigerleri(true);
    if (sira === TESVIK || gelenler.has(sira)) setGorunen(sira);
  }, [sira, gelenler, TESVIK]);
  /*
    Karar gelince öne geçiyor; kullanıcı panoya dokunduysa ya da ilk afiş
    çoktan döndüyse yerinden edilmiyor, sırası gelince görünüyor. Teşvik
    kalkınca (ilk paylaşım yapıldı) ilk afişe dönülüyor.
  */
  const dokunuldu = React.useRef(false);
  React.useLayoutEffect(() => {
    if (tesvikVar) setSira((s) => (s === 0 && !dokunuldu.current ? TESVIK : s));
    else {
      setSira((s) => (s === TESVIK ? 0 : s));
      setGorunen((s) => (s === TESVIK ? 0 : s));
    }
  }, [tesvikVar, TESVIK]);
  const no = (i: number) => (tesvikVar ? (i + 1) % adet : i) + 1;

  const git = (yeni: number) => {
    dokunuldu.current = true;
    setSira(((yeni % adet) + adet) % adet);
  };
  const kaydirma = usePanoKaydirma((yon) => {
    dokunuldu.current = true;
    setSira((s) => (((s + yon) % adet) + adet) % adet);
  });

  return (
    <div className="group/pano relative">
    <section
      aria-roledescription="carousel"
      aria-label="StajımVar'da neler var"
      data-testid="anasayfa-panosu"
      onMouseEnter={() => setDurdu(true)}
      onMouseLeave={() => setDurdu(false)}
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches?.(':focus-visible')) setDurdu(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDurdu(false);
      }}
      /*
        TABLETTE 20:7 (21 Aralık 2026, kullanıcı isteği: biraz daha yüksek).
        Görsellerde yazı ve düğmeler basılı; 1000 px genişlikteki dosyalarda
        kenara en yakın içerik pano-topluluk'un sağdaki kartları (~974 px).
        20:7 object-cover ile her yandan ~24 px kırpıyor, bu sığan en uzun
        oran; daha uzunu basılı metni kesiyor. lg'de 3:1 değişmedi.
      */
      onTouchStart={() => setDigerleri(true)}
      /* Koyu zemin yuvarlak köşelerden açık afişin çevresine sızıyordu (ince koyu çizgi). */
      style={gorunen === TESVIK ? { backgroundColor: '#edf3ff' } : undefined}
      {...kaydirma}
      className="relative aspect-[20/7] w-full touch-pan-y overflow-hidden rounded-2xl bg-blue-900 shadow-sm lg:aspect-[3/1] max-sm:aspect-auto max-sm:h-[188px] max-sm:bg-[#10203f]"
    >
      {liste.map((b, i) => {
        const gorunur = i === gorunen;
        /* Adresler ön render'ın `preload`uyla ortak (lib/lcp-gorselleri). */
        const g = panoGorseli(b.id);
        return (
          <a
            key={b.id}
            href={b.href}
            onClick={tik(b.href)}
            aria-hidden={!gorunur}
            tabIndex={gorunur ? 0 : -1}
            aria-roledescription="slide"
            aria-label={`${no(i)} / ${adet}: ${telefon ? `${b.telBaslik}. ${b.telDugme}` : b.alt}`}
            /* Telefonda zemin slaytta da: geçişte alttaki afişin yazısı görünmesin. */
            className={`absolute inset-0 block max-sm:bg-[#10203f] transition-opacity duration-700 ease-out outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
              gorunur ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {(i === 0 || digerleri) && <picture className={PANO_TEL.gorsel}>
              <source media={PANO_TEL_MEDYA} type="image/avif" srcSet={g.telAvif} />
              <source media={PANO_TEL_MEDYA} srcSet={g.telWebp} />
              <source type="image/avif" srcSet={g.avifSrcset} sizes={PANO_BOYUTLARI} />
              <img
                src={g.webpSrc}
                srcSet={g.webpSrcset}
                sizes={PANO_BOYUTLARI}
                alt={b.alt}
                width={2000}
                height={667}
                /* Zamanını `digerleri` belirliyor; `lazy` olsaydı gizli katman boş kalabiliyordu. */
                loading="eager"
                fetchPriority={i === 0 ? 'high' : 'low'}
                /* İlk görsel ön render'da zaten ekranda; `async` olsaydı devralırken bir kare boş kalırdı. */
                decoding={i === 0 ? 'sync' : 'async'}
                onLoad={() => geldi(i)}
                onError={() => geldi(i)}
                className={`h-full w-full object-cover ${PANO_TEL.img}`}
              />
            </picture>}
            <PanoTelefonYazisi banner={b} />
          </a>
        );
      })}
      {onYaptiginiPaylas && (
        <OkuldaYaptiklarinSlayti gorunur={gorunen === TESVIK} etiket={`1 / ${adet}`} onPaylas={onYaptiginiPaylas} />
      )}
      {/*
        OKLAR İSTENİNCE (27 Aralık 2026): görselin üstünde sürekli durmuyor;
        fare panoya gelince ya da panoda klavye odağı varken görünüyor.
        Yalnız `opacity`: düğmeler sekme sırasında kalıyor. Gizliyken tıklama
        almıyor; yoksa dokunmatik tablette görünmeyen ok banner'ın
        bağlantısını örterdi (orada kaydırma ve noktalar var).
      */}
      <button
        type="button"
        onClick={() => git(sira - 1)}
        aria-label="Önceki banner"
        className={`absolute left-3 top-1/2 hidden h-9 w-9 sm:grid -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-blue-700 shadow-md transition hover:bg-white ${OK_GORUNURLUGU}`}
      >
        <ChevronLeft aria-hidden className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => git(sira + 1)}
        aria-label="Sonraki banner"
        className={`absolute right-3 top-1/2 hidden h-9 w-9 sm:grid -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-blue-700 shadow-md transition hover:bg-white ${OK_GORUNURLUGU}`}
      >
        <ChevronRight aria-hidden className="h-5 w-5" />
      </button>
    </section>
      {/*
        NOKTALAR HER EKRANDA AFİŞİN İÇİNDE (28 Aralık 2026, kullanıcı isteği):
        telefonda altta duruyor, arama kutusunun üstünde boşluk açıyordu.
        Afişin yazısı alttan 34 px pay bırakıyor; düğmeye binmiyor.
      */}
      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 justify-center gap-1 rounded-full bg-black/20 px-1.5">
        {(tesvikVar ? [TESVIK, ...liste.keys()] : [...liste.keys()]).map((i) => (
          <button
            key={liste[i]?.id ?? 'okulda'}
            type="button"
            onClick={() => git(i)}
            aria-label={`${no(i)}. banner`}
            aria-current={i === sira ? 'true' : undefined}
            className="grid h-6 w-6 cursor-pointer place-items-center"
          >
            <span className={`block h-2 rounded-full transition-all ${i === sira ? 'w-5 bg-white' : 'w-2 bg-white/60'}`} />
          </button>
        ))}
      </div>
    </div>
  );
};
