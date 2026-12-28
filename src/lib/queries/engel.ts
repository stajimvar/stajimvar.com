/**
 * ENGELLEME — veri katmanı (20270225010000)
 *
 * Engel ve engeli kaldırma doğrudan `blocks`a: yetki ve politika canlıda
 * ("kendi engellerini yonetir", blocker_id = auth.uid()). Engel konunca
 * sunucudaki tetikleyici (`blocks_baglantiyi_kaldir`) iki kişi arasındaki
 * bağlantıyı ve bekleyen isteği siliyor; engeli kaldırmak onu geri
 * getirmiyor. Mesaj, profil ve bağlantı kuralları engeli
 * `sosyal_gizli.engelli_mi` ile kendisi tanıyor — burada ek bir kural yok.
 *
 * Liste `engellediklerim()`den: engel konunca karşı tarafın sosyal satırı
 * RLS'ten okunamıyor, ad ancak sunucudan geliyor.
 */

import { supabase } from '../supabase';
import { bellektenSil } from '../oturum-bellegi.mjs';
import { SosyalHata } from './sosyal';

interface EngelIstemci {
  from: (tablo: string) => any;
  rpc: (ad: string, argumanlar?: Record<string, unknown>) => any;
}
const db = supabase as unknown as EngelIstemci;

export interface EngelliKisi {
  profilId: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  logoAdresi: string | null;
  engellendiAni: string;
}

/** Engelle. Zaten engelliyse sessizce başarılı (aynı satır ikinci kez yazılmıyor). */
export async function kullaniciyiEngelle(benId: string, hedefId: string): Promise<void> {
  if (!benId || !hedefId || benId === hedefId) throw new SosyalHata('Kendini engelleyemezsin.', 'kendin');
  const { error } = await db.from('blocks').insert({ blocker_id: benId, blocked_id: hedefId });
  if (error && error.code !== '23505') {
    throw new SosyalHata('Engellenemedi. Bağlantını kontrol edip yeniden dene.', 'sunucu');
  }
  bellektenSil();
}

export async function engeliKaldir(benId: string, hedefId: string): Promise<void> {
  const { error } = await db.from('blocks').delete().eq('blocker_id', benId).eq('blocked_id', hedefId);
  if (error) throw new SosyalHata('Engel kaldırılamadı. Bağlantını kontrol edip yeniden dene.', 'sunucu');
  bellektenSil();
}

export async function engellediklerimiGetir(): Promise<EngelliKisi[]> {
  const { data, error } = await db.rpc('engellediklerim');
  if (error) throw new SosyalHata('Engellediklerin alınamadı. Bağlantını kontrol edip yeniden dene.', 'sunucu');
  return ((data ?? []) as any[]).map((s) => ({
    profilId: s.profil_id,
    kullaniciAdi: s.kullanici_adi ?? null,
    gorunenAd: s.gorunen_ad ?? null,
    avatarYolu: s.avatar_path ?? null,
    logoAdresi: s.logo_url ?? null,
    engellendiAni: s.engellendi_at,
  }));
}
