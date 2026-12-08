/**
 * YÖNETİCİ — BÖLÜM VE MESLEKİ ALAN DÜZELTME (Faz B-2, 20270228010000)
 *
 * Okuma yönetici politikalarından ("yonetici sosyal profilleri okur",
 * "admin tum ogrenciler", denetim "is_admin()"); yazma YALNIZ iki RPC'den:
 *   sosyal_bolum_duzelt            bölüm (+ eski ilan alanı), iki iz satırı
 *   yonetici_mesleki_alan_duzelt   ortak program öğrencisinin alanı, bir iz satırı
 * İkisi de `is_admin()` ve gerekçe (en az 5 karakter) istiyor; yetkisiz
 * çağrı sunucuda 42501 ile duruyor. Bu dosya tabloya doğrudan yazmıyor.
 */

import { supabase } from '../supabase';

interface Istemci {
  from: (tablo: string) => any;
  rpc: (ad: string, argumanlar: Record<string, unknown>) => any;
}
const db = supabase as unknown as Istemci;

export interface DuzeltmeAdayi {
  profilId: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  bolumId: string | null;
  bolumAdi: string | null;
  bolumSlug: string | null;
}

export interface DuzeltmeAyrintisi extends DuzeltmeAdayi {
  okul: string | null;
  cvBolumMetni: string | null;
  hedefAlanId: string | null;
}

export interface DenetimKaydi {
  id: string;
  alan: string;
  eskiDeger: string | null;
  yeniDeger: string | null;
  yapan: string | null;
  gerekce: string;
  olusturmaAni: string;
}

const ADAY_ALANLARI = 'profile_id, username, gorunen_ad, department_id, departments ( ad, slug )';

function adayCevir(s: any): DuzeltmeAdayi {
  return {
    profilId: s.profile_id,
    kullaniciAdi: s.username ?? null,
    gorunenAd: s.gorunen_ad ?? null,
    bolumId: s.department_id ?? null,
    bolumAdi: s.departments?.ad ?? null,
    bolumSlug: s.departments?.slug ?? null,
  };
}

/** Öğrenci profili ara: kullanıcı adı ya da görünen ad (en az 3 harf). Şirket ve resmî hariç. */
export async function duzeltmeAdaylariniAra(sorgu: string): Promise<DuzeltmeAdayi[]> {
  const temiz = sorgu.trim().replace(/[%_,()]/g, '');
  if (temiz.length < 3) return [];
  const { data, error } = await db
    .from('social_profiles')
    .select(ADAY_ALANLARI)
    .is('sirket_id', null)
    .eq('resmi_mi', false)
    .or(`username.ilike.%${temiz}%,gorunen_ad.ilike.%${temiz}%`)
    .order('username', { ascending: true })
    .limit(10);
  if (error) throw new Error('Arama yapılamadı.');
  return ((data ?? []) as any[]).map(adayCevir);
}

export async function duzeltmeAyrintisi(profilId: string): Promise<DuzeltmeAyrintisi | null> {
  const [{ data: sp, error: e1 }, { data: st, error: e2 }] = await Promise.all([
    db.from('social_profiles').select(`${ADAY_ALANLARI}, hedef_mesleki_alan_id`).eq('profile_id', profilId).maybeSingle(),
    db.from('student_profiles').select('university, department').eq('id', profilId).maybeSingle(),
  ]);
  if (e1 || e2) throw new Error('Profil alınamadı.');
  if (!sp) return null;
  return {
    ...adayCevir(sp),
    hedefAlanId: sp.hedef_mesleki_alan_id ?? null,
    okul: st?.university?.trim() || null,
    cvBolumMetni: st?.department?.trim() || null,
  };
}

export async function denetimKayitlari(profilId: string): Promise<DenetimKaydi[]> {
  const { data, error } = await db
    .from('social_profile_denetim')
    .select('id, alan, eski_deger, yeni_deger, yapan, gerekce, created_at')
    .eq('profile_id', profilId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new Error('İşlem kayıtları alınamadı.');
  return ((data ?? []) as any[]).map((k) => ({
    id: String(k.id),
    alan: k.alan,
    eskiDeger: k.eski_deger ?? null,
    yeniDeger: k.yeni_deger ?? null,
    yapan: k.yapan ?? null,
    gerekce: k.gerekce,
    olusturmaAni: k.created_at,
  }));
}

function duzeltmeHatasi(error: { message?: string; details?: string; code?: string }): Error {
  const kod = String(error?.details ?? '');
  const cumle: Record<string, string> = {
    'yonetici-degil': 'Bu işlem için yönetici olmak gerekiyor.',
    'gerekce-zorunlu': 'Gerekçe en az 5 karakter olmalı.',
    'profil-bulunamadi': 'Profil bulunamadı.',
    'bolum-bulunamadi': 'Bölüm katalogda bulunamadı.',
    'bolum-alani-tanimsiz': 'Bu bölümün ilan alanı tanımlı değil.',
    'ogrenci-degil': 'Profil bulunamadı ya da öğrenci değil.',
    'once-bolum': 'Öğrencinin bölümü yok; önce bölümü düzelt.',
    'alan-bolumden': 'Bu öğrencinin alanı bölümünden geliyor; bölümü düzelt.',
    'alan-bulunamadi': 'Mesleki alan bulunamadı.',
  };
  if (cumle[kod]) return new Error(cumle[kod]);
  if (error?.code === '42501') return new Error(cumle['yonetici-degil']);
  return new Error('Kaydedilemedi. Bağlantını kontrol edip yeniden dene.');
}

export async function yoneticiBolumDuzelt(profilId: string, bolumSlug: string, gerekce: string): Promise<void> {
  const { error } = await db.rpc('sosyal_bolum_duzelt', { p_profile_id: profilId, p_bolum_slug: bolumSlug, p_gerekce: gerekce });
  if (error) throw duzeltmeHatasi(error);
}

export async function yoneticiAlanDuzelt(profilId: string, alanSlug: string, gerekce: string): Promise<void> {
  const { error } = await db.rpc('yonetici_mesleki_alan_duzelt', { p_profile_id: profilId, p_alan_slug: alanSlug, p_gerekce: gerekce });
  if (error) throw duzeltmeHatasi(error);
}
