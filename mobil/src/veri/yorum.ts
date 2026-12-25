/**
 * PAYLAŞIM YORUMLARI (25 Aralık 2026) — web'in sosyal.ts'teki yorum
 * işlevleri: aynı RPC'ler, aynı tablolar, aynı cümleler (20270328010000).
 *
 * Kim görür, kim yazar, kim siler sunucuda: paylaşımı göremeyen boş liste
 * alır, engellenen kişinin yorumu gelmez, `silebilir` satırla birlikte
 * gelir. Küfür süzgeci web'le aynı ortak kural; sunucu ayrıca reddediyor.
 *
 * YORUM ŞİKÂYETİ YOK: web'de de yok, `reports.hedef_tur` yorumu tanımıyor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { UYGUNSUZ_METIN_MESAJI, uygunsuzMetinMi } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { genelHata, SosyalHata } from './topluluk';

export const YORUM_EN_FAZLA = 500;

export interface PaylasimYorumu {
  id: string;
  ustId: string | null;
  yazarId: string;
  metin: string;
  olusturmaAni: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  begeniAdedi: number;
  begendim: boolean;
  silebilir: boolean;
}

const YORUM_CUMLELERI: Record<string, string> = {
  'yanit-tek-seviye': 'Yanıta yanıt verilemiyor; üstteki yoruma yaz.',
  'yanit-gecersiz': 'Bu yoruma yanıt verilemiyor.',
  'yorum-uygunsuz': UYGUNSUZ_METIN_MESAJI,
};

function yorumHatasi(baglam: string, error: { code?: string; message?: string }): SosyalHata {
  const anahtar = (error.message ?? '').trim();
  if (YORUM_CUMLELERI[anahtar]) return new SosyalHata(YORUM_CUMLELERI[anahtar], anahtar);
  if (error.code === '42501') return new SosyalHata('Bu paylaşıma yorum yapılamıyor.', 'yetki');
  return genelHata(baglam, error);
}

export async function paylasimYorumlariGetir(postId: string, istemci: SupabaseClient = supabaseAl()): Promise<PaylasimYorumu[]> {
  const { data, error } = await istemci.rpc('paylasim_yorumlari', { p_post: postId });
  if (error) throw yorumHatasi('Yorumlar alınamadı', error);
  return ((data ?? []) as any[]).map((r) => ({
    id: String(r.id),
    ustId: r.parent_id ? String(r.parent_id) : null,
    yazarId: String(r.author_id),
    metin: String(r.metin ?? ''),
    olusturmaAni: String(r.created_at),
    kullaniciAdi: r.kullanici_adi ?? null,
    gorunenAd: r.gorunen_ad ?? null,
    avatarYolu: r.avatar_path ?? null,
    begeniAdedi: Number(r.begeni_adedi ?? 0),
    begendim: r.begendim === true,
    silebilir: r.silebilir === true,
  }));
}

/** Kart sayaçları tek istekte. Gelmeyen paylaşım haritaya girmez: sayı uydurulmaz. */
export async function yorumSayilariGetir(postIdler: string[], istemci: SupabaseClient = supabaseAl()): Promise<Map<string, number>> {
  const harita = new Map<string, number>();
  if (!postIdler.length) return harita;
  const { data, error } = await istemci.rpc('paylasim_yorum_sayilari', { p_postlar: postIdler.slice(0, 100) });
  if (error) throw yorumHatasi('Yorum sayıları alınamadı', error);
  for (const r of (data ?? []) as any[]) harita.set(String(r.post_id), Number(r.adet ?? 0));
  return harita;
}

export async function yorumYaz(postId: string, metin: string, ustId: string | null = null, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const temiz = metin.trim();
  if (!temiz) throw new SosyalHata('Yorum boş olamaz.', 'yorum-bos');
  if (temiz.length > YORUM_EN_FAZLA) throw new SosyalHata(`Yorum en çok ${YORUM_EN_FAZLA} karakter olabilir.`, 'yorum-uzun');
  if (uygunsuzMetinMi(temiz)) throw new SosyalHata(UYGUNSUZ_METIN_MESAJI, 'yorum-uygunsuz');
  const { error } = await istemci.from('post_comments').insert({ post_id: postId, parent_id: ustId, metin: temiz });
  if (error) throw yorumHatasi('Yorum gönderilemedi', error);
}

export async function yorumSil(yorumId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('post_comments').delete().eq('id', yorumId);
  if (error) throw yorumHatasi('Yorum silinemedi', error);
}

/** Zaten beğenilmişse (23505) başarı sayılır (web). Silme kendi satırıyla sınırlı: RLS. */
export async function yorumBegeniDegistir(yorumId: string, begen: boolean, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = begen
    ? await istemci.from('comment_likes').insert({ comment_id: yorumId })
    : await istemci.from('comment_likes').delete().eq('comment_id', yorumId);
  if (error && error.code !== '23505') throw yorumHatasi('Beğeni kaydedilemedi', error);
}

/** Web'deki ad sırası; ikisi de yoksa "Bir öğrenci". */
export const yorumYazari = (y: Pick<PaylasimYorumu, 'gorunenAd' | 'kullaniciAdi'>): string =>
  y.gorunenAd || (y.kullaniciAdi ? `@${y.kullaniciAdi}` : 'Bir öğrenci');

/** Ekran sırası: üst yorumlar eskiden yeniye, yanıtları hemen altında (tek seviye). */
export function yorumSirasi(liste: PaylasimYorumu[]): PaylasimYorumu[] {
  return liste.filter((y) => !y.ustId).flatMap((y) => [y, ...liste.filter((r) => r.ustId === y.id)]);
}
