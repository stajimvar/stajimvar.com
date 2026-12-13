/**
 * BİLDİRİMLER (mobil B6-1) — web'le aynı public.notifications tablosu.
 *
 * · Bildirimi istemci ÜRETMİYOR: satırlar sunucudaki tetikleyicilerden
 *   doğuyor. Buradaki işlevler yalnız okuyor ve okundu damgası basıyor.
 * · RLS: kullanıcı yalnız recipient_id = auth.uid() satırlarını görür;
 *   yazılabilen tek sütun read_at. Liste ve sayımdaki recipient_id
 *   süzgeci savunma: RLS'e ek, onun yerine değil.
 * · Web'in ince kopyası (src/lib/bildirim.ts tarayıcı istemcisine bağlı,
 *   içe alınamıyor). Fark: web hata olunca boş liste dönüyor; mobilde liste
 *   ayrı bir ekran ve "bildirimin yok" ile "yüklenemedi" ayrı cümleler,
 *   bu yüzden hata fırlatılıyor.
 */
import { idPrefixFromSlug, translateError } from '../ortak/ortak';
import { supabaseAl } from './istemci';
import { yayinEtiketi } from './ilan-bicimi';

export type Bildirim = {
  id: string;
  tur: string;
  baslik: string;
  govde: string | null;
  hedef: string | null;
  okunduMu: boolean;
  tarih: string;
};

/** Web'deki bildirim merkeziyle aynı sınır; sonsuz liste çekilmiyor. */
export const BILDIRIM_LIMITI = 30;
export const BILDIRIM_SECIMI = 'id, type, title, body, target_url, application_id, read_at, created_at, dedupe_key';

type Satir = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  target_url: string | null;
  read_at: string | null;
  created_at: string;
};

const hata = (mesaj: string) => new Error(translateError(mesaj));

/*
  Postgres damgası mikro saniyeli ve "+00" ekli gelebiliyor; Hermes'in
  Date'i bunu okuyamayabiliyor (ilan-bicimi.ts'teki trGunu aynı kırpmayı
  yapıyor). Okunamayan damga web'in gruplayıcısında "Bugün"e düşerdi.
*/
export const tarihDuzelt = (s: string) =>
  s.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00');

export const bildirime = (s: Satir): Bildirim => ({
  id: s.id,
  tur: s.type,
  baslik: s.title,
  govde: s.body,
  hedef: s.target_url,
  okunduMu: Boolean(s.read_at),
  tarih: tarihDuzelt(String(s.created_at ?? '')),
});

/** Son 30 bildirim, yeniden eskiye. */
export async function bildirimleriOku(kullaniciId: string, istemci = supabaseAl()): Promise<Bildirim[]> {
  const { data, error } = await istemci
    .from('notifications')
    .select(BILDIRIM_SECIMI)
    .eq('recipient_id', kullaniciId)
    .order('created_at', { ascending: false })
    .limit(BILDIRIM_LIMITI);
  if (error) throw hata(error.message);
  return ((data ?? []) as Satir[]).map(bildirime);
}

/**
 * Okunmamış sayısı SUNUCUDAN: liste 30 satırla sınırlı, okunmamışlar
 * daha fazla olabilir. Hata → null ("bilinmiyor"; sıfır değil, rozet çizilmez).
 */
export async function okunmamisSayisi(kullaniciId: string, istemci = supabaseAl()): Promise<number | null> {
  const { count, error } = await istemci
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', kullaniciId)
    .is('read_at', null);
  if (error) return null;
  return count ?? 0;
}

/** Tek bildirim okundu; hata fırlatılır ki ekran iyimser gösterimi geri alsın. */
export async function bildirimiOkunduYap(id: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
  if (error) throw hata(error.message);
}

/** Tümü okundu (sunucu RPC'si); değişen satır sayısı. */
export async function tumunuOkunduYap(istemci = supabaseAl()): Promise<number> {
  const { data, error } = await istemci.rpc('bildirimleri_okundu_isaretle');
  if (error) throw hata(error.message);
  return typeof data === 'number' ? data : 0;
}

/*
  HEDEF ÇÖZÜMÜ: target_url web adresi; mobilde karşılığı olan biçimler
  dışında (başkasının profili, şirket, yönetim) ekran yok.
  Uydurma bir ekran açmak yerine null: satır yalnız okundu olur.
  Mesajlar (B6-4): sunucunun ürettiği üç biçim (20270307010000,
  20270310010000) Mesajlar sekmesine gider. /mesajlar/<kullanıcı adı>
  web'de bir sohbet; mobilde kullanıcı adından sohbete eşleme yok,
  tahminle yanlış sohbet açmak yerine gelen kutusu açılır.
  Topluluk (B6-5): /paylasim/<uuid> uygulama içi ayrıntıya; /agim ve
  /agim/… (bağlantılar, alanım vb.) Topluluk sekmesine — o alt sayfaların
  mobil karşılığı yok, en yakın ekran akış. Kimliği uuid olmayan paylaşım
  adresi tahminle açılmıyor (web'in UUID_DESENI).
*/
export type MobilYol = '/ilanlar' | '/basvurularim' | '/profil';
export type BildirimHedefi =
  | { tur: 'ilan'; onek: string }
  | { tur: 'yol'; yol: MobilYol }
  | { tur: 'mesajlar'; kutu: 'gelen' | 'istekler' }
  | { tur: 'paylasim'; id: string }
  | { tur: 'topluluk' }
  | null;

const UUID_DESENI = /^[0-9a-fA-F-]{36}$/;

export function bildirimHedefi(hedef: string | null | undefined): BildirimHedefi {
  if (typeof hedef !== 'string' || !hedef.startsWith('/') || hedef.startsWith('//')) return null;
  const [yolHam, sorgu = ''] = hedef.split('#')[0].split('?');
  const yol = yolHam.length > 1 ? yolHam.replace(/\/+$/, '') : yolHam;
  const ilan = /^\/ilan\/([^/]+)$/.exec(yol);
  if (ilan) {
    const onek = idPrefixFromSlug(ilan[1]);
    return onek ? { tur: 'ilan', onek } : { tur: 'yol', yol: '/ilanlar' };
  }
  if (yol === '/staj-ilanlari') return { tur: 'yol', yol: '/ilanlar' };
  /* URLSearchParams RN'de eksik uygulanmış; sorgu elle okunuyor. */
  if (yol === '/profil' && /(^|&)basvuru=[^&]+/.test(sorgu)) return { tur: 'yol', yol: '/basvurularim' };
  if (yol === '/cv') return { tur: 'yol', yol: '/profil' };
  if (yol === '/mesajlar') return { tur: 'mesajlar', kutu: /(^|&)kutu=istekler(&|$)/.test(sorgu) ? 'istekler' : 'gelen' };
  if (/^\/mesajlar\/[^/]+$/.test(yol)) return { tur: 'mesajlar', kutu: 'gelen' };
  const paylasim = /^\/paylasim\/([^/]+)$/.exec(yol);
  if (paylasim) return UUID_DESENI.test(paylasim[1]) ? { tur: 'paylasim', id: paylasim[1].toLowerCase() } : null;
  if (yol === '/agim' || yol.startsWith('/agim/')) return { tur: 'topluluk' };
  return null;
}

/**
 * Kimlik önekinden yayındaki ilan (web'in fetchListingByIdPrefix'i):
 * uuid'de LIKE yok, 8 haneli önek bitişik bir aralık. Tam bir eşleşme
 * yoksa null — yanlış ilanı açmaktansa bulunamadı.
 */
export async function ilanKimliginiCoz(onek: string, istemci = supabaseAl()): Promise<string | null> {
  if (!/^[0-9a-f]{8}$/.test(onek)) return null;
  const { data, error } = await istemci
    .from('listings')
    .select('id')
    .eq('status', 'published')
    .gte('id', `${onek}-0000-0000-0000-000000000000`)
    .lte('id', `${onek}-ffff-ffff-ffff-ffffffffffff`)
    .limit(2);
  if (error) throw hata(error.message);
  const satirlar = (data ?? []) as { id: string }[];
  return satirlar.length === 1 ? satirlar[0].id : null;
}

const iki = (n: number) => String(n).padStart(2, '0');

/**
 * Satırdaki kısa zaman: bugün ve dün Türkiye saatiyle "14:05" (grup
 * başlığı zaten "Bugün"/"Dün" diyor, satır tekrar etmesin); daha eskisi
 * ilan kartındaki yayinEtiketi ("3 gün önce", "28 Kas"). toLocale*
 * kullanılmıyor (Hermes'te Intl eksik); Türkiye'de yaz saati yok, sabit +3.
 */
export function bildirimZamani(tarih: string, simdi: Date = new Date()): string {
  const etiket = yayinEtiketi(tarih, simdi);
  if (etiket !== 'Bugün' && etiket !== 'Dün') return etiket ?? '';
  const t = new Date(Date.parse(tarih) + 3 * 3600000);
  return Number.isNaN(t.getTime()) ? '' : `${iki(t.getUTCHours())}:${iki(t.getUTCMinutes())}`;
}
