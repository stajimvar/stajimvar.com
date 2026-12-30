import { supabase } from './supabase';

/**
 * İLANDA BAŞVURU E-POSTASI (20270420010000)
 *
 * Şirketin ilanda herkese açık gösterilmesini istediği kurumsal adres. Ayrı
 * tabloda; yazmayı yalnız yönetici yapabiliyor (RLS). Okunamazsa `null`:
 * ilan sayfası adres satırı olmadan çalışmaya devam ediyor.
 */
const tablo = () => (supabase.from('ilan_basvuru_epostalari' as never) as any);

export async function basvuruEpostasiGetir(ilanId: string): Promise<string | null> {
  const { data, error } = await tablo().select('eposta').eq('listing_id', ilanId).maybeSingle();
  return error ? null : (data?.eposta ?? null);
}

/** Boş değer adresi kaldırıyor. */
export async function basvuruEpostasiYaz(ilanId: string, eposta: string): Promise<void> {
  const temiz = eposta.trim().toLocaleLowerCase('en-US');
  const { error } = temiz
    ? await tablo().upsert({ listing_id: ilanId, eposta: temiz, guncellendi_at: new Date().toISOString() })
    : await tablo().delete().eq('listing_id', ilanId);
  if (error) {
    throw new Error(
      (error as { code?: string }).code === '23514' ? 'Geçerli bir e-posta adresi yaz.' : 'E-posta kaydedilemedi. Yeniden dene.',
    );
  }
}
