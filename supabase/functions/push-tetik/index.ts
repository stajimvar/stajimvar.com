/**
 * PUSH TETİĞİ — TELEFON BİLDİRİMİ (20270306010000, mobil A4)
 *
 * Veritabanı tetikleyicisi (pg_net) ve 5 dakikalık pg_cron işi çağırıyor.
 * Kuyruktaki satırları alıp Expo Push API ile alıcının cihazlarına
 * gönderiyor. Aynı satır iki kez gönderilmiyor: kuyruk `for update skip
 * locked` + kilit süresiyle veriliyor, gönderilen satır işaretleniyor.
 *
 * YETKİ: JWT doğrulaması kapalı (tetikleyici oturum taşımıyor). `x-push-tetik`
 * başlığı Vault'taki anahtarla karşılaştırılıyor (`push_tetik_dogrula`).
 * Dışarıdan çağrılsa bile yalnız bekleyen kuyruğu işler, yeni bildirim üretemez.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { type ExpoMesaji, type KuyrukSatiri, paketle, pushMesajlari, yanitiCoz } from './mesaj.ts';

const EXPO = 'https://exp.host/--/api/v2/push/send';

Deno.serve(async (request) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: yetkili } = await db.rpc('push_tetik_dogrula', { p_anahtar: request.headers.get('x-push-tetik') ?? '' });
  if (yetkili !== true) return Response.json({ error: 'Yetkisiz.' }, { status: 403 });

  const { data, error } = await db.rpc('push_kuyruktan_al', { p_adet: 50, p_kilit_dakika: 5 });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const satirlar = (data ?? []) as KuyrukSatiri[];

  const iletiler: ExpoMesaji[] = satirlar.flatMap(pushMesajlari);
  const sonuc = { satir: satirlar.length, gonderildi: 0, hata: 0, silinenCihaz: 0 };
  const isaretle = (id: string, basarili: boolean, hata?: string) =>
    db.rpc('push_isaretle', { p_id: id, p_basarili: basarili, p_hata: hata ?? null });

  for (const paket of paketle(iletiler)) {
    let biletler: unknown[] = [];
    try {
      const yanit = await fetch(EXPO, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(paket),
      });
      const govde = (await yanit.json().catch(() => ({}))) as { data?: unknown[] };
      biletler = Array.isArray(govde.data) ? govde.data : [];
    } catch {
      biletler = [];
    }
    const { basarili, hatali, gecersizTokenlar } = yanitiCoz(paket, biletler as never);
    for (const id of basarili) { await isaretle(id, true); sonuc.gonderildi += 1; }
    for (const [id, h] of hatali) { await isaretle(id, false, h); sonuc.hata += 1; }
    for (const token of gecersizTokenlar) { await db.rpc('push_cihazi_sil', { p_token: token }); sonuc.silinenCihaz += 1; }
  }
  return Response.json(sonuc);
});
