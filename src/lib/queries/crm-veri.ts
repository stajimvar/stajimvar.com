import { supabase } from '../supabase';
import { crmHatasi } from './crm';

/**
 * CRM VERİ ZENGİNLEŞTİRME — YÖNETİCİ UÇLARI (20270222010000)
 * Bütün yazmalar sunucu uçlarından; tabloya doğrudan yazma izni yok.
 */

type Sonuc = { data: unknown; error: { message?: string; code?: string } | null };
const db = supabase as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<Sonuc> };

async function rpc<T>(f: string, a: Record<string, unknown> | undefined, hata: string): Promise<T> {
  const { data, error } = await db.rpc(f, a);
  if (error) throw crmHatasi(error, hata);
  return data as T;
}

export interface VeriKaydi {
  deger: string | null; durum: string; kaynakTuru: string | null; kaynakUrl: string | null;
  kontrolAt: string | null; kontrolEden: string | null; notu: string | null; uygulandiAt: string | null;
}
export interface VeriAlani {
  alan: string;
  mevcut: string | null;
  kayit: VeriKaydi | null;
  oneriler: { deger: string; kaynakUrl: string | null; adet?: number }[];
}
export interface VeriSatiri {
  id: string; ad: string; arsiv: boolean; dolu: number; doluluk: number; eksik: string[];
  durumlar: Record<string, string>; dogrulanan: number; sonKontrol: string | null;
  aktifIlan: number; uye: boolean; turkiye: boolean; web: boolean; oncelik: number;
}
export interface VeriGenelBakis {
  toplamSirket: number;
  alanlar: { alan: string; dolu: number; dogrulandi: number }[];
  durumlar: Record<string, number>;
  eksikHucre: number; son7: number; son30: number; takili: number;
  kuyruk: VeriSatiri[];
}
export interface TopluHucre {
  satir: number; alan: string; sirketId: string | null; eslesme: string | null; sirket: string | null;
  mevcut: string | null; yeni: string | null; durum: string | null; kaynakUrl: string | null;
  sonuc: string; hata: string | null; uyari: string | null;
}
export interface TopluSonuc { hucreler: TopluHucre[]; onizleme: boolean; uygulanan: number; atlanan: number }

export const fetchVeriListesi = () => rpc<VeriSatiri[]>('crm_veri_listesi', undefined, 'Veri doluluğu alınamadı.');
export const fetchVeriSirket = (id: string) => rpc<VeriAlani[]>('crm_veri_sirket', { p_sirket: id }, 'Şirketin veri kayıtları alınamadı.');
export const fetchVeriGenelBakis = () => rpc<VeriGenelBakis>('crm_veri_genel_bakis', undefined, 'Veri zenginleştirme özeti alınamadı.');

export const veriKaydet = (r: {
  sirket: string; alan: string; deger: string | null; durum: string; kaynakTuru: string | null; kaynakUrl: string | null; notu: string | null;
}) => rpc<{ uyari: string | null }>('crm_veri_kaydet', {
  p_sirket: r.sirket, p_alan: r.alan, p_deger: r.deger, p_durum: r.durum,
  p_kaynak_turu: r.kaynakTuru, p_kaynak_url: r.kaynakUrl, p_notu: r.notu,
}, 'Kayıt yazılamadı.');

export const veriUygula = (sirket: string, alan: string, uzerineYaz: boolean) =>
  rpc<{ sonuc: string }>('crm_veri_uygula', { p_sirket: sirket, p_alan: alan, p_uzerine_yaz: uzerineYaz }, 'Bilgi uygulanamadı.');

export const veriToplu = (satirlar: Record<string, string>[], secim: { satir: number; alan: string; uzerineYaz?: boolean }[] | null) =>
  rpc<TopluSonuc>('crm_veri_toplu', { p_satirlar: satirlar, p_secim: secim }, 'Toplu güncelleme yapılamadı.');
