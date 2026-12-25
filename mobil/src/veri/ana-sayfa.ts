/**
 * ANA SAYFA VERİSİ — SALT OKUNUR (25 Aralık 2026, web telefon görünümü)
 *
 * · Ana istek: katalog RPC'sinin ilk sayfası ('all'). Yeni İlanlar ve Senin
 *   İçin sekmeleri, Staj İlanları ve Yurt Dışı kutucukları buradan.
 * · Ekler: web queries/anasayfa.ts'teki iki küçük sorgu (Popüler, Son
 *   Başvuru), onaylı şirketler ve açık fırsatlar. O dosya tarayıcı
 *   istemcisine bağlı olduğu için sorgular burada ince kopya; süzgeç ve sıra
 *   aynı. Popüler ve Son Başvuru açılışta okunmuyor (tembelYukleyici).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { istanbulBugun, LISTING_COLUMNS } from '../ortak/ortak';
import { ilanOzeti, ilanYukleyici, katalogSayfasi, ZAMAN_ASIMI_MS, type IlanOzeti, type KatalogSatiri, type KatalogSayfasi, type YuklemeSonucu } from './katalog';

/** Web AnaSayfaVitrini ONE_CIKAN_ADEDI: her sekmede altı kart. */
export const ONE_CIKAN_ADEDI = 6;

export type AnaSayfaVerisi = { toplam: number; yurtDisi: number; ilanlar: IlanOzeti[] };

export function anaSayfaOzeti(tum: KatalogSayfasi): AnaSayfaVerisi {
  return {
    toplam: tum.toplam,
    yurtDisi: tum.ulkeler.filter((u) => u.code.toUpperCase() !== 'TR' && u.code !== 'remote').reduce((t, u) => t + u.count, 0),
    ilanlar: tum.ilanlar,
  };
}

export async function anaSayfaVerisi(istemci: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<AnaSayfaVerisi> {
  return anaSayfaOzeti(await katalogSayfasi(istemci, { kapsam: 'all' }, sure));
}

export type TembelDurum<T> = YuklemeSonucu<T> | { durum: 'yukleniyor' } | null;

/**
 * İlk ihtiyaçta okunan veri. `iste` yalnız hiç okunmadıysa istek açar; hata
 * sonrası yeniden deneme `tekrar` ile. `yenile` yalnız daha önce istenmişse
 * okur ve düşerse eldeki listeyi korur. null: henüz istenmedi.
 */
export function tembelYukleyici<T>(getir: () => Promise<T>, yaz: (d: TembelDurum<T>) => void) {
  const yukleyici = ilanYukleyici(getir);
  let durum: TembelDurum<T> = null;
  const ayarla = (d: TembelDurum<T>) => yaz((durum = d));
  const oku = async () => {
    const sonuc = await yukleyici.yukle();
    if (sonuc && !(sonuc.durum === 'hata' && durum?.durum === 'veri')) ayarla(sonuc);
  };
  const tekrar = () => {
    ayarla({ durum: 'yukleniyor' });
    return oku();
  };
  return {
    iste: async () => (durum ? undefined : tekrar()),
    tekrar,
    yenile: async () => (durum ? oku() : undefined),
  };
}

const SECIM = `${LISTING_COLUMNS}, companies ( name, logo_url )`;
const ozetle = (d: unknown) => ((d ?? []) as KatalogSatiri[]).map(ilanOzeti);

/** En çok başvuru alan yayındaki ilanlar; sıfır başvurulu ilan "popüler" sayılmaz (web fetchPopulerIlanlar). */
export async function populerIlanlar(istemci: SupabaseClient): Promise<IlanOzeti[]> {
  const { data, error } = await istemci
    .from('listings')
    .select(SECIM)
    .eq('status', 'published')
    .gt('applicants_count', 0)
    .order('applicants_count', { ascending: false })
    .order('posted_at', { ascending: false, nullsFirst: false })
    .limit(ONE_CIKAN_ADEDI);
  if (error) throw new Error(error.message);
  return ozetle(data);
}

/** Son başvurusu bugün ya da sonra olanlar, en yakın önce (web fetchSonBasvuruIlanlari; gün İstanbul'a göre). */
export async function sonBasvuruIlanlari(istemci: SupabaseClient): Promise<IlanOzeti[]> {
  const { data, error } = await istemci
    .from('listings')
    .select(SECIM)
    .eq('status', 'published')
    .gte('application_deadline', istanbulBugun())
    .order('application_deadline', { ascending: true })
    .limit(ONE_CIKAN_ADEDI);
  if (error) throw new Error(error.message);
  return ozetle(data);
}

/*
  ONAYLI ŞİRKETLER (companies.verified, herkese açık). Web görünen kartların
  şirketlerini soruyor; burada onaylıların tamamı bir kez okunuyor ve iki
  ekran paylaşıyor: liste kaydıkça yeni istek açılmasın. Düşerse bellekte
  tutulmaz, tik çizilmez.
*/
let onayli: Promise<Set<string>> | null = null;
export function onayliSirketler(istemci: SupabaseClient, yenile = false): Promise<Set<string>> {
  if (onayli && !yenile) return onayli;
  const is: Promise<Set<string>> = (async () => {
    const { data, error } = await istemci.from('companies').select('id').eq('verified', true);
    if (error) throw new Error(error.message);
    return new Set(((data ?? []) as Array<{ id: string }>).map((s) => s.id));
  })().catch(() => {
    if (onayli === is) onayli = null;
    return new Set<string>();
  });
  onayli = is;
  return is;
}
