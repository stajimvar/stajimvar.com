/**
 * ANA SAYFA VERİSİ — SALT OKUNUR (mobil B2c, B5b ile sadeleşti; 12 Aralık 2026)
 *
 * Tek katalog RPC isteği ('all' kapsamı, İlanlar ile aynı kaynak):
 *   · toplam ilan / şirket / şehir: sunucunun total, companyTotal, cityTotal
 *   · Son ilanlar: ilk sayfanın ilk ilanları (sunucunun sırasıyla)
 * B5b'de Keşfet kutuları (Türkiye / Uzaktan) kalktı; onlar için açılan
 * ikinci 'remote' isteği ve ülke dağılımı okuması da gereksizleşti.
 * 0 olan sayı ekranda yazılmaz (Ana Sayfa kuralı); tahmin yok.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { katalogSayfasi, ZAMAN_ASIMI_MS, type IlanOzeti, type KatalogSayfasi } from './katalog';

export const YENI_ILAN_ADEDI = 5;

export type AnaSayfaVerisi = {
  toplam: number;
  sirketToplam: number;
  sehirToplam: number;
  yeniler: IlanOzeti[];
};

export function anaSayfaOzeti(tum: KatalogSayfasi): AnaSayfaVerisi {
  return {
    toplam: tum.toplam,
    sirketToplam: tum.sirketToplam,
    sehirToplam: tum.sehirToplam,
    yeniler: tum.ilanlar.slice(0, YENI_ILAN_ADEDI),
  };
}

export async function anaSayfaVerisi(istemci: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<AnaSayfaVerisi> {
  return anaSayfaOzeti(await katalogSayfasi(istemci, { kapsam: 'all' }, sure));
}

/*
  KARŞILAMA (ana sayfa v2): saat İstanbul'a göre — telefonun saat dilimi
  yurt dışında başka olsa da site Türkiye saatiyle konuşuyor. Türkiye
  2016'dan beri sabit UTC+3 (ilan-bicimi.ts TR_FARK_MS ile aynı varsayım);
  Intl saat dilimi verisine bağlı kalmıyor. Üç selam (kullanıcı kararı):
  05–11 "Günaydın", 12–17 "İyi günler", gerisi "İyi akşamlar".
*/
export function selamlama(simdi: Date = new Date()): 'Günaydın' | 'İyi günler' | 'İyi akşamlar' {
  const saat = (simdi.getUTCHours() + 3) % 24;
  if (saat >= 5 && saat < 12) return 'Günaydın';
  if (saat >= 12 && saat < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

/** Profildeki tam addan ilk ad; ad yoksa null (karşılama satırı çizilmez). */
export function ilkAd(ad: string): string | null {
  return ad.trim().split(/\s+/)[0] || null;
}
