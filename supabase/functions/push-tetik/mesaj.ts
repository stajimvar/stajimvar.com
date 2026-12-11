/**
 * PUSH İLETİLERİ — SAF KISIM (mobil A4, 11 Aralık 2026)
 *
 * Deno'ya ve ağa bağlı değil; tests/push-tetik.test.mjs Node ile çalıştırıyor.
 *
 * GİZLİLİK: Telefon bildiriminde yalnız bildirim satırının BAŞLIĞI var.
 * Gövde (body) hiçbir türde gönderilmiyor: mesaj içeriği ya da başvuru
 * ayrıntısı kilit ekranına düşmez. Başlıklar sunucuda yazılıyor
 * (ör. "[Ad Soyad] sana mesaj gönderdi.").
 */

export type KuyrukSatiri = {
  id: string;
  alici: string;
  tur: string;
  baslik: string;
  hedef: string | null;
  tokenlar: string[] | null;
};

export type ExpoMesaji = {
  to: string;
  title: string;
  sound: 'default';
  channelId: 'default';
  data: { bildirimId: string; tur: string; hedef: string | null };
};

/** Expo tek istekte en çok 100 ileti kabul ediyor. */
export const PAKET = 100;

export function pushMesajlari(satir: KuyrukSatiri): ExpoMesaji[] {
  return (satir.tokenlar ?? []).map((to) => ({
    to,
    title: satir.baslik,
    sound: 'default',
    channelId: 'default',
    data: { bildirimId: satir.id, tur: satir.tur, hedef: satir.hedef },
  }));
}

export function paketle<T>(dizi: T[], boy = PAKET): T[][] {
  const paketler: T[][] = [];
  for (let i = 0; i < dizi.length; i += boy) paketler.push(dizi.slice(i, i + boy));
  return paketler;
}

type ExpoBileti = { status: 'ok' | 'error'; message?: string; details?: { error?: string } };

/**
 * Expo yanıtını iletilerle eşleştirir: hangi bildirim gitti, hangi adres
 * artık geçersiz (DeviceNotRegistered → cihaz kaydı silinir).
 */
export function yanitiCoz(iletiler: ExpoMesaji[], biletler: ExpoBileti[]) {
  const basarili = new Set<string>();
  const hatali = new Map<string, string>();
  const gecersizTokenlar: string[] = [];
  iletiler.forEach((ileti, i) => {
    const b = biletler[i];
    const id = ileti.data.bildirimId;
    if (b?.status === 'ok') {
      basarili.add(id);
      return;
    }
    if (b?.details?.error === 'DeviceNotRegistered') gecersizTokenlar.push(ileti.to);
    hatali.set(id, b?.details?.error ?? b?.message ?? 'yanit-yok');
  });
  /* Bir bildirimin en az bir cihaza gitmesi yeter; öteki cihazın hatası yeniden göndermeyi gerektirmez. */
  for (const id of basarili) hatali.delete(id);
  return { basarili: [...basarili], hatali, gecersizTokenlar };
}
