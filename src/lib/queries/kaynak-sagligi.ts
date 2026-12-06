import { supabase } from '../supabase';

/**
 * KAYNAK SAĞLIĞI — YÖNETİCİ UÇLARI (20270211010000)
 * Hepsi sunucuda is_admin() kapısından geçiyor; burada ayrıca denetim yok.
 */

export type KaynakDurumu = 'saglikli' | 'uyarili' | 'hatali' | 'erisilemiyor' | 'duraklatildi' | 'yetersiz_veri';

export interface KaynakSagligi {
  kaynak_id: string;
  slug: string;
  ad: string;
  adapter: string;
  etkin: boolean;
  duraklatildi_at: string | null;
  duraklatma_notu: string | null;
  manuel_istendi_at: string | null;
  toplam: number;
  basarili: number;
  basarisiz: number;
  kosu_24s: number;
  basarili_24s: number;
  kosu_7g: number;
  basarili_7g: number;
  ardisik: number;
  son_kosu_at: string | null;
  son_durum: string | null;
  son_basari_at: string | null;
  son_hata_at: string | null;
  son_hata: string | null;
  son_hata_sinifi: string | null;
  ortalama_sure_sn: number | null;
  yeni_ilan: number;
  yayinda_ilan: number;
  kapanan_ilan: number;
  sonraki_deneme_at: string | null;
  durum: KaynakDurumu;
  durum_nedeni: string | null;
}

export interface KaynakKosusu {
  id: string;
  baslangic: string;
  bitis: string | null;
  durum: 'ok' | 'partial' | 'failed';
  sure_sn: number | null;
  bulunan: number | null;
  yeni: number | null;
  guncel: number | null;
  hata: string | null;
  sinif: string | null;
}

export interface KaynakDetayi {
  kaynak: KaynakSagligi | null;
  kosular: KaynakKosusu[];
  islemler: { islem: string; not: string | null; tarih: string }[];
}

export interface KaynakHatasi {
  kaynakId: string;
  kaynak: string;
  tarih: string;
  sinif: string | null;
  hata: string | null;
}

export type KaynakIslemi = 'duraklat' | 'devam' | 'tarama_iste' | 'istegi_iptal';

const rpc = (ad: string, arg?: Record<string, unknown>) =>
  (supabase as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string } | null }> }).rpc(ad, arg);

export async function fetchKaynakSagligi(): Promise<KaynakSagligi[]> {
  const { data, error } = await rpc('yonetim_kaynak_sagligi');
  if (error) throw new Error('Kaynak sağlığı alınamadı.');
  return (data ?? []) as KaynakSagligi[];
}

export async function fetchKaynakDetayi(kaynakId: string, gun: number): Promise<KaynakDetayi> {
  const { data, error } = await rpc('yonetim_kaynak_detayi', { p_kaynak: kaynakId, p_gun: gun });
  if (error) throw new Error('Kaynak ayrıntısı alınamadı.');
  return data as KaynakDetayi;
}

export async function fetchKaynakHatalari(gun: number, sinif: string | null): Promise<KaynakHatasi[]> {
  const { data, error } = await rpc('yonetim_kaynak_hatalari', { p_gun: gun, p_sinif: sinif });
  if (error) throw new Error('Hata kayıtları alınamadı.');
  return (data ?? []) as KaynakHatasi[];
}

export async function kaynakIslemi(kaynakId: string, islem: KaynakIslemi, not?: string): Promise<void> {
  const { error } = await rpc('yonetim_kaynak_islemi', { p_kaynak: kaynakId, p_islem: islem, p_not: not ?? null });
  /* Sunucunun Türkçe gerekçesi ("zaten duraklatılmış", "gerekçe yazın") olduğu gibi gösteriliyor. */
  if (error) throw new Error(error.message || 'İşlem yapılamadı.');
}
