/**
 * KAYDEDİLEN İLANLAR (mobil B4-3) — web'le aynı tablo: saved_listings.
 *
 * · RLS: kullanıcı yalnız kendi satırlarını görür, ekler, siler.
 * · Birincil anahtar (user_id, listing_id): ikinci kayıt tekil kısıta
 *   takılır (23505); kayıt zaten var demektir, başarı sayılır.
 * · Liste web'deki sayım kuralıyla aynı kümeyi gösterir: kaydedilmiş VE
 *   yayındaki ilanlar (kapanan ilanın kaydı tabloda kalır, listede çıkmaz).
 */
import { LISTING_COLUMNS, translateError } from '../ortak/ortak';
import { ilanOzeti, type IlanOzeti, type KatalogSatiri } from './katalog';
import { supabaseAl } from './istemci';

const hata = (mesaj: string) => new Error(translateError(mesaj));

export async function kayitliMi(kullaniciId: string, ilanId: string, istemci = supabaseAl()): Promise<boolean> {
  const { data, error } = await istemci
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', kullaniciId)
    .eq('listing_id', ilanId)
    .maybeSingle();
  if (error) throw hata(error.message);
  return Boolean(data);
}

/*
  TOPLU KAYIT DURUMU: ana sayfa ve İlanlar kartlarının kaydet simgesi.
  Kullanıcının bütün kayıtları tek sorguda (web fetchSavedListingIds ile
  aynı): İlanlar'da liste uzadıkça her sayfa için ayrı istek açılmıyor.
*/
export async function kayitliKimlikler(kullaniciId: string, istemci = supabaseAl()): Promise<Set<string>> {
  const { data, error } = await istemci.from('saved_listings').select('listing_id').eq('user_id', kullaniciId);
  if (error) throw hata(error.message);
  return new Set(((data ?? []) as { listing_id: string }[]).map((k) => k.listing_id));
}

export async function ilaniKaydet(kullaniciId: string, ilanId: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('saved_listings').insert({ user_id: kullaniciId, listing_id: ilanId });
  if (error && error.code !== '23505') throw hata(error.message);
}

export async function kaydiKaldir(kullaniciId: string, ilanId: string, istemci = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('saved_listings').delete().eq('user_id', kullaniciId).eq('listing_id', ilanId);
  if (error) throw hata(error.message);
}

/** Kaydedilmiş ve yayındaki ilanlar, en son kaydedilen önce. */
export async function kayitliIlanlar(kullaniciId: string, istemci = supabaseAl()): Promise<IlanOzeti[]> {
  const kayitlar = await istemci
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', kullaniciId)
    .order('created_at', { ascending: false });
  if (kayitlar.error) throw hata(kayitlar.error.message);
  const idler = (kayitlar.data ?? []).map((k: { listing_id: string }) => k.listing_id);
  if (idler.length === 0) return [];
  const ilanlar = await istemci
    .from('listings')
    .select(`${LISTING_COLUMNS}, companies ( name, logo_url )`)
    .in('id', idler)
    .eq('status', 'published');
  if (ilanlar.error) throw hata(ilanlar.error.message);
  const sira = new Map(idler.map((id: string, i: number) => [id, i]));
  return ((ilanlar.data ?? []) as KatalogSatiri[])
    .map(ilanOzeti)
    .sort((a, b) => (sira.get(a.id) ?? 0) - (sira.get(b.id) ?? 0));
}
