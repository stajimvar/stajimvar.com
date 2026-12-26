import { gorselSuzgecindenGecir } from './gorsel-suzgeci';
import { supabase } from './supabase';

/**
 * ŞİRKET FOTOĞRAF GALERİSİ (20270208010000)
 *
 * Okuma herkese açık; yükleme, açıklama ve silme yalnız şirket üyesine
 * (veritabanı ve depolama politikaları aynı işlevi soruyor:
 * is_company_member). Buradaki denetimler kullanıcıya erken söylemek için;
 * asıl kapı sunucuda.
 */

export const GALERI_KOVASI = 'sirket-galerisi';
export const GALERI_EN_FAZLA = 12;
export const GALERI_DOSYA_SINIRI = 2 * 1024 * 1024;
export const GALERI_ACIKLAMA_UZUNLUK = 140;
const IZINLI = ['image/jpeg', 'image/png', 'image/webp'];

export interface SirketFotografi {
  id: string;
  yol: string;
  adres: string;
  aciklama: string | null;
  sira: number;
}

/* Tablo üretilmiş tiplerde henüz yok; köprü açık. */
const tablo = () => (supabase as unknown as { from: (t: string) => any }).from('sirket_fotograflari');

function adresi(yol: string): string {
  return supabase.storage.from(GALERI_KOVASI).getPublicUrl(yol).data.publicUrl;
}

export async function sirketFotograflari(companyId: string): Promise<SirketFotografi[]> {
  const { data, error } = await tablo()
    .select('id, dosya_yolu, aciklama, sira')
    .eq('company_id', companyId)
    .order('sira', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) {
    /* Göç henüz uygulanmamış ortam: galeri boş görünsün, sayfa kırılmasın. */
    if (error.code === '42P01') return [];
    throw new Error('Fotoğraflar yüklenemedi.');
  }
  return ((data ?? []) as Array<{ id: string; dosya_yolu: string; aciklama: string | null; sira: number }>).map((s) => ({
    id: s.id,
    yol: s.dosya_yolu,
    adres: adresi(s.dosya_yolu),
    aciklama: s.aciklama?.trim() || null,
    sira: s.sira,
  }));
}

/** Kullanıcıya söylenecek hata; geçerliyse boş dize. */
export function galeriDosyaHatasi(dosya: { type: string; size: number }, mevcut: number): string {
  if (mevcut >= GALERI_EN_FAZLA) return `En fazla ${GALERI_EN_FAZLA} fotoğraf ekleyebilirsiniz.`;
  if (!IZINLI.includes(dosya.type)) return 'Yalnızca JPEG, PNG veya WEBP yükleyebilirsiniz.';
  if (dosya.size > GALERI_DOSYA_SINIRI) return 'Her fotoğraf en fazla 2 MB olabilir.';
  return '';
}

export async function sirketFotografiYukle(
  companyId: string,
  dosya: File,
  aciklama: string,
  sira: number,
): Promise<SirketFotografi> {
  const uzanti = dosya.type === 'image/png' ? 'png' : dosya.type === 'image/webp' ? 'webp' : 'jpg';
  const yol = `${companyId}/${crypto.randomUUID()}.${uzanti}`;
  /* Uygunsuz görsel süzgeci (20 Aralık 2026). */
  await gorselSuzgecindenGecir(dosya);
  const yukleme = await supabase.storage.from(GALERI_KOVASI).upload(yol, dosya, { contentType: dosya.type, upsert: false });
  if (yukleme.error) throw new Error('Fotoğraf yüklenemedi. Dosyayı ve bağlantınızı kontrol edip tekrar deneyin.');

  const temiz = aciklama.trim().slice(0, GALERI_ACIKLAMA_UZUNLUK) || null;
  const { data, error } = await tablo()
    .insert({ company_id: companyId, dosya_yolu: yol, aciklama: temiz, sira })
    .select('id')
    .single();
  if (error) {
    /* Satır yazılamadıysa yüklenen dosya sahipsiz kalmasın. */
    await supabase.storage.from(GALERI_KOVASI).remove([yol]);
    throw new Error(error.code === '23514' ? `En fazla ${GALERI_EN_FAZLA} fotoğraf ekleyebilirsiniz.` : 'Fotoğraf kaydedilemedi.');
  }
  return { id: data.id, yol, adres: adresi(yol), aciklama: temiz, sira };
}

export async function sirketFotografAciklamasi(id: string, aciklama: string): Promise<void> {
  const temiz = aciklama.trim().slice(0, GALERI_ACIKLAMA_UZUNLUK) || null;
  const { error } = await tablo().update({ aciklama: temiz }).eq('id', id);
  if (error) throw new Error('Açıklama kaydedilemedi.');
}

export async function sirketFotografiSil(foto: Pick<SirketFotografi, 'id' | 'yol'>): Promise<void> {
  const { error } = await tablo().delete().eq('id', foto.id);
  if (error) throw new Error('Fotoğraf silinemedi.');
  /* Satır gitti; dosya silinemezse sayfada zaten görünmüyor, hata gösterilmiyor. */
  await supabase.storage.from(GALERI_KOVASI).remove([foto.yol]);
}
