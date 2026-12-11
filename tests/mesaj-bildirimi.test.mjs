/**
 * MESAJ BİLDİRİMLERİ (20270307010000, mobil A5)
 *
 * Veritabanı davranışı supabase/tests/mesaj-bildirimi.test.sql'de (yerel).
 * Burada göçün sözleşmesi ve web zili.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MESAJ_TURLERI, mesajBildirimiMi, basvuruBildirimiMi } from '../src/lib/bildirim-turu.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const goc = oku('supabase/migrations/20270307010000_mesaj_bildirimi.sql');
const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');

test('başlıklar birebir; gövde boş; mesaj metni hiçbir sütuna yazılmıyor', () => {
  assert.match(kod, /'mesaj_istegi', 'Yeni bir mesaj isteğin var\.', null,/);
  assert.match(kod, /'yeni_mesaj', coalesce\(ad, 'Bir kullanıcı'\) \|\| ' sana mesaj gönderdi\.', null,/);
  assert.doesNotMatch(kod, /new\.metin/, 'mesaj metni bildirime taşınıyor olabilir');
});

test('mesaj_gonder değiştirilmiyor; ayrı tetikleyici, hata mesajı düşürmüyor', () => {
  assert.doesNotMatch(kod, /function public\.mesaj_gonder/);
  assert.match(kod, /after insert on public\.mesajlar/);
  assert.match(kod, /after insert or update of okundu_at on public\.sohbet_okumalari/);
  assert.equal((kod.match(/exception when others then\s+raise warning/g) ?? []).length, 2);
  for (const m of goc.matchAll(/\/\*[\s\S]*?\*\//g)) assert.ok(!m[0].includes(';'));
});

test('web zili mesaj bildirimini tanıyor; başvuru sayılmıyor', () => {
  assert.deepEqual([...MESAJ_TURLERI], ['yeni_mesaj', 'mesaj_istegi']);
  assert.ok(mesajBildirimiMi('yeni_mesaj') && !mesajBildirimiMi('inceleniyor'));
  assert.equal(basvuruBildirimiMi({ tur: 'yeni_mesaj' }), false);
  assert.match(oku('src/components/BildirimMerkezi.tsx'), /: mesajBildirimiMi\(tur\) \? MessageCircle/);
});

test('A4 push listesi mesaj türlerini zaten içeriyor', () => {
  const a4 = oku('supabase/migrations/20270306010000_push_altyapisi.sql');
  assert.match(a4, /'yeni_mesaj', 'mesaj_istegi',/);
});
