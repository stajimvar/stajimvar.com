/**
 * BAĞLANTI DÜĞMESİ (başkasının profili, 25 Aralık 2026) — web'in
 * sosyal.ts'teki bağlantı işlevleri ve BaglantiDugmesi'nin durum tablosu.
 * Yeni RPC, tablo ya da politika yok.
 *
 * KURAL SUNUCUDA: kimin kime istek atabildiğini `baglanti_engeli` tek
 * kelimeyle söylüyor, yazmayı `connections` politikaları kapatıyor. Burada
 * alan karşılaştırması yapılmıyor; yalnız dönen sebep cümleye çevriliyor.
 * `baglantiKur` kisi-onerileri.ts'te (Topluluk şeridiyle ortak).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { kisaTarihMetni, tarihMetni } from '../ortak/ortak';
import { tarihDuzelt } from './bildirim';
import { supabaseAl } from './istemci';
import { genelHata, SosyalHata } from './topluluk';

export interface BaglantiBilgisi {
  durum: 'yok' | 'bekliyor' | 'kabul' | 'red';
  benMiGonderdim: boolean | null;
  yenidenDenemeAni: string | null;
}

const ENGEL_SEBEPLERI = ['yok', 'alanim-yok', 'alani-yok', 'farkli-alan', 'engel', 'gorunmez'] as const;
export type BaglantiEngeli = (typeof ENGEL_SEBEPLERI)[number];

/** Satır gelmediyse null: düğme hiç çizilmez (web). */
export async function baglantiDurumu(hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<BaglantiBilgisi | null> {
  const { data, error } = await istemci.rpc('baglanti_durumu', { hedef: hedefId });
  if (error) throw genelHata('Bağlantı durumu alınamadı', error);
  const satir: any = Array.isArray(data) ? data[0] : data;
  if (!satir) return null;
  return {
    durum: satir.durum ?? 'yok',
    benMiGonderdim: satir.ben_mi_gonderdim ?? null,
    yenidenDenemeAni: satir.yeniden_deneme_ani ? tarihDuzelt(String(satir.yeniden_deneme_ani)) : null,
  };
}

/** Tanınmayan yanıt null: uydurma sebep yazılmaz, karar yine sunucuda. */
export async function baglantiEngeli(hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<BaglantiEngeli | null> {
  const { data, error } = await istemci.rpc('baglanti_engeli', { hedef: hedefId });
  if (error) throw genelHata('Bağlantı kuralı sorulamadı', error);
  const ham = Array.isArray(data) ? data[0] : data;
  return (ENGEL_SEBEPLERI as readonly unknown[]).includes(ham) ? (ham as BaglantiEngeli) : null;
}

export async function baglantiYanitla(benId: string, hedefId: string, karar: 'kabul' | 'red', istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { data, error } = await istemci
    .from('connections')
    .update({ durum: karar })
    .eq('requester_id', hedefId)
    .eq('addressee_id', benId)
    .eq('durum', 'bekliyor')
    .select('durum');
  if (error) throw genelHata('İstek yanıtlanamadı', error);
  if (!data?.length) throw new SosyalHata('İstek yanıtlanamadı; kayıt değişmedi.', 'satir-yok');
}

/* Süzgeç metin olarak kuruluyor: kimlik biçimi doğrulanmadan sorguya girmez (web). */
const UUID_DESENI = /^[0-9a-fA-F-]{36}$/;

/** Bağlantıyı kaldır ya da gönderilmiş isteği geri çek: iki yönde aynı satır. */
export async function baglantiKaldir(benId: string, hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  if (!UUID_DESENI.test(benId) || !UUID_DESENI.test(hedefId)) throw new SosyalHata('Geçersiz kimlik.', 'gecersiz-kimlik');
  const { data, error } = await istemci
    .from('connections')
    .delete()
    .or(`and(requester_id.eq.${benId},addressee_id.eq.${hedefId}),and(requester_id.eq.${hedefId},addressee_id.eq.${benId})`)
    .select('durum');
  if (error) throw genelHata('Bağlantı kaldırılamadı', error);
  if (!data?.length) throw new SosyalHata('Bağlantı kaldırılamadı; kayıt değişmedi.', 'satir-yok');
}

/** Benim reddedilmiş isteğim, bekleme süresi dolduktan sonra. */
export async function baglantiYenidenGonder(benId: string, hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { data, error } = await istemci
    .from('connections')
    .update({ durum: 'bekliyor' })
    .eq('requester_id', benId)
    .eq('addressee_id', hedefId)
    .eq('durum', 'red')
    .select('durum');
  if (error?.code === '42501') throw new SosyalHata('Yeniden göndermek için bekleme süresi dolmamış.', 'sure-dolmadi');
  if (error) throw genelHata('İstek yeniden gönderilemedi', error);
  if (!data?.length) throw new SosyalHata('İstek yeniden gönderilemedi; kayıt değişmedi.', 'satir-yok');
}

/** Benim reddettiğim istek: yön değişerek yeniden başlar. */
export async function baglantiYenidenBaslat(hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.rpc('baglanti_yeniden_baslat', { hedef: hedefId });
  if (error?.code === '42501') throw new SosyalHata('Bu kullanıcıya istek gönderilemiyor.', 'izin-yok');
  if (error) throw genelHata('İstek gönderilemedi', error);
}

/* ------------------------------------------------------- düğmenin durumu */

/* Web BaglantiDugmesi'nin cümleleri; kaynak denetimi iki metnin aynı kaldığını sınıyor. */
export const ENGEL_CUMLELERI: Partial<Record<BaglantiEngeli, string>> = {
  'farkli-alan':
    'Bu kişiyle şu anda bağlantı kuramazsın: alanlarınız bağlantı kuralına uymuyor. Keşfet’te bağlantı kurabileceğin kişileri görebilirsin.',
  'alani-yok': 'Bu kişinin alanı henüz belli değil. Profilinde bölümünü girdiğinde bağlantı kurabilirsin.',
  'alanim-yok': 'Bağlantı kurmak için önce profiline bölümünü gir.',
};

export type BaglantiGorunumu =
  | { tur: 'cumle'; metin: string; profileGit: boolean }
  | { tur: 'kur'; yol: 'yeni' | 'yeniden-gonder' | 'yeniden-baslat' }
  | { tur: 'bekle'; metin: string; aciklama: string }
  | { tur: 'gonderildi' }
  | { tur: 'gelen' }
  | { tur: 'bagli' };

export function baglantiGorunumu(b: BaglantiBilgisi, engel: BaglantiEngeli | null, simdi = Date.now()): BaglantiGorunumu {
  if (b.durum === 'kabul') return { tur: 'bagli' };
  if (b.durum === 'bekliyor') return { tur: b.benMiGonderdim ? 'gonderildi' : 'gelen' };
  /* Kural cümlesi yalnız düğme çizilecekken: kurulmuş bağlantının ya da bekleyen isteğin önüne geçmez. */
  const cumle = engel ? ENGEL_CUMLELERI[engel] : undefined;
  if (cumle) return { tur: 'cumle', metin: cumle, profileGit: engel === 'alanim-yok' };
  if (b.durum === 'yok') return { tur: 'kur', yol: 'yeni' };
  if (!b.benMiGonderdim) return { tur: 'kur', yol: 'yeniden-baslat' };
  const an = b.yenidenDenemeAni;
  if (!an || Date.parse(an) <= simdi) return { tur: 'kur', yol: 'yeniden-gonder' };
  const kisa = kisaTarihMetni(an, { yil: false });
  const uzun = tarihMetni(an);
  return {
    tur: 'bekle',
    metin: kisa ? `Bağlantı kur · ${kisa}` : 'Bağlantı kur',
    aciklama: uzun ? `Yeniden gönderilebilir: ${uzun}` : 'Yeniden gönderilebilir bir tarih bilinmiyor.',
  };
}

/** Web'in mesajEtiketi'si: bağlıysa doğrudan, değilse istek; okunamazsa iddiasız. */
export const mesajEtiketi = (b: BaglantiBilgisi | null | undefined, okunamadi: boolean): string =>
  okunamadi || b === undefined ? 'Mesaj' : b?.durum === 'kabul' ? 'Mesaj gönder' : 'Mesaj isteği gönder';
