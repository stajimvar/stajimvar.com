import React from 'react';
import { supabase } from './supabase';

/**
 * PAYLAŞIMLARIM BAŞVURDUĞUM VE KAYDETTİĞİM ŞİRKETLERE AÇIK MI
 * (28 Aralık 2026, kullanıcı kararı; göç 20270416010000)
 *
 * Satır varsa açık. Kararı sunucudaki okuma kuralı veriyor; buradaki değer
 * yalnız ekrana doğru cümleyi yazdırmak için.
 *
 *   undefined  daha okunmadı
 *   null       okunamadı: "kapalı" sayılmıyor, çünkü açık olabilir
 */
export type SirketIzni = boolean | null | undefined;

const db = supabase as unknown as { from: (tablo: string) => any };
const OLAY = 'stajimvar:sirket-izni';

async function kimlik(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user?.id;
  if (!id) throw new Error('Oturum yok');
  return id;
}

export async function sirketIzniniYaz(acik: boolean): Promise<void> {
  const id = await kimlik();
  const { error } = acik
    ? await db.from('paylasim_sirket_izinleri').insert({ profile_id: id })
    : await db.from('paylasim_sirket_izinleri').delete().eq('profile_id', id);
  /* 23505: başka sekmede zaten açılmış; istenen durum sağlanmış. */
  if (error && !(acik && error.code === '23505')) throw error;
  /* Aynı ekrandaki paylaşım notu eski cümlede kalmasın. */
  window.dispatchEvent(new CustomEvent(OLAY, { detail: acik }));
}

export function useSirketIzni(): SirketIzni {
  const [izin, setIzin] = React.useState<SirketIzni>(undefined);
  React.useEffect(() => {
    let iptal = false;
    const degisti = (olay: Event) => {
      /* Yoldaki eski okuma yeni değerin üstüne yazmasın. */
      iptal = true;
      setIzin((olay as CustomEvent<boolean>).detail);
    };
    window.addEventListener(OLAY, degisti);
    (async () => {
      const id = await kimlik();
      const { data, error } = await db.from('paylasim_sirket_izinleri').select('profile_id').eq('profile_id', id).maybeSingle();
      if (error) throw error;
      if (!iptal) setIzin(Boolean(data));
    })().catch(() => !iptal && setIzin(null));
    return () => {
      iptal = true;
      window.removeEventListener(OLAY, degisti);
    };
  }, []);
  return izin;
}
