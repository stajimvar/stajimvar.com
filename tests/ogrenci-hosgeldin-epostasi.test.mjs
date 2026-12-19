/**
 * ÖĞRENCİ HOŞ GELDİN E-POSTASI (20270325010000) ve ortak öğrenci çerçevesi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hosgeldinHtml, hosgeldinKonusu, hosgeldinMetni, basHarfler, cerceve } from '../supabase/functions/_shared/ogrenci-sablon.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const goc = oku('supabase/migrations/20270325010000_ogrenci_hosgeldin_epostasi.sql');
const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');
const edge = oku('supabase/functions/eposta-tetik/index.ts');

test('hoş geldin: kişiye hitap eden emojisiz konu, Merhaba satırı, görselsiz tablo, düz metin', () => {
  assert.equal(hosgeldinKonusu({ ad: 'Oğulcan' }), 'Oğulcan, StajımVar hesabın hazır');
  assert.equal(hosgeldinKonusu({}), 'StajımVar hesabın hazır');
  const html = hosgeldinHtml({ ad: '<b>Ada</b>' });
  assert.match(html, /Merhaba &lt;b&gt;Ada&lt;\/b&gt;,/);
  assert.match(html, /hoş geldin!/);
  assert.match(html, /https:\/\/stajimvar\.com\/profil/);
  assert.match(html, /E-posta tercihlerini yönet/);
  assert.match(html, /https:\/\/stajimvar\.com\/ayarlar\/bildirimler/);
  assert.match(html, /https:\/\/stajimvar\.com\/gizlilik/);
  assert.doesNotMatch(html, /<img|gradient/i);
  assert.doesNotMatch(hosgeldinKonusu({ ad: 'A' }), /\p{Extended_Pictographic}/u);
  const metin = hosgeldinMetni({ ad: 'Ada' });
  assert.ok(metin.startsWith('Merhaba Ada,'));
  assert.match(metin, /Profilini tamamla: https:\/\/stajimvar\.com\/profil/);
});

test('çerçeve: baş harf ve tercih bağlantısı her zaman var', () => {
  assert.equal(basHarfler('Levi Strauss & Co.'), 'LS');
  assert.equal(basHarfler('Aselsan'), 'AS');
  assert.equal(basHarfler('İnci'), 'İN');
  assert.equal(basHarfler(''), '');
  assert.match(cerceve({ baslik: 'a', vurgu: 'b' }), /ayarlar\/bildirimler/);
});

test('göç: yalnız doğrulama anında, bir kez, yalnız öğrenci, yetkiler kapalı, yorumda noktalı virgül yok', () => {
  assert.match(kod, /after insert or update of email_confirmed_at on auth\.users/);
  assert.match(kod, /\(tg_op = 'INSERT' or old\.email_confirmed_at is null\)/);
  assert.match(kod, /user_id\s+uuid primary key/);
  assert.match(kod, /on conflict \(user_id\) do nothing/);
  assert.match(kod, /p\.role = 'student'/);
  assert.match(kod, /kayit_niyeti/);
  assert.match(kod, /exception when others then/);
  assert.match(kod, /revoke all on function public\.ogrenci_hosgeldin_kuyruktan_al\(integer, integer\) from public, anon, authenticated/);
  assert.match(kod, /grant execute on function public\.ogrenci_hosgeldin_kuyruktan_al\(integer, integer\) to service_role/);
  assert.match(kod, /enable row level security/);
  assert.doesNotMatch(kod, /insert into public\.ogrenci_hosgeldin_epostalari \(user_id\)\s+select/i, 'eski hesaplara yağmur yok');
  for (const m of goc.matchAll(/\/\*[\s\S]*?\*\//g)) assert.ok(!m[0].includes(';'));
});

test('eposta-tetik: dördüncü kuyruk, ayrı anahtar, düz metin, hata öteki kuyrukları bozmaz', () => {
  assert.match(edge, /kuyruk\(rpc, 'ogrenci_hosgeldin_kuyruktan_al', 'ogrenci_hosgeldin_isaretle'/);
  assert.match(edge, /`ogrenci-hosgeldin-\$\{h\.id\}`/);
  assert.match(edge, /hosgeldinKonusu\(k\), ogrenciHosgeldinHtml\(k\), hosgeldinMetni\(k\)/);
  assert.match(edge, /\}\)\.catch\(\(h\) =>/);
});
