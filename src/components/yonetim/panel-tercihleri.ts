/**
 * Panelin kişisel tercihleri (yalnız bu tarayıcıda). Okunamazsa varsayılan.
 */

export type TrafikDonemi = 'bugun' | 'yedi' | 'otuz';
export const DONEM_ANAHTARI = 'stajimvar-km-donem';

export function donemOku(): TrafikDonemi {
  try {
    const d = window.localStorage.getItem(DONEM_ANAHTARI);
    return d === 'bugun' || d === 'otuz' ? d : 'yedi';
  } catch {
    return 'yedi';
  }
}
