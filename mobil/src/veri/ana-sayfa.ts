/**
 * ANA SAYFA VERİSİ — SALT OKUNUR (mobil B2c, 12 Aralık 2026)
 *
 * Yalnız katalog RPC'sinden (İlanlar ile aynı kaynak):
 *   · toplam ilan / şirket / şehir: sunucunun total, companyTotal, cityTotal
 *   · Türkiye sayısı: ülke dağılımındaki TR (sunucu sayıyor)
 *   · Uzaktan sayısı: 'remote' kapsamının total'ı (ikinci istek)
 *   · Son ilanlar: ilk sayfanın ilk ilanları (sunucunun sırasıyla)
 * Bir sayı alınamazsa null döner ve ekranda o kutu çizilmez; tahmin yok.
 * Uzaktan isteği düşerse sayfa yine açılır (yalnız o kutu gizlenir).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { katalogSayfasi, ZAMAN_ASIMI_MS, type IlanOzeti, type KatalogSayfasi } from './katalog';

export const YENI_ILAN_ADEDI = 5;

export type AnaSayfaVerisi = {
  toplam: number;
  sirketToplam: number;
  sehirToplam: number;
  turkiye: number | null;
  uzaktan: number | null;
  yeniler: IlanOzeti[];
};

export function anaSayfaOzeti(tum: KatalogSayfasi, uzak: KatalogSayfasi | null): AnaSayfaVerisi {
  const tr = tum.ulkeler.find((u) => u.code === 'TR');
  return {
    toplam: tum.toplam,
    sirketToplam: tum.sirketToplam,
    sehirToplam: tum.sehirToplam,
    turkiye: tr ? tr.count : null,
    uzaktan: uzak ? uzak.toplam : null,
    yeniler: tum.ilanlar.slice(0, YENI_ILAN_ADEDI),
  };
}

export async function anaSayfaVerisi(istemci: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<AnaSayfaVerisi> {
  const [tum, uzak] = await Promise.all([
    katalogSayfasi(istemci, { kapsam: 'all' }, sure),
    katalogSayfasi(istemci, { kapsam: 'remote' }, sure).catch(() => null),
  ]);
  return anaSayfaOzeti(tum, uzak);
}
