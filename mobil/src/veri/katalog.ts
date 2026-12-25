/**
 * İLAN KATALOĞU — SALT OKUNUR (mobil B2c, 12 Aralık 2026)
 *
 * Web'le aynı RPC (get_published_listings_catalog_v3) ve aynı yanıt
 * doğrulaması (ortak kapı). Yazma isteği yok. Satırdan yalnız görüntü
 * alanları okunuyor; temel kurallar web'in toInternshipListing'iyle aynı:
 *   başlık = title · şirket = companies.name, yoksa "Bilinmeyen Şirket" ·
 *   şehir = city, yoksa boş.
 * (Web dönüştürücüsü Hermes'te çöken bir modülü içe aktardığı için alınmadı.)
 * Kart etiketleri (konum, çalışma şekli, ücret, son başvuru, tür, logo)
 * ilan-bicimi.ts'te; boş alan etiket üretmez.
 *
 * · Kapsam yalnız RPC'nin gerçekten desteklediği değerler: 'all', 'TR',
 *   'remote' (sunucu work_type='Remote' süzüyor). Uydurma süzgeç yok.
 * · Sayfalama sunucunun imleciyle (nextCursor) ve ilk sayfanın anlık
 *   görüntüsüyle (snapshot): sonraki sayfalar aynı kümeden gelir.
 * · Katalog kaç ilan döndürürse o kadar gösterilir; sayı uydurulmaz.
 * · 15 sn içinde yanıt gelmezse istek "zaman aşımı" sayılır. Geç gelen
 *   eski yanıt yok sayılır; yeniden denemenin sonucunu EZEMEZ (sıra
 *   numarası + yarış).
 * · Ham hata metni kullanıcıya gösterilmez; yalnız hata türü döner.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  aramaEslesiyorMu,
  filtreleriDogrula,
  ilaniNormalize,
  requestPublishedListingsCatalog,
  toInternshipListing,
  type InternshipListing,
} from '../ortak/ortak';
import { calismaSekli, damgaIso, konumEtiketi, logoAdresi, tipEtiketi } from './ilan-bicimi';
import { LISTING_COLUMNS } from '../ortak/ortak';

export const ZAMAN_ASIMI_MS = 15000;

export type IlanOzeti = {
  id: string;
  baslik: string;
  sirket: string;
  sehir: string;
  logo: string | null;
  konum: string;
  calisma: 'Hibrit' | 'Uzaktan' | null;
  ucretli: boolean;
  sonBasvuru: string | null;
  /** Kaynaktaki yayın tarihi; yoksa siteye eklenme (web mappers: posted_at ?? created_at). */
  yayin: string | null;
  /** true: tarih kaynaktan (posted_at); false: eklenme tarihi — arayüz "yayın" demez. */
  yayinDogrulandi: boolean;
  tip: string | null;
  /** Web'in ilan nesnesi (toInternshipListing): kart etiketi, uyum, sıralama ve bölge kuralları bunu okuyor. */
  ham: InternshipListing;
  /** Web'in arama kuralları için kanonik kayıt (toInternshipListing → ilaniNormalize). */
  aranabilir: unknown;
};
/** Web'deki yedek ad (src/lib/queries/mappers.ts · toInternshipListing) ile aynı. */
export const BILINMEYEN_SIRKET = 'Bilinmeyen Şirket';

export type KatalogSatiri = {
  id?: unknown; title?: unknown; city?: unknown; il?: unknown; country_code?: unknown;
  work_type?: unknown; uzaktan?: unknown; is_paid?: unknown; application_deadline?: unknown;
  posted_at?: unknown; created_at?: unknown; ilan_tipi?: unknown;
  companies?: { name?: unknown; logo_url?: unknown } | null;
};

const metinVeyaNull = (d: unknown) => (typeof d === 'string' && d.trim() ? d : null);

/* Hermes mikro saniyeli damgayı okuyamayabiliyor (ilan-bicimi · trGunu); web kuralları `new Date(postedAt)` diyor. */
function webIlani(satir: KatalogSatiri): InternshipListing {
  const ilan = toInternshipListing(satir as Parameters<typeof toInternshipListing>[0]);
  const ms = Date.parse(damgaIso(ilan.postedAt));
  return Number.isNaN(ms) ? ilan : { ...ilan, postedAt: new Date(ms).toISOString() };
}

/** Katalog satırından görüntü alanları (web kurallarıyla aynı). */
export function ilanOzeti(satir: KatalogSatiri): IlanOzeti {
  const ad = satir.companies?.name;
  const ham = webIlani(satir);
  return {
    id: String(satir.id ?? ''),
    baslik: typeof satir.title === 'string' ? satir.title : '',
    sirket: typeof ad === 'string' ? ad : BILINMEYEN_SIRKET,
    sehir: typeof satir.city === 'string' ? satir.city : '',
    logo: logoAdresi(satir.companies?.logo_url),
    konum: konumEtiketi(satir),
    calisma: calismaSekli(satir),
    ucretli: satir.is_paid === true,
    sonBasvuru: metinVeyaNull(satir.application_deadline),
    yayin: metinVeyaNull(satir.posted_at) ?? metinVeyaNull(satir.created_at),
    yayinDogrulandi: metinVeyaNull(satir.posted_at) !== null,
    tip: tipEtiketi(satir.ilan_tipi),
    ham,
    aranabilir: ilaniNormalize(ham),
  };
}

/**
 * Arama (mobil B3b): web'le aynı kurallar (Türkçe İ/ı katlama, şirket
 * takma adları, kelime kelime eşleşme). Boş sorgu listeyi olduğu gibi döndürür.
 */
export function aramaSonuclari(ilanlar: IlanOzeti[], sorgu: string): IlanOzeti[] {
  const filtre = filtreleriDogrula({ q: sorgu });
  if (!filtre.q) return ilanlar;
  return ilanlar.filter((i) => aramaEslesiyorMu(i.aranabilir, filtre));
}

export type Kapsam = 'all' | 'TR' | 'remote';

export type Imlec = { value: string; id: string };
export type KatalogSayfasi = {
  ilanlar: IlanOzeti[];
  toplam: number;
  sirketToplam: number;
  sehirToplam: number;
  /** Ülke dağılımı (sunucu sayıyor; kapsam süzgecinden sonra). */
  ulkeler: Array<{ code: string; count: number }>;
  dahaVar: boolean;
  imlec: Imlec | null;
  anlik: string | null;
};

export type KatalogHataTuru = 'baglanti' | 'zaman-asimi' | 'sunucu';
export type YuklemeSonucu<T> = { durum: 'veri'; veri: T } | { durum: 'hata'; tur: KatalogHataTuru };

/* Rehber verisi (rehber.ts) de aynı türü fırlatıyor; hataTuru tek yerde kalıyor. */
export class ZamanAsimi extends Error {}

/** Hata türü: ağ, zaman aşımı ya da sunucu (geçersiz yanıt dahil). */
export function hataTuru(hata: unknown): KatalogHataTuru {
  if (hata instanceof ZamanAsimi) return 'zaman-asimi';
  const metin = hata instanceof Error ? hata.message : String(hata ?? '');
  if (/network request failed|failed to fetch|fetch failed|network error|networkerror|ağ hatası/i.test(metin)) return 'baglanti';
  return 'sunucu';
}

const sayi = (d: unknown) => (typeof d === 'number' && Number.isFinite(d) ? d : 0);

/*
  İLAN AYRINTISI (mobil B3c): katalogdan gelen ham satırlar kimliğe göre
  bellekte tutulur; karttan açılan ayrıntı ekranı yeni istek atmaz.
  Doğrudan bağlantıyla açılışta tek satır, web'in sütun listesiyle okunur.
*/
const satirlar = new Map<string, KatalogSatiri>();

export function bellektekiSatir(id: string): KatalogSatiri | null {
  return satirlar.get(id) ?? null;
}

/** Yayındaki tek ilan (salt okuma); yoksa null. */
export async function tekIlanSatiri(istemci: SupabaseClient, id: string, sure = ZAMAN_ASIMI_MS): Promise<KatalogSatiri | null> {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
  });
  try {
    const sorgu = istemci
      .from('listings')
      .select(`${LISTING_COLUMNS}, companies ( name, logo_url )`)
      .eq('status', 'published')
      .eq('id', id)
      .maybeSingle();
    const { data, error } = await Promise.race([sorgu, zaman]);
    if (error) throw new Error(error.message);
    if (data) satirlar.set(id, data as KatalogSatiri);
    return (data as KatalogSatiri | null) ?? null;
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Canlı katalogdan bir sayfa; dönen satırların TAMAMI, yalnız görüntü alanları. */
export async function katalogSayfasi(
  istemci: SupabaseClient,
  secenek: { kapsam?: Kapsam; imlec?: Imlec | null; anlik?: string | null } = {},
  sure = ZAMAN_ASIMI_MS,
): Promise<KatalogSayfasi> {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
  });
  try {
    const yanit = await Promise.race([
      requestPublishedListingsCatalog(istemci, {
        country: secenek.kapsam ?? 'all',
        cursor: secenek.imlec ?? null,
        snapshot: secenek.anlik ?? null,
      }),
      zaman,
    ]);
    const ulkeler = Array.isArray(yanit.facets?.countries) ? yanit.facets.countries : [];
    for (const satir of yanit.listings as KatalogSatiri[]) if (typeof satir.id === 'string') satirlar.set(satir.id, satir);
    return {
      ilanlar: (yanit.listings as KatalogSatiri[]).map(ilanOzeti),
      toplam: sayi(yanit.total),
      sirketToplam: sayi(yanit.companyTotal),
      sehirToplam: sayi(yanit.cityTotal),
      ulkeler: ulkeler.filter((u: { code?: unknown; count?: unknown }) => typeof u?.code === 'string' && typeof u?.count === 'number'),
      dahaVar: yanit.hasMore === true && Boolean(yanit.nextCursor),
      imlec: yanit.hasMore && yanit.nextCursor ? { value: yanit.nextCursor.value, id: yanit.nextCursor.id } : null,
      anlik: typeof yanit.snapshot === 'string' ? yanit.snapshot : null,
    };
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Geriye uyum: ilk sayfanın ilanları ('all'). */
export async function ilkIlanSayfasi(istemci: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<IlanOzeti[]> {
  return (await katalogSayfasi(istemci, {}, sure)).ilanlar;
}

/**
 * Yükleme yöneticisi: sürmekte olan istek varken "Tekrar dene" yeni istek
 * açmaz (aynı sonucu bekler). Her istek bir sıra numarası alır; yalnız EN
 * SON isteğin sonucu döner, eskisi null döner (ekrana yazılmaz).
 */
export function ilanYukleyici<T>(getir: () => Promise<T>) {
  let sira = 0;
  let suren: Promise<YuklemeSonucu<T> | null> | null = null;
  return {
    yukle(): Promise<YuklemeSonucu<T> | null> {
      if (suren) return suren;
      const benim = ++sira;
      const is = getir()
        .then((veri): YuklemeSonucu<T> => ({ durum: 'veri', veri }))
        .catch((hata): YuklemeSonucu<T> => ({ durum: 'hata', tur: hataTuru(hata) }))
        .then((sonuc) => {
          if (suren === is) suren = null;
          return benim === sira ? sonuc : null;
        });
      suren = is;
      return is;
    },
  };
}

/* ─────────────────────── İlan listesi durumu ─────────────────────── */

export type ListeDurumu =
  | { durum: 'yukleniyor'; kapsam: Kapsam }
  | { durum: 'hata'; kapsam: Kapsam; tur: KatalogHataTuru }
  | {
      durum: 'veri';
      kapsam: Kapsam;
      sayfa: Omit<KatalogSayfasi, 'ilanlar'>;
      ilanlar: IlanOzeti[];
      ekYukleniyor: boolean;
      ekHata: KatalogHataTuru | null;
      yenileniyor: boolean;
    };

type SayfaGetir = (s: { kapsam: Kapsam; imlec: Imlec | null; anlik: string | null }) => Promise<KatalogSayfasi>;

/**
 * İlanlar ekranının durum makinesi (ekrandan bağımsız, testli):
 *  · kapsam(k): listeyi baştan yükler; önceki kapsamın geç yanıtı yok sayılır.
 *  · dahaFazla(): imleçle sonraki sayfa; aynı anda tek istek; yinelenen
 *    kimlik eklenmez; hata listeyi silmez, altta "tekrar dene" olur.
 *  · yenile(): aşağı çekince ilk sayfayı yeniden alır; hata olursa eldeki
 *    liste korunur.
 *  · tumunuYukle(): arama için kalan sayfaları AYNI imleç ve anlık
 *    görüntüyle SIRAYLA çeker (paralel istek yok). Kapsam değişir,
 *    yenilenir ya da bir sayfa hata verirse durur; ekHata'dan sonra
 *    yeniden çağrılınca kaldığı yerden sürer.
 */
export function ilanListesi(getir: SayfaGetir, bildir: (d: ListeDurumu) => void, baslangic: Kapsam = 'all') {
  let sira = 0;
  let ekIstek: Promise<void> = Promise.resolve();
  let tumu: { sira: number; is: Promise<void> } | null = null;
  let durum: ListeDurumu = { durum: 'yukleniyor', kapsam: baslangic };
  const yaz = (d: ListeDurumu) => {
    durum = d;
    bildir(d);
  };

  const ilkSayfa = (kapsam: Kapsam, yenileme: boolean) => {
    const benim = ++sira;
    if (yenileme && durum.durum === 'veri' && durum.kapsam === kapsam) yaz({ ...durum, yenileniyor: true });
    else yaz({ durum: 'yukleniyor', kapsam });
    return getir({ kapsam, imlec: null, anlik: null }).then(
      ({ ilanlar, ...sayfa }) => {
        if (benim !== sira) return;
        yaz({ durum: 'veri', kapsam, sayfa, ilanlar, ekYukleniyor: false, ekHata: null, yenileniyor: false });
      },
      (hata) => {
        if (benim !== sira) return;
        if (yenileme && durum.durum === 'veri' && durum.kapsam === kapsam) yaz({ ...durum, yenileniyor: false });
        else yaz({ durum: 'hata', kapsam, tur: hataTuru(hata) });
      },
    );
  };

  const api = {
    durum: () => durum,
    kapsam: (k: Kapsam) => ilkSayfa(k, false),
    yenile: () => ilkSayfa(durum.kapsam, true),
    dahaFazla(): Promise<void> {
      const d = durum;
      /* Sürmekte olan ek sayfa isteği varsa yenisi açılmaz; aynı söz döner. */
      if (d.durum === 'veri' && d.ekYukleniyor) return ekIstek;
      if (d.durum !== 'veri' || d.yenileniyor || !d.sayfa.dahaVar || !d.sayfa.imlec) return Promise.resolve();
      const benim = sira;
      yaz({ ...d, ekYukleniyor: true, ekHata: null });
      ekIstek = getir({ kapsam: d.kapsam, imlec: d.sayfa.imlec, anlik: d.sayfa.anlik }).then(
        ({ ilanlar, ...sayfa }) => {
          if (benim !== sira || durum.durum !== 'veri') return;
          const gorulen = new Set(durum.ilanlar.map((i) => i.id));
          const yeni = ilanlar.filter((i) => !gorulen.has(i.id));
          yaz({
            ...durum,
            ilanlar: [...durum.ilanlar, ...yeni],
            sayfa: { ...durum.sayfa, dahaVar: sayfa.dahaVar, imlec: sayfa.imlec },
            ekYukleniyor: false,
            ekHata: null,
          });
        },
        (hata) => {
          if (benim !== sira || durum.durum !== 'veri') return;
          yaz({ ...durum, ekYukleniyor: false, ekHata: hataTuru(hata) });
        },
      );
      return ekIstek;
    },
    tumunuYukle(): Promise<void> {
      if (tumu && tumu.sira === sira) return tumu.is;
      const benim = sira;
      const devam = (): boolean =>
        benim === sira && durum.durum === 'veri' && durum.sayfa.dahaVar && !durum.ekHata && !durum.yenileniyor;
      const is = (async () => {
        if (durum.durum === 'veri' && durum.ekHata) yaz({ ...durum, ekHata: null });
        while (devam()) await api.dahaFazla();
      })().finally(() => {
        if (tumu?.is === is) tumu = null;
      });
      tumu = { sira: benim, is };
      return is;
    },
  };
  return api;
}
