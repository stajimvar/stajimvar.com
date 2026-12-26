/**
 * EŞLEŞME E-POSTASI ZAMANLAYICISI SUPABASE'DE (20270315010000)
 *
 * Zamanlamayı pg_cron yapıyor, gönderimi eslesme-tetik Edge işlevi. Şablonlar
 * betikle ortak; çıkış token'ı Node'daki eski (Buffer) hâliyle bayt bayt aynı
 * olmalı, yoksa daha önce gönderilmiş e-postaların çıkış bağlantısı bozulur.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import * as ortak from '../supabase/functions/_shared/eslesme-sablon.mjs';
import * as betik from '../scripts/eslesme-epostasi.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const goc = oku('supabase/migrations/20270315010000_eslesme_zamanlayici.sql');
const islev = oku('supabase/functions/eslesme-tetik/index.ts');

test('çıkış token\'ı eski Node (Buffer/HMAC) hâliyle aynı', async () => {
  const id = '3f2b1c4d-0000-4000-8000-000000000001';
  const sir = 'deneme-sirri';
  const an = 1_797_200_000_000;
  const bitis = Math.floor(an / 1000) + 60 * 60 * 24 * 60;
  const imza = createHmac('sha256', sir).update(`eslesme-eposta.v1.${id}.${bitis}`).digest('base64url');
  assert.equal(await ortak.abonelikTokeni(id, sir, an), `${id}.${bitis}.${imza}`);
});

test('betik şablonları ortak dosyadan alıyor (tek kaynak)', () => {
  for (const ad of ['konuKur', 'govdeKur', 'duzMetinKur', 'anlikKonuKur', 'anlikGovdeKur', 'anlikDuzMetinKur', 'abonelikTokeni']) {
    assert.equal(betik[ad], ortak[ad], ad);
  }
  assert.ok(!/Buffer/.test(oku('supabase/functions/_shared/eslesme-sablon.mjs').replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.match(islev, /from '\.\.\/_shared\/eslesme-sablon\.mjs'/);
});

test('Resend gövdesi ve anahtar: iki gönderici aynı', () => {
  const k = { student_id: 's1', gun: '2026-12-14', run_id: 'r1', alici: 'a@b.c', ad: 'Ada', ilan: { baslik: 'Yazılım stajyeri', sirket: 'Aselsan', staj: true, yol: '/ilan/1' } };
  assert.equal(ortak.idempotencyAnahtari(ortak.TURLER.anlik, k), 'eslesme-anlik-s1-2026-12-14-r1');
  assert.equal(ortak.idempotencyAnahtari(ortak.TURLER.ozet, k), 'eslesme-s1-2026-12-14-r1');
  const g = ortak.resendGovdesi(ortak.TURLER.anlik, k, 'tok', '');
  assert.equal(g.from, ortak.VARSAYILAN_GONDEREN);
  assert.deepEqual(g.to, ['a@b.c']);
  assert.equal(g.subject, 'Ada, Aselsan stajyer arıyor: Yazılım stajyeri');
  assert.ok(g.text.startsWith('Merhaba Ada,'));
  assert.equal(g.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.ok(g.headers['List-Unsubscribe'].includes('/api/eslesme-aboneligi?t=tok'));
});

test('işlev: Vault anahtarıyla yetki, yalnız kuyruk, bütçe 150 sn sınırının altında', () => {
  assert.match(islev, /db\.rpc\('eposta_tetik_dogrula'/);
  assert.match(islev, /request\.headers\.get\('x-eposta-tetik'\)/);
  assert.match(islev, /EdgeRuntime\.waitUntil/);
  assert.match(islev, /Deno\.env\.get\('ESLESME_FROM'\) \|\| Deno\.env\.get\('RESEND_FROM'\)/);
  assert.ok(!/hazirla/.test(islev.replace(/\/\*[\s\S]*?\*\//g, '')), 'işlev hazırlık çağırmamalı');
  const butce = Number(islev.match(/SURE_BUTCESI_MS = ([\d_]+)/)[1].replace(/_/g, ''));
  assert.ok(butce <= 110_000, String(butce));
  assert.match(oku('supabase/config.toml'), /\[functions\.eslesme-tetik\]\nverify_jwt = false/);
});

test('göç: iki pg_cron işi, gece hazırlık yok, yetkiler kapalı', () => {
  assert.match(goc, /cron\.schedule\('eslesme-epostasi', '\*\/5 \* \* \* \*', 'select public\.eslesme_zamanla\(\)'\)/);
  assert.match(goc, /cron\.schedule\('eslesme-ozeti', '15 6,9,12,15 \* \* \*', 'select public\.eslesme_ozet_zamanla\(\)'\)/);
  for (const ad of ['eslesme_zamanla', 'eslesme_ozet_zamanla']) {
    const govde = goc.slice(goc.indexOf(`function public.${ad}()`));
    const saat = govde.indexOf('eslesme_gonderim_saati_mi()');
    const hazirlik = govde.search(/eslesme_(anlik_hazirla|epostalarini_hazirla)\(false\)/);
    assert.ok(saat > 0 && saat < hazirlik, `${ad}: saat kontrolü hazırlıktan önce`);
  }
  for (const f of ['eslesme_tetik_cagir(text[])', 'eslesme_bekleyen_turler()', 'eslesme_zamanla()', 'eslesme_ozet_zamanla()']) {
    assert.ok(goc.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
  }
  assert.match(goc, /vault\.decrypted_secrets s where s\.name = 'eposta_tetik_anahtari'/);
  assert.match(goc, /functions\/v1\/eslesme-tetik/);
  assert.match(oku('supabase/geri-al/20270315010000_eslesme_zamanlayici.sql'), /cron\.unschedule\('eslesme-epostasi'\)/);
});

test('GitHub: zamanlama yok, yalnız elle (kuru) yedek; yayın işlevi ve sırları dağıtıyor', () => {
  for (const y of ['.github/workflows/eslesme-epostasi.yml', '.github/workflows/eslesme-anlik.yml']) {
    const is = oku(y);
    assert.ok(!/^\s*schedule:/m.test(is), y);
    assert.match(is, /workflow_dispatch:/);
    assert.match(is, /default: true/);
  }
  const yayin = oku('.github/workflows/supabase-production.yml');
  assert.match(yayin, /supabase functions deploy eslesme-tetik --no-verify-jwt --project-ref "\$SUPABASE_PROJECT_REF"/);
  assert.match(yayin, /OZET_ABONELIK_SIRRI: \$\{\{ secrets\.OZET_ABONELIK_SIRRI \}\}/);
  assert.match(yayin, /supabase secrets set --project-ref "\$SUPABASE_PROJECT_REF" "\$@"/);
});
