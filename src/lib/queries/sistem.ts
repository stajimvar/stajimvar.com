import { supabase } from '../supabase';

/**
 * CONTROL CENTER SİSTEM UÇLARI (20270215010000)
 * Hepsi sunucuda is_admin() kapısından geçiyor; salt okuma.
 */

const rpc = (ad: string, arg?: Record<string, unknown>) =>
  (supabase as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> }).rpc(ad, arg);

export type OtomasyonDurumu = 'zamaninda' | 'gecikmis' | 'iz_yok';

export interface Otomasyon {
  kimlik: string;
  ad: string;
  aciklama: string;
  aralikSaat: number;
  son: string | null;
  kosu24s: number | null;
  basarisiz24s: number | null;
  islenen24s: number | null;
  durum: OtomasyonDurumu;
}

export interface SeoOzeti {
  gun: number;
  toplamOturum: number;
  organikOturum: number;
  gunluk: Array<{ tarih: string; organik: number; toplam: number }>;
  motorlar: Array<{ ad: string; adet: number }>;
  girisSayfalari: Array<{ ad: string; adet: number }>;
  rehber: { bakis: number; organikGiris: number };
  bildirim: { acik: number; kapali: number; hatali: number; son: string | null };
}

export interface GuvenlikOzeti {
  tabloSayisi: number;
  rlsKapali: string[];
  politikasizRls: string[];
  anonimYetkili: string[];
  yoneticiSayisi: number;
  sonIslemler: Array<{ tarih: string; islem: string; hedefTur: string | null; not: string | null; yonetici: string }>;
}

export interface VeritabaniOzeti {
  toplamBoyut: number;
  sonGoc: string | null;
  tablolar: Array<{ ad: string; satir: number; boyut: number; rls: boolean }>;
}

async function oku<T>(ad: string, hata: string, arg?: Record<string, unknown>): Promise<T> {
  const { data, error } = await rpc(ad, arg);
  if (error) throw new Error(hata);
  return data as T;
}

export const fetchOtomasyonlar = () => oku<Otomasyon[]>('yonetim_otomasyonlar', 'Otomasyon durumu alınamadı.');
export const fetchSeo = (gun: number) => oku<SeoOzeti>('yonetim_seo', 'SEO özeti alınamadı.', { p_gun: gun });
export const fetchGuvenlik = () => oku<GuvenlikOzeti>('yonetim_guvenlik', 'Güvenlik özeti alınamadı.');
export const fetchVeritabani = () => oku<VeritabaniOzeti>('yonetim_veritabani', 'Veritabanı özeti alınamadı.');
