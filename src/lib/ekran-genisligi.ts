import * as React from 'react';

const SORGU = '(min-width: 1280px)';
const varMi = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Kompakt liste ile seçili ilanın kutusu yan yana ancak bu genişlikte sığıyor
 * (İlanlar'da 240 + 430 + en az ~490 px). İlk değer çizim sırasında
 * okunuyor: geniş ekranda önce tek sütun, sonra iki sütun görünmesin.
 */
export function useCokGenisEkran(): boolean {
  const [genis, setGenis] = React.useState(() => varMi() && window.matchMedia(SORGU).matches);
  React.useEffect(() => {
    if (!varMi()) return;
    const m = window.matchMedia(SORGU);
    const degisti = () => setGenis(m.matches);
    m.addEventListener('change', degisti);
    return () => m.removeEventListener('change', degisti);
  }, []);
  return genis;
}
