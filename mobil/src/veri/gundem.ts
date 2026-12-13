/**
 * GÜNDEM — SALT OKUNUR (mobil ana sayfa v2, 14 Aralık 2026)
 *
 * Web'deki Kampüsüm panelinin duyuru bölümüyle aynı kaynak: tek RPC,
 * `kampusum()` (göç 20261108010000, son biçimi 20261111010000). Bakan
 * öğrencinin okulunu SUNUCU çözüyor; istemci üniversite kimliği
 * göndermiyor. `universite_duyurulari` tablosu istemciye kapalı, doğrudan
 * SELECT yok — yalnız bu RPC.
 *
 * · Yalnız giriş yapmış kullanıcıda çağrılır: RPC anon'a kapalı ve
 *   oturumsuz çağrıda NULL dönüyor. Misafirde istek hiç atılmıyor.
 * · Durumlar web panelinin ayrımıyla aynı ve birbirine karışmıyor:
 *     okul-yok   → profilde üniversite yazmıyor
 *     kaynak-yok → okulun resmî duyuru kaynağı tanımlı değil
 *     veri       → kaynak var; liste boşsa "son 30 günde yok" ile
 *                  "kaynak henüz okunamadı" ayrı cümle (kaynakOkundu)
 *   Çağrı hatası fırlatılır (hataTuru ile ekran cümlesi): boş veri
 *   "kaynak yok" diye gösterilmesin (web kampusumuGetir ile aynı karar).
 * · Duyurular sunucunun sırasıyla (yayın tarihi azalan, en çok 4, son 30
 *   gün); http/https olmayan adres listeye girmiyor (web'le aynı süzgeç).
 * · Görsel yok: veride duyuru görseli yok, uydurulmuyor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { guvenliDisAdres } from '../ortak/ortak';
import { gunMetni, trGunu, yayinEtiketi } from './ilan-bicimi';
import { supabaseAl } from './istemci';
import { ZAMAN_ASIMI_MS, ZamanAsimi } from './katalog';

export type Duyuru = { baslik: string; tarih: string; adres: string };

export type Gundem =
  | { durum: 'okul-yok' }
  | { durum: 'kaynak-yok'; okul: string }
  | {
      durum: 'veri';
      universite: string;
      duyurular: Duyuru[];
      /** Okulun resmî duyuru sayfası ("Tüm duyurular"); güvenli değilse null. */
      tumuAdresi: string | null;
      /** Kaynak en az bir kez başarıyla okundu mu; boş listede cümleyi seçer. */
      kaynakOkundu: boolean;
    };

/** Ana sayfada gösterilen en çok duyuru (sunucu zaten en çok 4 veriyor). */
export const ANA_SAYFA_DUYURU_ADEDI = 3;

const metin = (d: unknown): string | null => (typeof d === 'string' && d.trim() ? d.trim() : null);

/** RPC yanıtından ekran durumu; web kampusCoz + KampusumPaneli dallanmasının mobil karşılığı. */
export function gundemCoz(k: any): Gundem {
  const okul = metin(k?.ogrenci_okulu);
  if (!okul) return { durum: 'okul-yok' };
  const uni = k?.universite;
  const kaynak = k?.duyuru_kaynagi;
  if (!uni || !kaynak) return { durum: 'kaynak-yok', okul };
  const duyurular: Duyuru[] = [];
  for (const d of Array.isArray(k.duyurular) ? k.duyurular : []) {
    const baslik = metin(d?.baslik);
    const adres = guvenliDisAdres(d?.url);
    const tarih = metin(d?.tarih);
    if (baslik && adres && tarih) duyurular.push({ baslik, tarih, adres });
  }
  return {
    durum: 'veri',
    universite: metin(uni.ad) ?? okul,
    duyurular,
    tumuAdresi: guvenliDisAdres(uni.duyurular_sayfasi),
    kaynakOkundu: Boolean(kaynak.son_basari_at),
  };
}

/**
 * Bakan kullanıcının gündemi. kullaniciId yoksa (misafir) null döner ve
 * sunucuya gidilmez. 15 sn içinde yanıt yoksa ZamanAsimi (katalogla aynı süre).
 */
export async function gundemOku(
  kullaniciId: string | null,
  istemci?: SupabaseClient,
  sure = ZAMAN_ASIMI_MS,
): Promise<Gundem | null> {
  if (!kullaniciId) return null;
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
  });
  try {
    /* İstemci misafir dalından SONRA kuruluyor: misafirde ayar bile okunmuyor. */
    const { data, error } = await Promise.race([(istemci ?? supabaseAl()).rpc('kampusum', {}), zaman]);
    if (error) throw new Error(error.message);
    /* Oturum varken NULL: sunucu oturumu tanımadı. "Kaynak yok" değil, yüklenemedi. */
    if (!data) throw new Error('kampus-verisi-yok');
    return gundemCoz(data);
  } finally {
    clearTimeout(zamanlayici);
  }
}

/**
 * Duyurunun tarih kutusu: gün ve kısa ay ("27" / "Eyl"), saatsiz takvim
 * gününden. Okunamazsa null: kutu çizilmez, uydurma tarih yok.
 */
export function tarihKutusu(tarih: string): { gun: string; ay: string } | null {
  const gun = trGunu(tarih);
  if (gun == null) return null;
  /* Aynı yılı vermek yılı düşürüyor: "27 Eyl". */
  const [g, ay] = gunMetni(gun, gun).split(' ');
  return g && ay ? { gun: g, ay } : null;
}

/** Göreli zaman ("Bugün", "Dün", "3 gün önce", eskisi "28 Kas"); ilan kartıyla aynı kural. */
export function duyuruZamani(tarih: string, simdi: Date = new Date()): string | null {
  return yayinEtiketi(tarih, simdi);
}
