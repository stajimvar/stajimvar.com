/**
 * İLK İLAN SAYFASI — SALT OKUNUR (mobil B2c, 12 Aralık 2026)
 *
 * Web'le aynı RPC (get_published_listings_catalog_v3) ve aynı yanıt
 * doğrulaması (ortak kapı). Yazma isteği yok. Satırdan yalnız üç görüntü
 * alanı okunuyor; kurallar web'in toInternshipListing'iyle aynı:
 *   başlık = title · şirket = companies.name, yoksa "Bilinmeyen Şirket" ·
 *   şehir = city, yoksa boş.
 * (Web dönüştürücüsü Hermes'te çöken bir modülü içe aktardığı için alınmadı.)
 *
 * · Katalog kaç ilan döndürürse o kadar gösterilir (24'ten az olabilir);
 *   sayı ya da içerik uydurulmaz.
 * · 15 sn içinde yanıt gelmezse istek "zaman aşımı" sayılır. Geç gelen
 *   eski yanıt yok sayılır; yeniden denemenin sonucunu EZEMEZ (sıra
 *   numarası + yarış).
 * · Ham hata metni kullanıcıya gösterilmez; yalnız hata türü döner.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { requestPublishedListingsCatalog } from '../ortak/ortak';

export const ZAMAN_ASIMI_MS = 15000;

export type IlanOzeti = { id: string; baslik: string; sirket: string; sehir: string };
/** Web'deki yedek ad (src/lib/queries/mappers.ts · toInternshipListing) ile aynı. */
export const BILINMEYEN_SIRKET = 'Bilinmeyen Şirket';

type KatalogSatiri = { id?: unknown; title?: unknown; city?: unknown; companies?: { name?: unknown } | null };

/** Katalog satırından görüntü alanları (web kurallarıyla aynı). */
export function ilanOzeti(satir: KatalogSatiri): IlanOzeti {
  const ad = satir.companies?.name;
  return {
    id: String(satir.id ?? ''),
    baslik: typeof satir.title === 'string' ? satir.title : '',
    sirket: typeof ad === 'string' ? ad : BILINMEYEN_SIRKET,
    sehir: typeof satir.city === 'string' ? satir.city : '',
  };
}

export type KatalogHataTuru = 'baglanti' | 'zaman-asimi' | 'sunucu';
export type YuklemeSonucu =
  | { durum: 'veri'; ilanlar: IlanOzeti[] }
  | { durum: 'hata'; tur: KatalogHataTuru };

class ZamanAsimi extends Error {}

/** Hata türü: ağ, zaman aşımı ya da sunucu (geçersiz yanıt dahil). */
export function hataTuru(hata: unknown): KatalogHataTuru {
  if (hata instanceof ZamanAsimi) return 'zaman-asimi';
  const metin = hata instanceof Error ? hata.message : String(hata ?? '');
  if (/network request failed|failed to fetch|fetch failed|network error|networkerror|ağ hatası/i.test(metin)) return 'baglanti';
  return 'sunucu';
}

/** Canlı katalogdan ilk sayfa; dönen satırların TAMAMI, yalnız görüntü alanları. */
export async function ilkIlanSayfasi(istemci: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<IlanOzeti[]> {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
  });
  try {
    const yanit = await Promise.race([requestPublishedListingsCatalog(istemci, { country: 'all' }), zaman]);
    return (yanit.listings as KatalogSatiri[]).map(ilanOzeti);
  } finally {
    clearTimeout(zamanlayici);
  }
}

/**
 * Yükleme yöneticisi: sürmekte olan istek varken "Tekrar dene" yeni istek
 * açmaz (aynı sonucu bekler). Her istek bir sıra numarası alır; yalnız EN
 * SON isteğin sonucu döner, eskisi null döner (ekrana yazılmaz).
 */
export function ilanYukleyici(getir: () => Promise<IlanOzeti[]>) {
  let sira = 0;
  let suren: Promise<YuklemeSonucu | null> | null = null;
  return {
    yukle(): Promise<YuklemeSonucu | null> {
      if (suren) return suren;
      const benim = ++sira;
      const is = getir()
        .then((ilanlar): YuklemeSonucu => ({ durum: 'veri', ilanlar }))
        .catch((hata): YuklemeSonucu => ({ durum: 'hata', tur: hataTuru(hata) }))
        .then((sonuc) => {
          if (suren === is) suren = null;
          return benim === sira ? sonuc : null;
        });
      suren = is;
      return is;
    },
  };
}
