/**
 * "TANIŞABİLECEĞİN KİŞİLER" (Topluluk, 25 Aralık 2026) — web'in
 * mesleki-alan.ts'indeki alanUyeleri + istekAtilabilenler ve sosyal.ts'teki
 * baglantiKur. Yeni tablo, RPC ya da politika yok.
 *
 * KİM ÖNERİLİYOR: yalnız KENDİ mesleki alanımdaki yayındaki öğrenciler;
 * resmî hesap, şirket sayfası, adı doldurulmamış profil ve zaten kaydım
 * olanlar dışarıda. Kalanlar sunucunun bağlantı kuralına
 * (`baglanti_engeli`) soruluyor ve yalnız 'yok' dönen gösteriliyor:
 * basınca reddedilecek bir "Bağlantı kur" düğmesi çizilmiyor.
 *
 * İSTEK SAYISI: dört okuma + aday başına bir RPC (gruplaSec beşerli sorup
 * beş kişi bulununca duruyor). Ekran bunu yalnız şerit görünürken ve ekran
 * ömründe bir kez çağırıyor; akışı yenilemek yeniden sormuyor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { gruplaSec } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { SosyalHata } from './topluluk';

export const ONERI_ADEDI = 5;

export interface OnerilenKisi {
  profilId: string;
  kullaniciAdi: string;
  gorunenAd: string;
  avatarYolu: string | null;
  alanAdi: string;
}

/** Hata ya da alansız bölümde boş liste: şerit çizilmez, akış etkilenmez. */
export async function kisiOnerileriGetir(
  kullaniciId: string,
  bolumId: string | null,
  istemci: SupabaseClient = supabaseAl(),
): Promise<OnerilenKisi[]> {
  if (!bolumId) return [];
  try {
    const { data: esleme, error: e1 } = await istemci
      .from('bolum_mesleki_alanlari')
      .select('mesleki_alanlar(id, ad)')
      .eq('department_id', bolumId)
      .maybeSingle();
    const alan: any = (esleme as any)?.mesleki_alanlar;
    if (e1 || !alan) return [];
    const [{ data: bolumler, error: e2 }, { data: kayitlar, error: e3 }] = await Promise.all([
      istemci.from('bolum_mesleki_alanlari').select('department_id').eq('alan_id', alan.id),
      istemci.from('connections').select('requester_id, addressee_id'),
    ]);
    /* Kayıtlarım okunamadıysa kime istek attığım bilinmiyor: öneri yapılmıyor. */
    if (e2 || e3 || !bolumler?.length) return [];
    const { data: kisiler, error: e4 } = await istemci
      .from('social_profiles')
      .select('profile_id, username, gorunen_ad, avatar_path')
      .in(
        'department_id',
        (bolumler as any[]).map((b) => b.department_id),
      )
      .eq('yayinda_mi', true)
      .eq('resmi_mi', false)
      .is('sirket_id', null)
      .not('username', 'is', null);
    if (e4) return [];
    const haric = new Set<string>([kullaniciId]);
    for (const k of (kayitlar ?? []) as any[]) haric.add(k.requester_id === kullaniciId ? k.addressee_id : k.requester_id);
    const adaylar: OnerilenKisi[] = ((kisiler ?? []) as any[])
      .filter((k) => !haric.has(k.profile_id) && String(k.gorunen_ad ?? '').trim())
      .map((k) => ({
        profilId: k.profile_id,
        kullaniciAdi: String(k.username),
        gorunenAd: String(k.gorunen_ad).trim(),
        avatarYolu: k.avatar_path ?? null,
        alanAdi: String(alan.ad),
      }));
    return await gruplaSec(
      adaylar,
      async (k: OnerilenKisi) => {
        const { data, error } = await istemci.rpc('baglanti_engeli', { hedef: k.profilId });
        return !error && (Array.isArray(data) ? data[0] : data) === 'yok';
      },
      ONERI_ADEDI,
    );
  } catch {
    return [];
  }
}

/** Yeni istek. `durum` şemada 'bekliyor' varsayılanı; istemci yazmıyor (web). */
export async function baglantiKur(kullaniciId: string, hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('connections').insert({ requester_id: kullaniciId, addressee_id: hedefId });
  if (!error) return;
  if (error.code === '23505') throw new SosyalHata('Bu kişiyle zaten bir bağlantı kaydın var.', 'kayit-var');
  if (error.code === '42501') throw new SosyalHata('Bu kullanıcıya istek gönderilemiyor.', 'izin-yok');
  throw new SosyalHata('İstek gönderilemedi. Bağlantını kontrol edip yeniden dene.', 'sunucu');
}
