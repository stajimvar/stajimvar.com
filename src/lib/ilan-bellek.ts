import type { InternshipListing } from '../types';

/**
 * İLAN BELLEĞİ — ilan sayfası beklemeden açılsın (23 Aralık 2026)
 *
 * SORUN
 * -----
 * Karta basınca sırayla üç bekleme vardı: sayfa parçası, ilan sorgusu, özet
 * sorgusu. Oysa kartın çizildiği katalog satırı ilanın hemen bütün
 * alanlarını (başlık, şirket, logo, konum, tarih, metin) zaten taşıyor.
 *
 * İKİ AYRI BİLGİ
 * --------------
 *   ön bilgi  katalog satırı. Sayfanın üst kısmı bununla hemen çiziliyor;
 *             StajımVar özeti ve ön eleme soruları onda YOK, sayfa bunu
 *             `tam: false` ile biliyor ve başvuruyu tam satırı beklemeden
 *             açmıyor.
 *   ayrıntı   tek ilan sorgusunun sonucu. TAZE_MS boyunca yeniden
 *             istenmiyor; sonrasında SAKLA_MS'ye kadar ekranda gösterilip
 *             arkada tazeleniyor.
 *
 * Yayından kalkmış ilan (`null`) ön bilgiyi de siliyor: kapanan ilanın eski
 * kartı ikinci kez açılmasın. Hata hiç saklanmıyor.
 */
export const TAZE_MS = 30_000;
export const SAKLA_MS = 10 * 60_000;
/* Uzun oturumda bellek büyümesin; en eski kayıt önce düşüyor. */
const EN_COK = 600;

type Ayrinti = { soz: Promise<InternshipListing | null>; zaman: number; ilan?: InternshipListing | null };

export const ilanOneki = (id: string) => id.slice(0, 8).toLowerCase();

export function ilanBellegiKur({
  getir,
  simdi = Date.now,
}: {
  getir: (onek: string) => Promise<InternshipListing | null>;
  simdi?: () => number;
}) {
  const onBilgiler = new Map<string, InternshipListing | null>();
  const ayrintilar = new Map<string, Ayrinti>();

  const buda = (harita: Map<string, unknown>) => {
    while (harita.size > EN_COK) harita.delete(harita.keys().next().value as string);
  };

  return {
    onBilgiYaz(ilanlar: readonly InternshipListing[]) {
      for (const ilan of ilanlar) {
        const onek = ilanOneki(ilan.id);
        const eski = onBilgiler.get(onek);
        /* İki ilan aynı öneki paylaşıyorsa hangisi olduğu bilinmiyor (sorgu da null dönüyor). */
        const cakisma = eski === null || (eski && eski.id !== ilan.id);
        onBilgiler.set(onek, cakisma ? null : ilan);
      }
      buda(onBilgiler);
    },

    /** Şu an elde olan; ağa çıkmıyor. */
    oku(onek: string): { ilan: InternshipListing; tam: boolean } | null {
      const a = ayrintilar.get(onek);
      if (a?.ilan && simdi() - a.zaman < SAKLA_MS) return { ilan: a.ilan, tam: true };
      const on = onBilgiler.get(onek);
      return on ? { ilan: on, tam: false } : null;
    },

    /** Tam satır. Taze ya da yolda olan istek paylaşılıyor. */
    ayrinti(onek: string): Promise<InternshipListing | null> {
      const eski = ayrintilar.get(onek);
      if (eski && simdi() - eski.zaman < TAZE_MS) return eski.soz;
      const kayit: Ayrinti = { zaman: simdi(), ilan: eski?.ilan, soz: getir(onek) };
      kayit.soz = kayit.soz.then(
        (ilan) => {
          kayit.ilan = ilan;
          kayit.zaman = simdi();
          if (!ilan) onBilgiler.delete(onek);
          return ilan;
        },
        (hata) => {
          if (ayrintilar.get(onek) === kayit) {
            /* Eldeki eski satır duruyor ama taze sayılmıyor: sıradaki açılış yeniden soruyor. */
            if (eski?.ilan) ayrintilar.set(onek, eski);
            else ayrintilar.delete(onek);
          }
          throw hata;
        },
      );
      ayrintilar.set(onek, kayit);
      buda(ayrintilar);
      return kayit.soz;
    },
  };
}

/* ------------------------------------------------------------ niyet */

/* Fareyi listenin üstünden geçirmek istek üretmesin; durup bakmak üretsin. */
export const FARE_BEKLEME_MS = 80;
/* Kaydırma da dokunuşla başlıyor: bu süre içinde parmak kayarsa istek yok. */
export const DOKUNMA_BEKLEME_MS = 60;
const KAYMA_PX = 8;
const AYNI_ANDA_EN_COK = 3;

/** Veri tasarrufu açık ya da bağlantı çok yavaşsa önden hiçbir şey indirilmiyor. */
export function ondenYuklemeSerbest(
  baglanti: { saveData?: boolean; effectiveType?: string } | undefined =
    typeof navigator === 'undefined'
      ? undefined
      : (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection,
): boolean {
  return !baglanti?.saveData && !/(^|-)2g$/.test(baglanti?.effectiveType ?? '');
}

/**
 * İlan bağlantısına basılacağı belli olunca (fareyle üstünde durma, basma,
 * kaymayan dokunuş) ayrıntıyı önden ister. Dinleyici belgede TEK: ilan
 * bağlantısı on ayrı bileşende çiziliyor, her birine ayrı kod eklenmiyor.
 *
 * Yalnız OKUMA yapıyor; huni ölçümü (lib/izleme) sayfada ve başvuru
 * tıklamasında çalıştığı için önden istek hiçbir sayacı artırmıyor.
 */
export function ilanNiyetiniDinle({
  kok,
  onekBul,
  getir,
  serbest = ondenYuklemeSerbest,
}: {
  kok: Document;
  onekBul: (yol: string) => string | null;
  getir: (onek: string) => Promise<unknown>;
  serbest?: () => boolean;
}): () => void {
  let sayac: ReturnType<typeof setTimeout> | undefined;
  let bekleyen: string | null = null;
  let basla: { x: number; y: number } | null = null;
  let yolda = 0;

  const vazgec = () => {
    clearTimeout(sayac);
    bekleyen = null;
    basla = null;
  };
  const iste = (onek: string) => {
    vazgec();
    if (yolda >= AYNI_ANDA_EN_COK || !serbest()) return;
    yolda++;
    getir(onek).catch(() => undefined).finally(() => { yolda--; });
  };
  const planla = (onek: string, ms: number) => {
    if (bekleyen === onek) return;
    vazgec();
    bekleyen = onek;
    sayac = setTimeout(() => iste(onek), ms);
  };
  const onek = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="/ilan/"]');
    return a ? onekBul((a.getAttribute('href') ?? '').split(/[?#]/)[0].slice('/ilan/'.length)) : null;
  };

  const ustunde = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const o = onek(e);
    if (o) planla(o, FARE_BEKLEME_MS);
    else vazgec();
  };
  const basti = (e: PointerEvent) => {
    const o = onek(e);
    if (!o) return;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) iste(o);
      return;
    }
    planla(o, DOKUNMA_BEKLEME_MS);
    basla = { x: e.clientX, y: e.clientY };
  };
  const kaydi = (e: PointerEvent) => {
    if (basla && Math.hypot(e.clientX - basla.x, e.clientY - basla.y) > KAYMA_PX) vazgec();
  };

  const secenek = { passive: true, capture: true } as const;
  kok.addEventListener('pointerover', ustunde, secenek);
  kok.addEventListener('pointerdown', basti, secenek);
  kok.addEventListener('pointermove', kaydi, secenek);
  /* Tarayıcı kaydırmaya başlayınca işaretçiyi iptal ediyor. */
  kok.addEventListener('pointercancel', vazgec, secenek);
  return () => {
    vazgec();
    kok.removeEventListener('pointerover', ustunde, secenek);
    kok.removeEventListener('pointerdown', basti, secenek);
    kok.removeEventListener('pointermove', kaydi, secenek);
    kok.removeEventListener('pointercancel', vazgec, secenek);
  };
}
