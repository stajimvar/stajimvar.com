/**
 * YÖNETİCİ — ŞİKÂYET MODERASYONU (Y2, göç 20270313010000)
 *
 * Bu dosya yalnız dört RPC'yi ve şikâyet edilmiş paylaşımın dosyasını
 * indirmeyi çağırıyor:
 *   yonetici_sikayetler          kuyruk (en yeni önce, imleç created_at)
 *   yonetici_sikayet_durumu      durum + isteğe bağlı not
 *   yonetici_paylasimi_kaldir    paylaşımı herkesten gizle (gerekçe 5–1000)
 *   yonetici_paylasimi_geri_al   kaldırmayı geri al
 * Dördü de sunucuda `is_admin()` istiyor; yetkisiz çağrı 42501 ile
 * duruyor. Tabloya doğrudan yazma yok: durum değişikliği inceleyeni ve
 * zamanı da yazıyor, istemciden ayrı ayrı yazılsaydı iz eksik kalabilirdi.
 *
 * NEDEN İMZALI ADRES YOK
 * ----------------------
 * Web'in görsel kararı (`gorselIndir`, src/lib/queries/sosyal.ts): dosya
 * gösterileceği anda oturumdan geçerek iniyor. İmzalı adres süresi
 * dolana kadar yetkiden bağımsız çalışır; paylaşım kaldırıldıktan ya da
 * şikâyet kapandıktan sonra da elde kalan bir adres olurdu.
 */

import { supabase } from '../supabase';

interface Istemci {
  rpc: (ad: string, argumanlar: Record<string, unknown>) => any;
  storage: { from: (kova: string) => { download: (yol: string) => Promise<{ data: Blob | null; error: unknown }> } };
}
const db = supabase as unknown as Istemci;

export type SikayetDurumu = 'yeni' | 'inceleniyor' | 'islem_yapildi' | 'reddedildi';
export type SikayetHedefi = 'paylasim' | 'mesaj' | 'profil';

export const SIKAYET_DURUM_ETIKETI: Record<SikayetDurumu, string> = {
  yeni: 'Yeni',
  inceleniyor: 'İnceleniyor',
  islem_yapildi: 'İşlem yapıldı',
  reddedildi: 'Reddedildi',
};

export const HEDEF_ETIKETI: Record<SikayetHedefi, string> = {
  paylasim: 'Paylaşım',
  mesaj: 'Mesaj',
  profil: 'Profil',
};

/** Sunucu kuralının aynısı: btrim sonrası 5–1000 karakter. */
export const KALDIRMA_GEREKCESI_EN_AZ = 5;
export const KALDIRMA_GEREKCESI_EN_COK = 1000;
export const kaldirmaGerekcesiGecerli = (g: string) => {
  const n = g.trim().length;
  return n >= KALDIRMA_GEREKCESI_EN_AZ && n <= KALDIRMA_GEREKCESI_EN_COK;
};

export interface PaylasimOnizleme {
  tur: 'paylasim';
  aciklama: string | null;
  yazarId: string | null;
  yazarKullaniciAdi: string | null;
  yazarGorunenAd: string | null;
  durum: string | null;
  arsivlendi: string | null;
  kaldirildi: string | null;
  kaldirmaGerekcesi: string | null;
  medya: string[];
}
export interface MesajOnizleme {
  tur: 'mesaj';
  metin: string | null;
  gonderenId: string | null;
  gonderenKullaniciAdi: string | null;
  gonderenGorunenAd: string | null;
  gonderildi: string | null;
}
export interface ProfilOnizleme {
  tur: 'profil';
  profilId: string | null;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
}
export type SikayetOnizleme = PaylasimOnizleme | MesajOnizleme | ProfilOnizleme;

export interface Sikayet {
  id: string;
  olusturma: string;
  hedefTur: SikayetHedefi;
  hedefId: string;
  sebep: string;
  aciklama: string | null;
  durum: SikayetDurumu;
  incelenme: string | null;
  inceleyen: string | null;
  yoneticiNotu: string | null;
  sikayetciId: string | null;
  sikayetciKullaniciAdi: string | null;
  ayniHedefSayisi: number;
  /** Hedef silinmişse sunucu null döndürüyor; arayüz bunu açıkça yazıyor. */
  onizleme: SikayetOnizleme | null;
}

function onizlemeCevir(tur: SikayetHedefi, o: any): SikayetOnizleme | null {
  if (!o || typeof o !== 'object') return null;
  if (tur === 'paylasim') {
    return {
      tur,
      aciklama: o.aciklama ?? null,
      yazarId: o.yazar_id ?? null,
      yazarKullaniciAdi: o.yazar_kullanici_adi ?? null,
      yazarGorunenAd: o.yazar_gorunen_ad ?? null,
      durum: o.durum ?? null,
      arsivlendi: o.archived_at ?? null,
      kaldirildi: o.yonetici_kaldirdi_at ?? null,
      kaldirmaGerekcesi: o.yonetici_kaldirma_gerekcesi ?? null,
      medya: Array.isArray(o.medya) ? o.medya.filter((m: unknown): m is string => typeof m === 'string') : [],
    };
  }
  if (tur === 'mesaj') {
    return {
      tur,
      metin: o.metin ?? null,
      gonderenId: o.gonderen_id ?? null,
      gonderenKullaniciAdi: o.gonderen_kullanici_adi ?? null,
      gonderenGorunenAd: o.gonderen_gorunen_ad ?? null,
      gonderildi: o.gonderildi_at ?? null,
    };
  }
  return { tur: 'profil', profilId: o.profile_id ?? null, kullaniciAdi: o.kullanici_adi ?? null, gorunenAd: o.gorunen_ad ?? null };
}

function satirCevir(s: any): Sikayet {
  return {
    id: s.id,
    olusturma: s.created_at,
    hedefTur: s.hedef_tur,
    hedefId: s.hedef_id,
    sebep: s.sebep,
    aciklama: s.aciklama ?? null,
    durum: s.durum,
    incelenme: s.incelenme_at ?? null,
    inceleyen: s.inceleyen ?? null,
    yoneticiNotu: s.yonetici_notu ?? null,
    sikayetciId: s.sikayetci_id ?? null,
    sikayetciKullaniciAdi: s.sikayetci_kullanici_adi ?? null,
    ayniHedefSayisi: Number(s.ayni_hedef_sayisi ?? 0),
    onizleme: onizlemeCevir(s.hedef_tur, s.onizleme),
  };
}

/**
 * RPC hatası → sade Türkçe cümle. Kod `message` alanında geliyor
 * (`raise exception 'gerekce-kisa' using errcode = ...`); SQLSTATE `code`
 * alanında. Kod yoksa istek sunucuya ulaşmamıştır: bağlantı cümlesi.
 */
function moderasyonHatasi(error: { message?: string; code?: string } | null | undefined): Error {
  const mesaj = String(error?.message ?? '');
  const kod = String(error?.code ?? '');
  const cumle: Record<string, string> = {
    'gerekce-kisa': `Gerekçe en az ${KALDIRMA_GEREKCESI_EN_AZ} karakter olmalı.`,
    'gerekce-cok-uzun': `Gerekçe en fazla ${KALDIRMA_GEREKCESI_EN_COK} karakter olabilir.`,
    'not-cok-uzun': 'Not en fazla 1000 karakter olabilir.',
    'gecersiz-durum': 'Geçersiz durum seçildi.',
  };
  const eslesen = Object.keys(cumle).find((k) => mesaj.includes(k));
  if (eslesen) return new Error(cumle[eslesen]);
  if (kod === '42501') return new Error('Bu işlem için yönetici yetkisi gerekiyor.');
  if (kod === 'P0002') return new Error('Kayıt bulunamadı; silinmiş ya da başka bir yönetici değiştirmiş olabilir.');
  if (kod === '22023') return new Error('İstek geçersiz.');
  return new Error('Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.');
}

export const SAYFA_ADEDI = 50;

/** `durum` null → tümü. `oncesi` = önceki sayfanın son satırının `olusturma` değeri. */
export async function sikayetleriGetir(durum: SikayetDurumu | null, oncesi: string | null): Promise<Sikayet[]> {
  const { data, error } = await db.rpc('yonetici_sikayetler', { p_durum: durum, p_adet: SAYFA_ADEDI, p_oncesi: oncesi });
  if (error) throw moderasyonHatasi(error);
  return ((data ?? []) as any[]).map(satirCevir);
}

/** `not` null → mevcut not korunur; '' → not silinir (sunucu sözleşmesi). */
export async function sikayetDurumunuDegistir(
  raporId: string,
  durum: SikayetDurumu,
  not: string | null,
): Promise<Pick<Sikayet, 'durum' | 'incelenme' | 'inceleyen' | 'yoneticiNotu'>> {
  const { data, error } = await db.rpc('yonetici_sikayet_durumu', { p_rapor: raporId, p_durum: durum, p_not: not });
  if (error) throw moderasyonHatasi(error);
  const s = (Array.isArray(data) ? data[0] : data) ?? {};
  return {
    durum: s.durum ?? durum,
    incelenme: s.incelenme_at ?? null,
    inceleyen: s.inceleyen ?? null,
    yoneticiNotu: s.yonetici_notu ?? null,
  };
}

export async function paylasimiKaldir(
  postId: string,
  gerekce: string,
): Promise<{ kaldirildi: string; kapatilanSikayet: number }> {
  const { data, error } = await db.rpc('yonetici_paylasimi_kaldir', { p_post: postId, p_gerekce: gerekce });
  if (error) throw moderasyonHatasi(error);
  const s = (Array.isArray(data) ? data[0] : data) ?? {};
  return { kaldirildi: s.yonetici_kaldirdi_at, kapatilanSikayet: Number(s.kapatilan_sikayet ?? 0) };
}

/** Dönüş: paylaşım kaldırılmış idiyse true. Şikâyet durumları değişmez. */
export async function paylasimKaldirmasiniGeriAl(postId: string): Promise<boolean> {
  const { data, error } = await db.rpc('yonetici_paylasimi_geri_al', { p_post: postId });
  if (error) throw moderasyonHatasi(error);
  return data === true;
}

/**
 * Şikâyet edilmiş paylaşımın dosyası. Kova özel; depolama politikası
 * yöneticiye yalnız şikâyetli paylaşımın dosyasını okutuyor. Okunamazsa
 * null — arayüz "görsel açılamadı" yazıyor, yer tutucu çizmiyor.
 */
export async function sikayetGorseliIndir(yol: string): Promise<Blob | null> {
  const { data, error } = await db.storage.from('sosyal-paylasim').download(yol);
  if (error || !data) return null;
  return data;
}
