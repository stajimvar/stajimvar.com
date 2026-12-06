import { supabase } from '../supabase';

/**
 * İLAN KALİTE KONTROLÜ — YÖNETİCİ UCU (20270213010000)
 * Sunucuda is_admin() kapısından geçiyor; salt okuma.
 */

export interface KaliteIlani {
  id: string;
  baslik: string;
  sirket: string | null;
  kaynak: string;
  basvuruYolu: string;
  sonTarih: string | null;
  dogrulandi: string | null;
  kontrolEdildi: string | null;
  ardisik: number;
  adres: string | null;
  sorunlar: string[];
}

export interface IlanKalitesi {
  yayinda: number;
  sorunlu: number;
  kurallar: Record<string, number>;
  ilanlar: KaliteIlani[];
}

export async function fetchIlanKalitesi(): Promise<IlanKalitesi> {
  const { data, error } = await (supabase as unknown as {
    rpc: (f: string) => Promise<{ data: unknown; error: unknown }>;
  }).rpc('yonetim_ilan_kalitesi');
  if (error) throw new Error('İlan kalitesi alınamadı.');
  return data as IlanKalitesi;
}
