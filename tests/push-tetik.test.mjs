/**
 * TELEFON BİLDİRİMİ ALTYAPISI (mobil A4, 11 Aralık 2026)
 *
 * Saf ileti kurma ve Expo yanıtı çözme çalıştırılarak; göçün güvenlik
 * kuralları metinden. Veritabanı davranışı supabase/tests/push-altyapisi.test.sql.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAKET, paketle, pushMesajlari, yanitiCoz } from '../supabase/functions/push-tetik/mesaj.ts';
import { OGRENCI_BASVURU_TURLERI } from '../src/lib/bildirim-basvurusu.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const goc = oku('supabase/migrations/20270306010000_push_altyapisi.sql');
const satir = { id: 'n1', alici: 'u1', tur: 'yeni_mesaj', baslik: 'Ad Soyad sana mesaj gönderdi.', hedef: '/mesajlar', tokenlar: ['ExponentPushToken[a]', 'ExponentPushToken[b]'] };

test('iletide yalnız başlık var; gövde hiçbir türde yok', () => {
  const iletiler = pushMesajlari(satir);
  assert.equal(iletiler.length, 2);
  for (const i of iletiler) {
    assert.equal(i.title, 'Ad Soyad sana mesaj gönderdi.');
    assert.ok(!('body' in i));
    assert.deepEqual(i.data, { bildirimId: 'n1', tur: 'yeni_mesaj', hedef: '/mesajlar' });
  }
  assert.deepEqual(pushMesajlari({ ...satir, tokenlar: null }), []);
});

test('Expo sınırı: 250 ileti 100/100/50', () => {
  assert.equal(PAKET, 100);
  assert.deepEqual(paketle(Array.from({ length: 250 }, (_, i) => i)).map((p) => p.length), [100, 100, 50]);
});

test('yanıt: bir cihaza gitmesi yeter, geçersiz adres silinir', () => {
  const iletiler = [...pushMesajlari(satir), ...pushMesajlari({ ...satir, id: 'n2', tokenlar: ['ExponentPushToken[c]'] })];
  const { basarili, hatali, gecersizTokenlar } = yanitiCoz(iletiler, [
    { status: 'ok' },
    { status: 'error', details: { error: 'DeviceNotRegistered' } },
    { status: 'error', message: 'kota' },
  ]);
  assert.deepEqual(basarili, ['n1']);
  assert.deepEqual([...hatali], [['n2', 'kota']]);
  assert.deepEqual(gecersizTokenlar, ['ExponentPushToken[b]']);
  /* Yanıt hiç gelmediyse hepsi hata: yeniden denenir. */
  assert.equal(yanitiCoz(iletiler, []).hatali.size, 2);
});

test('push türleri sitedeki başvuru türleriyle aynı', () => {
  const bas = goc.indexOf('array[', goc.indexOf('function public.push_turu_mu'));
  const liste = goc.slice(bas, goc.indexOf(']', bas));
  const turler = [...liste.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(turler.filter((t) => !['yeni_mesaj', 'mesaj_istegi', 'uygun_yeni_ilan'].includes(t)).sort(), [...OGRENCI_BASVURU_TURLERI].sort());
  assert.ok(turler.includes('uygun_yeni_ilan') && turler.includes('yeni_mesaj') && turler.includes('mesaj_istegi'));
});

test('göç: geçmiş gönderilmiş, kuyruk yalnız service_role, cihaz yalnız sahibine', () => {
  assert.match(goc, /update public\.notifications\s+set push_gonderildi_at = now\(\), push_son_hata = 'gecmis'\s+where push_gonderildi_at is null;/);
  for (const f of ['push_kuyruktan_al(integer, integer)', 'push_isaretle(uuid, boolean, text)', 'push_cihazi_sil(text)', 'push_tetik_dogrula(text)']) {
    assert.ok(goc.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
  }
  assert.match(goc, /revoke all on public\.push_cihazlari from anon, authenticated;\s+grant select, delete on public\.push_cihazlari to authenticated;/);
  assert.match(goc, /for select to authenticated using \(user_id = auth\.uid\(\)\)/);
  assert.match(goc, /for delete to authenticated using \(user_id = auth\.uid\(\)\)/);
  assert.match(goc, /'select public\.push_tetik_cagir\(\) where public\.push_bekleyen_var_mi\(\)'/);
  /* Açıklama bloklarında noktalı virgül yok (göç kuralı). */
  for (const m of goc.matchAll(/\/\*[\s\S]*?\*\//g)) assert.ok(!m[0].includes(';'));
});

test('dağıtım ve yapılandırma', () => {
  assert.match(oku('supabase/config.toml'), /\[functions\.push-tetik\]\nverify_jwt = false/);
  assert.match(oku('.github/workflows/supabase-production.yml'), /supabase functions deploy push-tetik --no-verify-jwt/);
  const ana = oku('supabase/functions/push-tetik/index.ts');
  assert.match(ana, /push_tetik_dogrula/);
  assert.ok(!/body:\s*satir|\.govde|metin/.test(ana.replace(/body: JSON\.stringify\(paket\)/, '')));
});
