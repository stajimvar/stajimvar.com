import { uygunsuzMetinMi } from './uygunsuz-ad.mjs';
import { supabase } from './supabase';

/**
 * ŞİRKET DENEYİMLERİ (20270212010000)
 *
 * Yayındakiler herkese açık RPC'den (yazar kimliği dönmüyor). Öğrenci
 * kendi deneyimini tablodan okuyor/yazıyor (RLS: yalnız kendi satırı).
 * Her yeni ya da düzenlenen deneyim yönetici onayına düşüyor.
 */

export type DeneyimIliskisi = 'stajyer' | 'eski_stajyer' | 'mulakat';
export const ILISKI_ETIKETI: Record<DeneyimIliskisi, string> = {
  stajyer: 'Şu an stajyer',
  eski_stajyer: 'Eski stajyer',
  mulakat: 'Başvuru / mülakat deneyimi',
};

export type SikayetNedeni = 'yaniltici' | 'hakaret' | 'kisisel_bilgi' | 'alakasiz' | 'diger';
export const SIKAYET_NEDENLERI: Array<[SikayetNedeni, string]> = [
  ['yaniltici', 'Yanıltıcı ya da doğru değil'],
  ['hakaret', 'Hakaret ya da nefret söylemi'],
  ['kisisel_bilgi', 'Kişisel bilgi içeriyor'],
  ['alakasiz', 'Bu şirketle ilgisiz'],
  ['diger', 'Diğer'],
];

export interface YayindakiDeneyim {
  id: string;
  iliski: DeneyimIliskisi;
  pozisyon: string | null;
  yil: number | null;
  puan: number;
  baslik: string;
  metin: string;
  surec: string | null;
  tarih: string;
}

export interface DeneyimOzeti {
  adet: number;
  ortalama: number | null;
}

export interface DeneyimGirdisi {
  iliski: DeneyimIliskisi;
  pozisyon: string;
  yil: string;
  puan: number;
  baslik: string;
  metin: string;
  surec: string;
}

export interface BenimDeneyimim extends DeneyimGirdisi {
  id: string;
  durum: 'beklemede' | 'yayinda' | 'reddedildi';
  redNotu: string | null;
}

/* Tablolar ve RPC'ler üretilmiş tiplerde henüz yok; köprü açık. */
const db = supabase as unknown as {
  from: (t: string) => any;
  rpc: (f: string, a?: Record<string, unknown>) => any;
};

export const SINIRLAR = { baslik: [5, 100], metin: [30, 2000], surec: [10, 1000], pozisyon: [2, 80] } as const;

/** Sunucu kısıtlarıyla aynı; alan → hata. Boş nesne = geçerli. */
export function deneyimHatalari(g: DeneyimGirdisi, bugunYil = new Date().getFullYear()): Partial<Record<keyof DeneyimGirdisi, string>> {
  const h: Partial<Record<keyof DeneyimGirdisi, string>> = {};
  const uz = (s: string) => s.trim().length;
  if (!(g.puan >= 1 && g.puan <= 5)) h.puan = 'Bir puan seçin (1–5).';
  if (uz(g.baslik) < SINIRLAR.baslik[0] || uz(g.baslik) > SINIRLAR.baslik[1]) h.baslik = 'Başlık 5–100 karakter olmalı.';
  if (uz(g.metin) < SINIRLAR.metin[0] || uz(g.metin) > SINIRLAR.metin[1]) h.metin = 'Deneyim 30–2000 karakter olmalı.';
  if (uz(g.surec) && (uz(g.surec) < SINIRLAR.surec[0] || uz(g.surec) > SINIRLAR.surec[1])) h.surec = 'Süreç değerlendirmesi 10–1000 karakter olmalı.';
  if (uz(g.pozisyon) && (uz(g.pozisyon) < SINIRLAR.pozisyon[0] || uz(g.pozisyon) > SINIRLAR.pozisyon[1])) h.pozisyon = 'Pozisyon 2–80 karakter olmalı.';
  if (g.yil.trim()) {
    const y = Number(g.yil);
    if (!/^\d{4}$/.test(g.yil.trim()) || y < 2000 || y > bugunYil) h.yil = `Yıl 2000 ile ${bugunYil} arasında olmalı.`;
  }
  return h;
}

export async function deneyimleriGetir(companyId: string): Promise<{ ozet: DeneyimOzeti; deneyimler: YayindakiDeneyim[] }> {
  const { data, error } = await db.rpc('sirket_deneyimleri_listele', { p_sirket: companyId });
  if (error) {
    /* Göç uygulanmamış ortam: boş, sayfa kırılmasın. */
    if (error.code === 'PGRST202' || error.code === '42883') return { ozet: { adet: 0, ortalama: null }, deneyimler: [] };
    throw new Error('Deneyimler yüklenemedi.');
  }
  const ozet = data?.ozet ?? {};
  return {
    ozet: { adet: Number(ozet.adet ?? 0), ortalama: ozet.ortalama == null ? null : Number(ozet.ortalama) },
    deneyimler: (data?.deneyimler ?? []) as YayindakiDeneyim[],
  };
}

export async function benimDeneyimim(companyId: string, kullaniciId: string): Promise<BenimDeneyimim | null> {
  const { data, error } = await db
    .from('sirket_deneyimleri')
    .select('id, iliski, pozisyon, yil, puan, baslik, metin, surec, durum, red_notu')
    .eq('company_id', companyId)
    .eq('yazar_id', kullaniciId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    iliski: data.iliski,
    pozisyon: data.pozisyon ?? '',
    yil: data.yil ? String(data.yil) : '',
    puan: data.puan,
    baslik: data.baslik,
    metin: data.metin,
    surec: data.surec ?? '',
    durum: data.durum,
    redNotu: data.red_notu ?? null,
  };
}

const satir = (g: DeneyimGirdisi) => ({
  iliski: g.iliski,
  pozisyon: g.pozisyon.trim() || null,
  yil: g.yil.trim() ? Number(g.yil.trim()) : null,
  puan: g.puan,
  baslik: g.baslik.trim(),
  metin: g.metin.trim(),
  surec: g.surec.trim() || null,
});

const DENEYIM_UYGUNSUZ_MESAJI = 'Deneyiminde uygunsuz bir ifade var. Düzeltip yeniden gönder.';

export async function deneyimKaydet(companyId: string, g: DeneyimGirdisi, mevcutId: string | null): Promise<void> {
  /* Küfür süzgeci (20270329060000); sunucu aynı kuralla reddediyor. */
  if ([g.baslik, g.metin, g.pozisyon, g.surec].some((m) => uygunsuzMetinMi(m))) throw new Error(DENEYIM_UYGUNSUZ_MESAJI);
  const { error } = mevcutId
    ? await db.from('sirket_deneyimleri').update(satir(g)).eq('id', mevcutId)
    : await db.from('sirket_deneyimleri').insert({ company_id: companyId, ...satir(g) });
  if (!error) return;
  if (error.code === '23505') throw new Error('Bu şirket için zaten bir deneyim paylaştınız; onu düzenleyebilirsiniz.');
  if (error.code === '42501') throw new Error('Deneyimi yalnız öğrenci hesapları paylaşabilir.');
  if ((error.message ?? '').includes('deneyim-uygunsuz')) throw new Error(DENEYIM_UYGUNSUZ_MESAJI);
  throw new Error('Deneyim kaydedilemedi.');
}

export async function deneyimSil(id: string): Promise<void> {
  const { error } = await db.from('sirket_deneyimleri').delete().eq('id', id);
  if (error) throw new Error('Deneyim silinemedi.');
}

export async function deneyimSikayetEt(deneyimId: string, neden: SikayetNedeni, aciklama: string): Promise<void> {
  const { error } = await db
    .from('sirket_deneyim_sikayetleri')
    .insert({ deneyim_id: deneyimId, neden, aciklama: aciklama.trim() || null });
  if (!error) return;
  if (error.code === '23505') throw new Error('Bu deneyimi daha önce şikâyet ettiniz; inceleniyor.');
  throw new Error('Şikâyet gönderilemedi.');
}

/* ------------------------------------------------------------- yönetim */

export interface YonetimDeneyimi extends YayindakiDeneyim {
  sirket: string;
  sirketSlug: string;
  durum: 'beklemede' | 'yayinda' | 'reddedildi';
  /** Yöneticinin gördüğü sürüm (updated_at); karar buna bağlı. */
  guncel: string;
  sikayetler: Array<{ neden: SikayetNedeni; aciklama: string | null; tarih: string }>;
}

export async function yonetimDeneyimleri(): Promise<YonetimDeneyimi[]> {
  const { data, error } = await db.rpc('yonetim_sirket_deneyimleri');
  if (error) throw new Error('Deneyim kuyruğu yüklenemedi.');
  return (data ?? []) as YonetimDeneyimi[];
}

export async function yonetimDeneyimKarari(id: string, guncel: string, karar: 'yayinla' | 'reddet', not?: string): Promise<void> {
  const { error } = await db.rpc('yonetim_sirket_deneyimi_karari', { p_id: id, p_karar: karar, p_guncel: guncel, p_not: not ?? null });
  if (!error) return;
  if (error.code === '40001') throw new Error('Deneyim siz incelerken değişti; listeyi yenileyip yeniden okuyun.');
  throw new Error('Karar kaydedilemedi.');
}
