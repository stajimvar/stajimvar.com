/**
 * EŞLEŞME TETİĞİ — ÖĞRENCİ E-POSTALARI SUPABASE'DEN (20270315010000)
 *
 * NEDEN
 * -----
 * Bölüme uygun ilan özeti ve şirket ilanı anlık e-postası GitHub'ın zamanlı
 * işlerine bağlıydı. GitHub bu depodaki zamanlı işleri günde bir iki kez,
 * rastgele saatlerde çalıştırıyor (#633'te ölçüldü); anlık e-posta saatlerce
 * gecikebiliyordu. Artık zamanlamayı pg_cron yapıyor:
 *   · `eslesme-epostasi` (5 dakikada bir, eslesme_zamanla): gönderim saatinde
 *     anlık kuyruğu hazırlıyor; gönderilecek satır varsa bu işlevi çağırıyor.
 *   · `eslesme-ozeti` (09.15, 12.15, 15.15, 18.15 İstanbul, eslesme_ozet_zamanla):
 *     günlük özeti hazırlıyor ve bu işlevi çağırıyor.
 * Karar SQL'de; bu işlev YALNIZ kuyrukta bekleyeni gönderiyor, hiçbir
 * e-posta üretmiyor. Gece kuyruklar boş dönüyor (eslesme_gonderim_saati_mi).
 *
 * ŞABLONLAR ../_shared/eslesme-sablon.mjs: GitHub'daki elle çalıştırılan yedek
 * (scripts/eslesme-epostasi.mjs) aynı dosyayı kullanıyor. Aynı kuyruk +
 * `for update skip locked` + aynı Idempotency-Key: ikisi aynı anda çalışsa
 * da öğrenciye ikinci e-posta gitmiyor.
 *
 * SÜRE: ücretsiz planda işlev en çok 150 saniye yaşıyor. pg_net'e hemen
 * yanıt dönülüyor, gönderim arka planda (EdgeRuntime.waitUntil) ~100 saniyelik
 * bütçeyle yapılıyor. Bitmeyen satırlar kilitlenmeden kalıyor; 5 dakikalık iş
 * bir sonraki turda alıyor. Resend sınırı saniyede 2 istek: aralarda 600 ms.
 *
 * YETKİ: JWT doğrulaması kapalı (pg_cron oturum taşımıyor). `x-eposta-tetik`
 * başlığı Vault'taki `eposta_tetik_anahtari` ile karşılaştırılıyor
 * (eposta_tetik_dogrula, eposta-tetik ile aynı anahtar).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { TURLER, abonelikTokeni, idempotencyAnahtari, resendGovdesi } from '../_shared/eslesme-sablon.mjs';

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

type TurAdi = 'anlik' | 'ozet';
type Satir = Record<string, unknown> & { student_id: string; gun: string; run_id: string; alici: string };

export const SURE_BUTCESI_MS = 100_000;
export const PARTI = 10;
const KILIT_DAKIKA = 15;
const BEKLEME_MS = 600;
/** Bir partinin en kötü süresi: 10 × (gönderim + 600 ms). Bütçe bitmeden yeni parti alınmıyor. */
const PARTI_PAYI_MS = 25_000;

/** Gövdeden yalnız bilinen türler; sıra: anlık önce (şirket ilanı bekletilmesin). */
export function turleriAyikla(govde: unknown): TurAdi[] {
  const istenen = (govde as { turler?: unknown } | null)?.turler;
  const liste = Array.isArray(istenen) ? istenen : ['anlik', 'ozet'];
  return (['anlik', 'ozet'] as const).filter((t) => liste.includes(t));
}

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (request) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: yetkili } = await db.rpc('eposta_tetik_dogrula', {
    p_anahtar: request.headers.get('x-eposta-tetik') ?? '',
  });
  if (yetkili !== true) return Response.json({ error: 'Yetkisiz.' }, { status: 403 });

  const resend = Deno.env.get('RESEND_API_KEY');
  const sir = Deno.env.get('OZET_ABONELIK_SIRRI');
  if (!resend || !sir) {
    return Response.json({ error: 'RESEND_API_KEY ya da OZET_ABONELIK_SIRRI yok' }, { status: 500 });
  }
  const gonderen = Deno.env.get('ESLESME_FROM') || Deno.env.get('RESEND_FROM') || '';
  const turler = turleriAyikla(await request.json().catch(() => null));
  const bitis = Date.now() + SURE_BUTCESI_MS;

  const rpc = async (ad: string, args: Record<string, unknown>) => {
    const { data, error } = await db.rpc(ad, args);
    if (error) throw new Error(`${ad}: ${error.message}`);
    return data;
  };

  async function gonder(turAdi: TurAdi, k: Satir) {
    const tur = TURLER[turAdi];
    const token = await abonelikTokeni(k.student_id, sir!);
    const y = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resend}`,
        'content-type': 'application/json',
        'Idempotency-Key': idempotencyAnahtari(tur, k),
      },
      body: JSON.stringify(resendGovdesi(tur, k, token, gonderen)),
    });
    if (!y.ok) {
      const ham = (await y.text()).slice(0, 200).replace(/Bearer\s+\S+/gi, 'Bearer ***');
      throw new Error(`Resend HTTP ${y.status}: ${ham}`);
    }
  }

  async function isle() {
    const sonuc: Record<string, { gonderildi: number; basarisiz: number }> = {};
    for (const turAdi of turler) {
      const tur = TURLER[turAdi];
      const s = (sonuc[turAdi] = { gonderildi: 0, basarisiz: 0 });
      while (Date.now() + PARTI_PAYI_MS < bitis) {
        const satirlar = ((await rpc(tur.kuyruk, { p_adet: PARTI, p_kilit_dakika: KILIT_DAKIKA })) ?? []) as Satir[];
        if (!satirlar.length) break;
        for (const k of satirlar) {
          try {
            await gonder(turAdi, k);
            await rpc(tur.isaretle, { p_student: k.student_id, p_gun: k.gun, p_basarili: true });
            s.gonderildi += 1;
          } catch (h) {
            s.basarisiz += 1;
            const mesaj = h instanceof Error ? h.message : String(h);
            await rpc(tur.isaretle, { p_student: k.student_id, p_gun: k.gun, p_basarili: false, p_hata: mesaj }).catch(() => undefined);
          }
          await bekle(BEKLEME_MS);
        }
      }
    }
    console.log(`eslesme-tetik: ${JSON.stringify(sonuc)}`);
  }

  EdgeRuntime.waitUntil(
    isle().catch((h) => console.error(`eslesme-tetik: ${h instanceof Error ? h.message : String(h)}`)),
  );
  return Response.json({ kabul: turler }, { status: 202 });
});
