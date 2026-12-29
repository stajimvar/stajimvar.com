import * as React from 'react';
import { OnRenderYedegi, onRenderKopyasiKullanilabilir } from './onrender-yedek.tsx';
import { parcaYuklemeHatasiMi } from './parca-hatasi-tanima.mjs';
import { YENILEME_BEKLIYOR, tazeYenile } from './gecikmeli';

export { parcaYuklemeHatasiMi };

/**
 * PARÇA HATASI SINIRI — gecikmeli parça yüklenemeyince sayfa boşalmasın
 * (17 Ekim 2026)
 *
 * SORUN (canlıda yeniden üretildi, 16 Ekim 2026)
 * ----------------------------------------------
 * Rehber, bölüm, ilan, fırsat ve staj ilanları gövdeleri `React.lazy` ile
 * gecikmeli parça. Bir dağıtım parçanın adını değiştirince elde kalan eski
 * HTML (ya da tarayıcının önbelleklediği eski ana paket) artık olmayan bir
 * parçayı istiyor; dinamik import reddediliyor. Hata sınırı olmadığı için
 * React bütün kökü kaldırıyordu: `/rehber/burs-cakisma` 16.974 karakter
 * metinden 0'a, H1'siz boş bir sayfaya düştü — ham HTML içeriği tam
 * taşıdığı hâlde.
 *
 * ÇÖZÜM
 * -----
 * Yalnız PARÇA YÜKLEME hatası yakalanıyor:
 *   1. Ön render kopyası (`OnRenderYedegi`, React'ten önce alınan `#root`)
 *      kalıcı olarak gösteriliyor: gerçek içerik ekranda kalıyor.
 *   2. index.html'deki tek seferlik varlık kurtarması
 *      (`window.svVarlikKurtar`) çağrılıyor: sayfa BİR KEZ `?sv=` ile taze
 *      HTML'le yenileniyor. Bayrak sessionStorage'da ve index.html'in
 *      kendi dinleyicileriyle ORTAK: aynı hata iki kez yenileme başlatmıyor.
 *   3. Hata konsola yazılıyor.
 *
 * GERÇEK UYGULAMA HATASI GİZLENMİYOR: parça hatası olmayan bir hata
 * yeniden fırlatılıyor; davranış bu sınır yokken olduğu gibi kalıyor.
 */

declare global {
  interface Window {
    /** Yenileme başladıysa `true`; bir dakika içinde ikinci kez başlamıyor. */
    svVarlikKurtar?: () => boolean;
  }
}

type Durum = { hata: unknown };

const YENILE_DUGMESI =
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

/** `yol`: üst menüyle başka sayfaya geçilince mesaj kalkıyor. */
export class ParcaHatasiSiniri extends React.Component<{ children: React.ReactNode; yol?: string }, Durum> {
  state: Durum = { hata: null };

  static getDerivedStateFromError(hata: unknown): Durum {
    return { hata };
  }

  componentDidUpdate(onceki: { yol?: string }) {
    if (this.state.hata && onceki.yol !== this.props.yol) this.setState({ hata: null });
  }

  componentDidCatch(hata: unknown) {
    if (!parcaYuklemeHatasiMi(hata)) return;
    console.error('[parca-hatasi] gecikmeli parça yüklenemedi; ön render kopyası gösteriliyor', hata);
    /* Beklendi, gelmedi ve bu adresin ön render metni yok: yenilemek aynı yere getirir. */
    if ((hata as { svYenileme?: boolean }).svYenileme === false) return;
    try {
      window.svVarlikKurtar?.();
    } catch {
      /* Kurtarma çalışmazsa kopya ekranda kalıyor. */
    }
  }

  render() {
    const { hata } = this.state;
    if (!hata) return this.props.children;
    /* Parça hatası değilse eski davranış: hata yukarı çıkıyor. */
    if (!parcaYuklemeHatasiMi(hata)) throw hata;
    if (onRenderKopyasiKullanilabilir()) return <OnRenderYedegi kalici />;
    /* Kopya yok: boş ekran yerine kısa mesaj; yenileme kullanıcının elinde. */
    return (
      <div role="alert" className="mx-auto w-full max-w-xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-gray-900">Sayfa yüklenemedi. Yenileyip tekrar dene.</p>
        <button type="button" onClick={tazeYenile} className={`${YENILE_DUGMESI} mt-4`}>
          Yenile
        </button>
      </div>
    );
  }
}

const SayfaIskeleti = () => (
  <div role="status" className="mx-auto min-h-screen w-full max-w-3xl space-y-4 px-4 py-6">
    <span className="sr-only">Yükleniyor…</span>
    <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
    <div className="h-28 animate-pulse rounded-2xl bg-gray-100" />
    <div className="h-28 animate-pulse rounded-2xl bg-gray-100" />
  </div>
);

/**
 * İÇERİK BEKLERKEN ÜST MENÜ YERİNDE
 *
 * Gecikmeli ekranların çoğu kendi `Suspense` sınırı olmadan çiziliyordu;
 * bekleme kökteki sınıra çıkıyor, menü dahil bütün sayfa boşalıyordu. Ön
 * render edilmiş açılışta sınır YOK: orada bekleyen, sayfanın kendi kopyası
 * (main.tsx) ve menüsü zaten içinde.
 */
export function SayfaBekleme({ yol, children }: { yol: string; children: React.ReactNode }) {
  if (onRenderKopyasiKullanilabilir()) return <>{children}</>;
  return (
    <ParcaHatasiSiniri yol={yol}>
      <React.Suspense fallback={<SayfaIskeleti />}>{children}</React.Suspense>
    </ParcaHatasiSiniri>
  );
}

/** Yazılmış metin ekrandayken yenileme kullanıcıya bırakılıyor (lib/gecikmeli). */
export function YenilemeCubugu() {
  const [acik, setAcik] = React.useState(false);
  React.useEffect(() => {
    const ac = () => setAcik(true);
    window.addEventListener(YENILEME_BEKLIYOR, ac);
    return () => window.removeEventListener(YENILEME_BEKLIYOR, ac);
  }, []);
  if (!acik) return null;
  return (
    <div role="alert" className="fixed inset-x-3 bottom-24 z-[70] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 pl-4 shadow-lg lg:bottom-6">
      <p className="min-w-0 flex-1 text-sm text-gray-800">Bu bölüm yüklenemedi. Yazdığını kaydedip sayfayı yenile.</p>
      <button type="button" onClick={tazeYenile} className={YENILE_DUGMESI}>
        Yenile
      </button>
    </div>
  );
}
