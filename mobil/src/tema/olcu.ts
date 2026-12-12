/**
 * ÖLÇÜ BELİRTEÇLERİ (mobil B2c tasarım sistemi): boşluk, köşe ve yazı.
 * Ekranlar sayı yazmaz, buradan alır; İlanlar ve Ana Sayfa aynı ritimde.
 */
import type { TextStyle } from 'react-native';
import { renk } from './renkler';

export const bosluk = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const kose = { s: 8, m: 12, l: 16, tam: 999 } as const;

export const yazi = {
  ekranBasligi: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: renk.metin },
  bolumBasligi: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: renk.metin },
  kartBasligi: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: renk.metin },
  govde: { fontSize: 15, lineHeight: 21, color: renk.metin },
  ikincil: { fontSize: 14, lineHeight: 19, color: renk.ikincil },
  kucuk: { fontSize: 12, lineHeight: 16, color: renk.soluk },
} as const satisfies Record<string, TextStyle>;
