/**
 * REHBER VERİSİ — SALT OKUNUR (mobil B6-3)
 *
 * Kaynak web'in ürettiği tek dosya: https://stajimvar.com/mobil/rehber-veri.json
 * ({ surum, rehberler }; src/lib/rehber-mobil-verisi.mjs). Rehberler
 * veritabanında değil; tablo, RPC ya da oturum gerekmiyor, misafir de okur.
 *
 * · İşveren rehberleri (kategori 'isveren') öğrenci uygulamasında yok:
 *   süzgeç web'in kendi fonksiyonu (ogrenciRehberleri), kopya değil.
 * · Dosya ~1 MB; oturum boyunca modül içinde bellekte tutuluyor (yeni
 *   paket ya da disk önbelleği yok). Konu → liste → detay geçişleri yeni
 *   istek atmıyor; aşağı çekince zorla yeniden çekiliyor.
 * · Zaman aşımı ve hata türü ilan kataloğuyla aynı (ZAMAN_ASIMI_MS,
 *   hataTuru); ham hata metni ekrana çıkmıyor.
 * · Sıra JSON'un sırası: web de rehber merkezinde aynı diziyi süzüp
 *   olduğu gibi listeliyor (RehberMerkezi.tsx · konu sekmesi).
 */
import { EN_AZ_HARF, ogrenciRehberleri, rehberKapagi, sadelestir } from '../ortak/ortak';
import { SITE_ADRESI } from './ilan-bicimi';
import { ZAMAN_ASIMI_MS, ZamanAsimi } from './katalog';
import { govdeyiAyir, rehberBloklari } from './rehber-html';

export const REHBER_VERI_ADRESI = `${SITE_ADRESI}/mobil/rehber-veri.json`;

export type Kaynak = { etiket: string; adres: string; kurum: string | null; tur: string | null; destekledigi: string | null };
export type SonrakiAdim = { etiket: string; yol: string; aciklama: string | null };

export type Rehber = {
  slug: string;
  baslik: string;
  ozet: string;
  /** Web'de yalnız meta açıklaması; mobil detayda özetten farklıysa ikincil metin (B6-3 kararı), aramada da kullanılıyor. */
  aciklama: string;
  kategori: string;
  konu: string;
  /** YYYY-MM-DD ya da null; tarih uydurulmuyor. */
  guncelleme: string | null;
  hizliCevap: string | null;
  sss: Array<{ soru: string; cevap: string }>;
  kaynaklar: Kaynak[];
  dayanak: string | null;
  sonrakiAdim: SonrakiAdim | null;
  html: string;
};

/*
  KONULAR — `etiket` web'in src/data/rehberler.tsx KONULAR metni, `menu` ve
  sıra RehberMerkezi.tsx KATEGORI_MENUSU'nden (ikisi de TSX, mobile içe
  alınamıyor; rehber-kaynak testi birebir karşılaştırıyor).
  'isveren' konusu bilerek yok.
*/
export const REHBER_KONULARI = [
  { id: 'staj', etiket: 'Staj', menu: 'Staj' },
  { id: 'cv', etiket: 'CV ve başvuru', menu: 'CV ve Mülakat' },
  { id: 'burs', etiket: 'Burs ve KYK', menu: 'Burs ve KYK' },
  { id: 'yurtdisi', etiket: 'Yurtdışı', menu: 'Yurt Dışı' },
  { id: 'universite', etiket: 'Üniversite hayatı', menu: 'Üniversite Hayatı' },
  { id: 'yurt', etiket: 'Yurt ve barınma', menu: 'Yurt ve Barınma' },
  { id: 'kariyer', etiket: 'İlk iş ve kariyer', menu: 'İlk İş ve Kariyer' },
] as const;

/** Web merkezinin açılış konusu. */
export const VARSAYILAN_KONU = 'staj';

/** Kapak: web'in aynı fotoğrafı, WebP (AVIF eski Android sürümlerinde açılmıyor). */
export const rehberKapakAdresi = (slug: string) => `${SITE_ADRESI}${rehberKapagi(slug, 'webp')}`;

const sureler = new WeakMap<Rehber, number>();
const kelimeler = (d: unknown): number =>
  typeof d === 'string'
    ? d.split(/\s+/).filter(Boolean).length
    : Array.isArray(d)
      ? d.reduce((t: number, x) => t + kelimeler(x), 0)
      : d && typeof d === 'object'
        ? Object.entries(d).reduce((t, [ad, x]) => t + (METIN_DEGIL.has(ad) ? 0 : kelimeler(x)), 0)
        : 0;
const METIN_DEGIL = new Set(['tur', 'adres', 'yol', 'alt', 'numara']);

/** Web rehberOkumaDakika: gövdenin kelimesi / 200, en az 1; bölüm fotoğrafı yazıları sayılmaz. */
export function okumaDakika(r: Rehber): number {
  let dk = sureler.get(r);
  if (dk === undefined) {
    dk = Math.max(1, Math.round(kelimeler(govdeyiAyir(rehberBloklari(r.html)).govde) / 200));
    sureler.set(r, dk);
  }
  return dk;
}

export type RehberKonusu = (typeof REHBER_KONULARI)[number];

export function konuBul(id: unknown): RehberKonusu | null {
  return REHBER_KONULARI.find((k) => k.id === id) ?? null;
}

const metin = (d: unknown) => (typeof d === 'string' ? d : '');
const metinVeyaNull = (d: unknown) => (typeof d === 'string' && d.trim() ? d : null);

/** Ham JSON kaydı → Rehber; zorunlu alanı (slug, başlık, konu) olmayan kayıt null. */
function rehbere(k: any): Rehber | null {
  if (!k || typeof k !== 'object') return null;
  if (typeof k.slug !== 'string' || !k.slug || typeof k.baslik !== 'string' || typeof k.konu !== 'string') return null;
  const sss = Array.isArray(k.sss) ? k.sss.filter((s: any) => typeof s?.soru === 'string' && typeof s?.cevap === 'string') : [];
  const kaynaklar: Kaynak[] = (Array.isArray(k.kaynaklar) ? k.kaynaklar : [])
    .filter((x: any) => typeof x?.etiket === 'string' && typeof x?.adres === 'string')
    .map((x: any) => ({
      etiket: x.etiket,
      adres: x.adres,
      kurum: metinVeyaNull(x.kurum),
      tur: metinVeyaNull(x.tur),
      destekledigi: metinVeyaNull(x.destekledigi),
    }));
  const s = k.sonrakiAdim;
  const sonrakiAdim =
    s && typeof s.etiket === 'string' && typeof s.yol === 'string' ? { etiket: s.etiket, yol: s.yol, aciklama: metinVeyaNull(s.aciklama) } : null;
  return {
    slug: k.slug,
    baslik: k.baslik,
    ozet: metin(k.ozet),
    aciklama: metin(k.aciklama),
    kategori: metin(k.kategori),
    konu: k.konu,
    guncelleme: metinVeyaNull(k.guncelleme),
    hizliCevap: metinVeyaNull(k.hizliCevap),
    sss,
    kaynaklar,
    dayanak: metinVeyaNull(k.dayanak),
    sonrakiAdim,
    html: metin(k.html),
  };
}

/** Yanıt gövdesi → öğrenci rehberleri; biçim bozuksa hata (hataTuru → 'sunucu'). */
export function rehberVerisi(govde: unknown): { surum: string; rehberler: Rehber[] } {
  const g = govde as { surum?: unknown; rehberler?: unknown } | null;
  if (!g || typeof g !== 'object' || !Array.isArray(g.rehberler)) throw new Error('rehber verisi geçersiz');
  const hepsi = g.rehberler.map(rehbere).filter((r): r is Rehber => r !== null);
  return { surum: typeof g.surum === 'string' ? g.surum : '', rehberler: ogrenciRehberleri(hepsi) };
}

type Getir = (adres: string, secenek: { signal: AbortSignal; headers: Record<string, string> }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

let bellek: { surum: string; rehberler: Rehber[] } | null = null;
let yolda: Promise<Rehber[]> | null = null;

/**
 * Öğrenci rehberleri. Bellekte varsa istek atmaz; `zorla` (aşağı çek)
 * her zaman yeniden çeker. Zorla yenileme düşerse eski bellek korunur;
 * aynı sürüm gelirse dizi değişmez (ekran gereksiz yeniden çizilmez).
 */
export function rehberleriOku(secenek: { zorla?: boolean; getir?: Getir; sure?: number } = {}): Promise<Rehber[]> {
  const { zorla = false, getir = fetch as unknown as Getir, sure = ZAMAN_ASIMI_MS } = secenek;
  if (!zorla && bellek) return Promise.resolve(bellek.rehberler);
  if (!zorla && yolda) return yolda;
  const istek = cek(getir, sure).finally(() => {
    if (yolda === istek) yolda = null;
  });
  yolda = istek;
  return istek;
}

async function cek(getir: Getir, sure: number): Promise<Rehber[]> {
  const durdur = new AbortController();
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => {
      durdur.abort();
      reddet(new ZamanAsimi('zaman-asimi'));
    }, sure);
  });
  try {
    const veri = await Promise.race([
      (async () => {
        const yanit = await getir(REHBER_VERI_ADRESI, { signal: durdur.signal, headers: { Accept: 'application/json' } });
        if (!yanit.ok) throw new Error(`rehber verisi alınamadı (${yanit.status})`);
        return rehberVerisi(await yanit.json());
      })(),
      zaman,
    ]);
    if (!bellek || bellek.surum !== veri.surum || !veri.surum) bellek = veri;
    return bellek.rehberler;
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Bellekteki liste (detay ekranı iç bağlantı denetimi için); yoksa null. */
export function bellektekiRehberler(): Rehber[] | null {
  return bellek?.rehberler ?? null;
}

/** Yalnız testler: bellek ve yoldaki istek sıfırlanır. */
export function rehberBelleginiBosalt() {
  bellek = null;
  yolda = null;
}

/** Dolu konular, web menü sırasıyla ve rehber sayısıyla. Rehberi olmayan konu yok. */
export function konuSayilari(rehberler: Rehber[]): Array<RehberKonusu & { adet: number }> {
  return REHBER_KONULARI.map((k) => ({ ...k, adet: rehberler.filter((r) => r.konu === k.id).length })).filter((k) => k.adet > 0);
}

export function konuRehberleri(rehberler: Rehber[], konu: string): Rehber[] {
  return rehberler.filter((r) => r.konu === konu);
}

export function rehberBul(rehberler: Rehber[], slug: unknown): Rehber | null {
  return typeof slug === 'string' ? rehberler.find((r) => r.slug === slug) ?? null : null;
}

/* Kısa cevaptaki `[metin](/adres)` yazımının adresi aranmasın; görünen metin aransın. */
const gorunen = (s: string | null) => (s ?? '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/**
 * Web'in rehber araması (rehber-arama.mjs · birlesikArama): aynı Türkçe
 * katlama (sadelestir), aynı en az harf (EN_AZ_HARF), sorgu bütün olarak
 * aranıyor. Alanlar başlık, özet, açıklama ve kısa cevap. Kısa sorguda
 * boş dizi; ekran "en az 2 harf" der.
 */
export function rehberAra(rehberler: Rehber[], sorgu: string): Rehber[] {
  const terim = sadelestir(String(sorgu ?? '').trim());
  if (terim.length < EN_AZ_HARF) return [];
  return rehberler.filter((r) => sadelestir([r.baslik, r.ozet, r.aciklama, gorunen(r.hizliCevap)].filter(Boolean).join(' ')).includes(terim));
}

export function aramaYeterliMi(sorgu: string): boolean {
  return sadelestir(String(sorgu ?? '').trim()).length >= EN_AZ_HARF;
}
