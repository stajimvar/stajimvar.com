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
