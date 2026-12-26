import React from 'react';
import { kaydirmaYonu } from '../lib/pano-kaydirma.mjs';

/**
 * Dönüşümlü panolarda parmakla kaydırma (Ana sayfa + Rehber panosu).
 *
 * Yalnız `pointerType === 'touch'`: fareyle sürükleme masaüstünde eskiden
 * nasılsa öyle kalsın (görsel sürükleme, metin seçimi). Kapsayıcıya
 * `touch-pan-y` verilmeli: dikey sayfa kaydırması tarayıcıda kalır, yatay
 * hareket olay olarak bize gelir. Dikey kaydırmaya dönüşen dokunuş
 * `pointercancel` ile düşüyor, slayt değişmiyor.
 *
 * Kaydırma bir slayt değiştirdiyse ardından gelen tıklama yakalama
 * aşamasında yutuluyor; yoksa parmağın kalktığı banner'ın bağlantısı açılırdı.
 * Otomatik geçiş sayacı ayrıca sıfırlanmıyor: panolarda zamanlayıcı `sira`ya
 * bağlı, `gec` sırayı değiştirince sayaç baştan başlıyor.
 */
export function usePanoKaydirma(gec: (yon: -1 | 1) => void) {
  const baslangic = React.useRef<{ x: number; y: number; id: number } | null>(null);
  const tiklamayiYut = React.useRef(false);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    baslangic.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    tiklamayiYut.current = false;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const b = baslangic.current;
    baslangic.current = null;
    if (!b || b.id !== e.pointerId) return;
    const yon = kaydirmaYonu(e.clientX - b.x, e.clientY - b.y);
    if (yon === 0) return;
    /* Tıklama gelmezse bayrak sonraki gerçek tıklamayı (ör. klavyeyle Enter)
       yutmasın: parmak kalktıktan hemen sonraki olay penceresiyle sınırlı. */
    tiklamayiYut.current = true;
    window.setTimeout(() => {
      tiklamayiYut.current = false;
    }, 400);
    gec(yon);
  };
  const onPointerCancel = () => {
    baslangic.current = null;
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!tiklamayiYut.current) return;
    tiklamayiYut.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return { onPointerDown, onPointerUp, onPointerCancel, onClickCapture };
}
