/**
 * Kampüs elçileri sorguları (28 Aralık 2026). Şema:
 * migrations/20270408010000_kampus_elcileri.sql. Tablolar üretilmiş tip
 * dosyasında henüz yok; istemci burada dar bir tipe çevriliyor.
 */
import { supabase } from '../supabase';

interface ElciIstemci {
  from: (tablo: string) => any;
  rpc: (ad: string, argumanlar?: Record<string, unknown>) => any;
}
const db = supabase as unknown as ElciIstemci;

export interface ElciDurumu {
  basvuruId: string;
  durum: 'bekliyor' | 'kabul' | 'red';
  universite: string;
  davetKodu: string | null;
  kararAciklamasi: string | null;
  basvuruTarihi: string;
  buAy: number;
  toplam: number;
}

export interface ElciBasvuruGirdisi {
  universite: string;
  bolum: string;
  sinif: string;
  kulupler: string;
  tanitimPlani: string;
  sosyalHesap: string;
}

export interface ElciListeSatiri extends ElciBasvuruGirdisi {
  basvuruId: string;
  ad: string | null;
  eposta: string | null;
  durum: 'bekliyor' | 'kabul' | 'red';
  davetKodu: string | null;
  basvuruTarihi: string;
  buAy: number;
  toplam: number;
}

const bosNull = (s: string) => (s.trim() ? s.trim() : null);

export async function elciDurumumuGetir(): Promise<ElciDurumu | null> {
  const { data, error } = await db.rpc('kampus_elcisi_durumum');
  if (error) throw new Error('Elçilik durumu okunamadı.');
  const r = Array.isArray(data) ? data[0] : null;
  if (!r) return null;
  return {
    basvuruId: r.basvuru_id,
    durum: r.status,
    universite: r.universite,
    davetKodu: r.davet_kodu,
    kararAciklamasi: r.karar_aciklamasi,
    basvuruTarihi: r.created_at,
    buAy: r.bu_ay ?? 0,
    toplam: r.toplam ?? 0,
  };
}

export async function elciBasvurusuGonder(kullaniciId: string, g: ElciBasvuruGirdisi): Promise<void> {
  const { error } = await db.from('kampus_elci_basvurulari').insert({
    user_id: kullaniciId,
    universite: g.universite.trim(),
    bolum: g.bolum.trim(),
    sinif: g.sinif,
    kulupler: bosNull(g.kulupler),
    tanitim_plani: g.tanitimPlani.trim(),
    sosyal_hesap: bosNull(g.sosyalHesap),
  });
  if (!error) return;
  if (error.code === '23505') throw new Error('Zaten bekleyen ya da kabul edilmiş bir başvurun var.');
  if (error.code === '42501') throw new Error('Başvuru yalnız öğrenci hesabıyla yapılabiliyor.');
  if (error.code === '23514') throw new Error('Alanlardan biri eksik ya da çok uzun.');
  throw new Error('Başvuru gönderilemedi, biraz sonra yeniden dene.');
}

/** Davet kodunu hesaba bağlar; sunucunun kısa yanıtını döndürür. */
export async function elciDavetiniKaydet(kod: string): Promise<string> {
  const { data, error } = await db.rpc('kampus_elci_davetini_kaydet', { p_kod: kod });
  if (error) throw new Error('Davet kaydedilemedi.');
  return String(data);
}

export async function elciListesiniGetir(): Promise<ElciListeSatiri[]> {
  const { data, error } = await db.rpc('kampus_elci_listesi');
  if (error) throw new Error('Elçi başvuruları okunamadı.');
  return (data ?? []).map((r: any) => ({
    basvuruId: r.basvuru_id,
    ad: r.ad,
    eposta: r.eposta,
    universite: r.universite,
    bolum: r.bolum,
    sinif: r.sinif,
    kulupler: r.kulupler ?? '',
    tanitimPlani: r.tanitim_plani,
    sosyalHesap: r.sosyal_hesap ?? '',
    durum: r.status,
    davetKodu: r.davet_kodu,
    basvuruTarihi: r.created_at,
    buAy: r.bu_ay ?? 0,
    toplam: r.toplam ?? 0,
  }));
}

export async function elciBasvurusunuKarara(id: string, karar: 'kabul' | 'red', aciklama: string): Promise<void> {
  const { error } = await db.rpc('kampus_elci_basvurusunu_karara_bagla', {
    p_basvuru_id: id,
    p_karar: karar,
    p_aciklama: aciklama,
  });
  if (error) throw new Error('Karar kaydedilemedi.');
}
