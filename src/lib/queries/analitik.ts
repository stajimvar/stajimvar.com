import { supabase } from '../supabase';

/**
 * ANALİTİK — YÖNETİCİ UCU (20270223010000)
 * Sunucuda is_admin() kapısı; salt okuma. Botlar, /yonetim yolları ve
 * yönetici hesaplarının oturumları sayılmıyor.
 */

export type AnalitikDonem = 'bugun' | 'yedi' | 'otuz' | 'doksan';

export interface AnalitikPencere {
  ziyaret: number;
  sayfaGoruntuleme: number;
  ilanGoruntuleme: number;
  ilanGorenZiyaret: number;
  basvuruTiklamasi: number;
  tiklayanZiyaret: number;
  yonlendirme: number;
  yonlendirilenZiyaret: number;
  siteIciBaslatan: number;
  siteIciBasvuru: number;
  ortalamaOturumSn: number;
  hemenCikma: number | null;
  sayfaBasina: number | null;
}

export interface AnalitikKaynak {
  grup: string;
  ziyaret: number;
  ilanGoren: number;
  tiklayan: number;
  yonlendirilen: number;
  alanlar: { ad: string; ziyaret: number }[];
}

export interface AnalitikSehir {
  ad: string;
  ziyaret: number;
  ilanGoren: number;
  tiklayan: number;
  yonlendirilen: number;
  birlesik: boolean;
}

export interface AnalitikIlan {
  yol: string;
  baslik: string;
  sirket: string | null;
  goruntuleme: number;
  goren: number;
  tiklama: number;
  tiklayan: number;
  yonlendirme: number;
  siteIciBasvuru: number;
  disBasvuru: boolean | null;
}

export interface Analitik {
  donem: AnalitikDonem;
  baslangic: string;
  bitis: string;
  oncekiBaslangic: string;
  olcumBaslangici: string | null;
  tiklamaOlcumBaslangici: string | null;
  botSuzgeciBaslangici: string;
  karsilastirma: boolean;
  simdi: AnalitikPencere;
  onceki: AnalitikPencere | null;
  oncekiTiklamaGecerli: boolean;
  kaynaklar: AnalitikKaynak[];
  sehirler: AnalitikSehir[];
  ulkeler: { ad: string; ziyaret: number }[];
  ilanlar: AnalitikIlan[];
  egilim: { etiket: string; tarih?: string; ziyaret: number; ilanGoruntuleme: number }[];
}

export async function fetchYonetimAnalitik(donem: AnalitikDonem): Promise<Analitik> {
  const { data, error } = await (supabase as unknown as {
    rpc: (f: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
  }).rpc('yonetim_analitik', { p_donem: donem });
  if (error) throw new Error('Analitik verisi alınamadı.');
  return data as Analitik;
}
