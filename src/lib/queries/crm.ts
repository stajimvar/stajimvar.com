import { supabase } from '../supabase';

/**
 * CRM — YÖNETİCİ UÇLARI (20270221010000)
 *
 * Listeler ve sayımlar SECURITY DEFINER uçlardan (is_admin kapısı);
 * ekleme ve düzenleme doğrudan crm_* tablolarına, RLS yalnız yöneticiye
 * izin veriyor. İşlem geçmişi tetikleyicilerle sunucuda yazılıyor;
 * istemci geçmişe yazamıyor. E-posta gönderen bir uç YOK.
 */

type Sonuc = { data: unknown; error: { message?: string; code?: string } | null };
type Istemci = {
  rpc: (f: string, a?: Record<string, unknown>) => Promise<Sonuc>;
  from: (t: string) => {
    select: (s: string) => {
      order: (k: string, o: { ascending: boolean }) => { limit: (n: number) => Promise<Sonuc> } & Promise<Sonuc>;
      eq: (k: string, v: unknown) => { order: (k: string, o: { ascending: boolean }) => Promise<Sonuc> };
    };
    insert: (r: Record<string, unknown>) => Promise<Sonuc>;
    update: (r: Record<string, unknown>) => { eq: (k: string, v: unknown) => Promise<Sonuc> };
    delete: () => { eq: (k: string, v: unknown) => Promise<Sonuc> };
  };
};
const db = supabase as unknown as Istemci;

/* Sunucu hatasını yöneticinin anlayacağı cümleye çevirir. */
export function crmHatasi(e: { message?: string; code?: string } | null | undefined, varsayilan: string): Error {
  const m = e?.message ?? '';
  /* Sunucu uçlarının kendi Türkçe hata metinleri (raise exception) olduğu gibi gösteriliyor. */
  if (m && /^(Kişisel iş adresi|Çakışma|Doğrulandı|Yalnız "bulundu"|Adres http|Bu bir iş ilanı|E-posta adresi geçerli|Telefon|LinkedIn şirket|En az 2|Şirket bulunamadı|En fazla 2000)/.test(m)) {
    return new Error(m);
  }
  if (e?.code === '23505' || /duplicate key/.test(m)) {
    if (/alan_adi/.test(m)) return new Error('Bu web sitesinin alan adıyla kayıtlı bir şirket zaten var.');
    if (/eposta/.test(m)) return new Error('Bu e-posta adresi zaten kayıtlı.');
    return new Error('Bu kayıt zaten var.');
  }
  if (e?.code === '23514' || /check constraint/.test(m)) {
    if (/eposta/.test(m)) return new Error('E-posta adresi geçerli görünmüyor.');
    if (/_ad\b|ad check|baslik/.test(m)) return new Error('Ad en az 2 karakter olmalı.');
    if (/kaynak/.test(m)) return new Error('Veri kaynağı yazılmalı.');
    return new Error('Girilen değerlerden biri kabul edilmedi.');
  }
  if (e?.code === '42501' || /Yetkisiz|row-level security|permission denied/.test(m)) return new Error('Bu işlem için yönetici yetkisi gerekiyor.');
  if (/Geçerli bir e-posta|En fazla 2000/.test(m)) return new Error(m);
  return new Error(varsayilan);
}

async function rpc<T>(f: string, a: Record<string, unknown> | undefined, hata: string): Promise<T> {
  const { data, error } = await db.rpc(f, a);
  if (error) throw crmHatasi(error, hata);
  return data as T;
}

export interface Uygunluk { durum: string; nedenler: string[] }

export interface CrmPlatform {
  companyId: string; tahmini: boolean; ad: string | null; slug: string | null;
  uyelik: string | null; sahiplenildi: string | null;
  toplamIlan: number; aktifIlan: number; kendiIlani: number; sonIlan: string | null;
}

export interface CrmSirket {
  id: string; ad: string; sektor: string | null; webSitesi: string | null; alanAdi: string | null;
  genelEposta: string | null; ikEposta: string | null; telefon: string | null; sehir: string | null;
  linkedinUrl: string | null; buyukluk: string | null; calisanSayisi: string | null; aciklama: string | null;
  kaynak: string | null; notlar: string | null; asama: string;
  aliciSinifi: string; statuKaniti: string | null; iysDurumu: string; iysNotu: string | null; onayKaniti: string | null;
  arsiv: boolean; olusturuldu: string; guncellendi: string;
  kisiSayisi: number; acikGorev: number; uygunluk: Uygunluk; platform: CrmPlatform | null;
}

export interface CrmKisi {
  id: string; sirketId: string; sirket: string; ad: string; pozisyon: string | null; eposta: string | null;
  epostaTuru: string; telefon: string | null; linkedinUrl: string | null; veriKaynagi: string;
  hukukiDayanak: string; aydinlatma: string; aliciSinifi: string; statuKaniti: string | null;
  iysDurumu: string; iysNotu: string | null; onayKaniti: string | null; itiraz: string | null;
  olusturuldu: string; guncellendi: string; uygunluk: Uygunluk;
}

export interface CrmGenelBakis {
  toplam: number; arsiv: number; yeni30: number; iletisimeGecilen: number; olumlu: number; gorusmede: number;
  platformaKayitli: number; ilanYayinlayan: number;
  asamalar: Record<string, number>;
  sektorler: { ad: string; adet: number }[];
  aylik: { ay: string; adet: number }[];
  haftalikEtkilesim: { hafta: string; adet: number }[];
  gorevler: { acik: number; geciken: number };
  uyum: {
    toplamAlici: number; kontrolleriTamam: number; hukukiKontrolBekleyen: number; iysBekleyen: number;
    onayGereken: number; kvkkEksik: number; engelli: number; retBildiren: number; retIslenmemis: number;
    retGeciken: number; engelListesi: number; kvkkAcik: number; kvkkGeciken: number; saklamaSuresiDolan: number;
  };
  epostaModulu: boolean;
}

export interface IceAktarmaSonucu {
  satirlar: { satir: number; ad: string | null; alanAdi: string | null; durum: string; nedenler: string[] }[];
  eklenen: number;
  uygulandi: boolean;
}

export const fetchCrmGenelBakis = () => rpc<CrmGenelBakis>('crm_genel_bakis', undefined, 'CRM özeti alınamadı.');
export const fetchCrmSirketleri = () => rpc<CrmSirket[]>('crm_sirket_listesi', undefined, 'Şirketler alınamadı.');
export const fetchCrmKisileri = () => rpc<CrmKisi[]>('crm_kisi_listesi', undefined, 'Kişiler alınamadı.');
export const crmPlatformAktar = () => rpc<number>('crm_platform_aktar', undefined, 'Platform şirketleri aktarılamadı.');
export const crmIceAktar = (satirlar: Record<string, string>[], uygula: boolean) =>
  rpc<IceAktarmaSonucu>('crm_ice_aktar', { p_satirlar: satirlar, p_uygula: uygula }, 'İçe aktarma yapılamadı.');
export const crmRetKaydet = (eposta: string, kanal: string, alindi: string | null, aciklama: string | null) =>
  rpc<string>('crm_ret_kaydet', { p_eposta: eposta, p_kanal: kanal, p_alindi: alindi, p_aciklama: aciklama }, 'Ret kaydedilemedi.');

/* ------------------------------------------------------- tablo işlemleri */

/* Boş metni null'a çevirir: boş "" kısıtlara ve benzersizlik dizinlerine takılmasın. */
export function bosuTemizle<T extends Record<string, unknown>>(r: T): T {
  const c: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) c[k] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : v;
  return c as T;
}

async function yaz(p: Promise<Sonuc>, hata: string) {
  const { error } = await p;
  if (error) throw crmHatasi(error, hata);
}

export const crmEkle = (tablo: string, r: Record<string, unknown>) => yaz(db.from(tablo).insert(bosuTemizle(r)), 'Kayıt eklenemedi.');
export const crmGuncelle = (tablo: string, id: string, r: Record<string, unknown>) =>
  yaz(db.from(tablo).update(bosuTemizle(r)).eq('id', id), 'Kayıt güncellenemedi.');
export const crmSil = (tablo: string, id: string) => yaz(db.from(tablo).delete().eq('id', id), 'Kayıt silinemedi.');

async function oku<T>(p: Promise<Sonuc>, hata: string): Promise<T[]> {
  const { data, error } = await p;
  if (error) throw crmHatasi(error, hata);
  return (data ?? []) as T[];
}

export interface CrmGorev {
  id: string; crm_company_id: string | null; baslik: string; aciklama: string | null; son_tarih: string | null;
  oncelik: string; durum: string; tamamlandi_at: string | null; created_at: string;
}
export interface CrmNot { id: string; crm_company_id: string; metin: string; created_at: string }
export interface CrmIslem { id: number; crm_company_id: string | null; tur: string; ozet: string; ayrinti: Record<string, unknown>; created_at: string }
export interface CrmEngel { id: string; eposta: string | null; alan_adi: string | null; neden: string; aciklama: string | null; created_at: string }
export interface CrmRet { id: string; eposta: string; kanal: string; alindi_at: string; son_tarih: string; islendi_at: string | null; aciklama: string | null }
export interface CrmKvkk {
  id: string; crm_contact_id: string | null; eposta: string | null; tur: string; alindi_at: string; son_tarih: string;
  durum: string; sonuc: string | null; kapandi_at: string | null;
}

export const fetchCrmGorevleri = () => oku<CrmGorev>(db.from('crm_tasks').select('*').order('son_tarih', { ascending: true }), 'Görevler alınamadı.');
export const fetchSirketGorevleri = (id: string) =>
  oku<CrmGorev>(db.from('crm_tasks').select('*').eq('crm_company_id', id).order('created_at', { ascending: false }), 'Görevler alınamadı.');
export const fetchSirketNotlari = (id: string) =>
  oku<CrmNot>(db.from('crm_notes').select('*').eq('crm_company_id', id).order('created_at', { ascending: false }), 'Notlar alınamadı.');
export const fetchSirketGecmisi = (id: string) =>
  oku<CrmIslem>(db.from('crm_activity_logs').select('*').eq('crm_company_id', id).order('created_at', { ascending: false }), 'İşlem geçmişi alınamadı.');
export const fetchEngelListesi = () => oku<CrmEngel>(db.from('crm_suppressions').select('*').order('created_at', { ascending: false }), 'Engel listesi alınamadı.');
export const fetchRetTalepleri = () => oku<CrmRet>(db.from('crm_opt_out_requests').select('*').order('alindi_at', { ascending: false }), 'Ret talepleri alınamadı.');
export const fetchKvkkTalepleri = () => oku<CrmKvkk>(db.from('crm_kvkk_requests').select('*').order('alindi_at', { ascending: false }), 'KVKK talepleri alınamadı.');
